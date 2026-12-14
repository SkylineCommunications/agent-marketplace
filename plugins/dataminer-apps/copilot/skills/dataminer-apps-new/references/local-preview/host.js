const prefix = '/__dm-preview';
const frame = document.querySelector('#app');
const header = document.querySelector('#header');
const actions = document.querySelector('#actions');
const themeSwitch = document.querySelector('#theme');
const session = document.querySelector('#session');
const status = document.querySelector('#status');
const retry = document.querySelector('#retry');
const attempted = 'dataminer-preview-sign-in-attempted';
const storage = new Map();
let controls = [];
let port;
const active = new Map();
let dark = matchMedia('(prefers-color-scheme: dark)').matches;

function icon(ligature) {
  const span = document.createElement('span');
  span.className = 'icon';
  span.textContent = ligature;
  span.setAttribute('aria-hidden', 'true');
  return span;
}

function sendTheme() {
  // An opaque-origin iframe cannot be addressed with a concrete target origin.
  frame.contentWindow?.postMessage({ dataminerPreview: { colorScheme: dark ? 'dark' : 'light' } }, '*');
}

function theme() {
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  themeSwitch.setAttribute('aria-pressed', String(dark));
  themeSwitch.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
  themeSwitch.replaceChildren(icon(dark ? 'light_mode' : 'dark_mode'));
}
theme();
themeSwitch.onclick = () => { dark = !dark; theme(); sendTheme(); };
header.hidden = new URLSearchParams(location.search).get('embed') === 'true';

function signIn() {
  sessionStorage.setItem(attempted, '1');
  location.replace(`/auth/?url=${encodeURIComponent(location.pathname + location.search + location.hash)}`);
}

function showRetry(message, canSignIn = true) {
  session.hidden = false;
  status.textContent = message;
  retry.textContent = canSignIn ? 'Retry DataMiner sign-in' : 'Check connection again';
  retry.hidden = false;
  retry.onclick = async () => {
    retry.disabled = true;
    try {
      if (!canSignIn) return location.reload();
      const response = await fetch(`${prefix}/retry`, { method: 'POST' });
      if (!response.ok) throw new Error();
      signIn();
    } catch {
      status.textContent = 'Could not retry. Check the preview server, then reload this page.';
      retry.disabled = false;
    }
  };
}

function resetBridge() {
  port?.close();
  for (const handle of active.values()) handle.close();
  active.clear();
}

function renderControls() {
  function decorate(control, item, nested) {
    const text = item.label || item.title || item.icon || '';
    const name = item.isLoading ? `${text}...` : text;
    control.className = 'header-control';
    if (item.icon) control.classList.add('has-icon', ...(item.label ? [] : ['icon-only']));
    control.title = item.title || text;
    control.setAttribute('aria-label', name);
    if (!nested && ['cta', 'danger'].includes(item.buttonType)) control.dataset.type = item.buttonType;
    if (item.icon) control.append(icon(item.icon));
    if (item.label || !item.icon) {
      const label = document.createElement('span');
      label.className = 'label';
      label.textContent = name;
      control.append(label);
    }
  }

  function render(item, nested = false) {
    if (item.type === 'spacer') return Object.assign(document.createElement('span'), { style: 'flex:1' });
    if (item.type === 'separator') {
      const separator = document.createElement('span');
      separator.className = 'separator';
      separator.setAttribute('aria-hidden', 'true');
      return separator;
    }
    if (item.children) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      decorate(summary, item, nested);
      const menu = document.createElement('div');
      menu.append(...item.children.map(child => render(child, true)));
      details.append(summary, menu);
      return details;
    }
    const button = document.createElement('button');
    button.type = 'button';
    decorate(button, item, nested);
    button.disabled = Boolean(item.isLoading || item.isDisabled);
    button.onclick = () => {
      for (const menu of actions.querySelectorAll('details')) menu.open = false;
      frame.contentWindow.postMessage({ header: { identifier: item.identifier } }, '*');
    };
    return button;
  }
  actions.replaceChildren(...controls.map(item => render(item)));
}

async function bridge(command, channel) {
  const { id, action } = command ?? {};
  if (typeof id !== 'string' || !id || id.length > 128) return;
  const reply = (data, transfer = []) => channel.postMessage({ network: { id, ...data } }, transfer);
  const fail = (name, message) => reply({ type: 'error', name, message });
  if (['abort', 'ws-close', 'ws-send'].includes(action)) {
    const handle = active.get(id);
    if (!handle || (action === 'abort') !== Boolean(handle.abort)) return fail('Error', 'Unknown operation.');
    if (action !== 'ws-send') return handle.close();
    if (handle.readyState !== WebSocket.OPEN) return fail('Error', 'WebSocket is not open.');
    return handle.send(command.data);
  }
  if (active.has(id)) return fail('Error', 'Operation ID already in use.');
  try {
    const url = new URL(command.url, location.origin);
    const origin = url.origin.replace(/^ws:/, 'http:').replace(/^wss:/, 'https:');
    if (origin !== location.origin || url.username || url.password || url.hash
      || !url.pathname.toLowerCase().startsWith('/api/v1/')) {
      return fail('SecurityError', 'Preview requests must use a local DataMiner API path.');
    }
    if (action === 'fetch') {
      const headers = new Headers(command.headers);
      if (headers.has('soapaction') || !/^application\/json(?:$|;)/i.test(headers.get('content-type') ?? '')) {
        return fail('SecurityError', 'The preview supports JSON Web Services POSTs only.');
      }
      const abort = new AbortController();
      active.set(id, { abort, close: () => abort.abort() });
      try {
        const response = await fetch(`${prefix}/fetch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: url.pathname + url.search, method: command.method, body: command.body }),
          signal: abort.signal,
        });
        if (response.status === 401) {
          showRetry('Your DataMiner session is missing or expired. Sign in again to continue.');
          return fail('Error', 'DataMiner sign-in required.');
        }
        if (!response.ok) return fail('Error', `Preview proxy rejected the request (HTTP ${response.status}).`);
        const body = await response.arrayBuffer();
        const contentType = response.headers.get('X-DM-Content-Type');
        reply({
          type: 'fetch', status: Number(response.headers.get('X-DM-Status')), statusText: '',
          headers: contentType ? { 'content-type': contentType } : {}, body, url: url.href,
        }, [body]);
      } finally {
        if (channel === port) active.delete(id);
      }
      return;
    }
    if (action !== 'ws-open' || url.pathname.toLowerCase() !== '/api/v1/websocket.ashx') {
      return fail('SecurityError', 'Unsupported preview bridge command.');
    }
    if ([...url.searchParams.keys()].some(key => !['token', 'app'].includes(key.toLowerCase()))) {
      return fail('SecurityError', 'Unsupported preview WebSocket query parameters.');
    }
    const socket = new WebSocket(`ws://${location.host}${prefix}/socket`, command.protocols);
    active.set(id, socket);
    socket.binaryType = 'arraybuffer';
    socket.onopen = () => reply({
      type: 'websocket', event: 'open', protocol: socket.protocol, extensions: socket.extensions,
    });
    socket.onmessage = ({ data }) => reply({ type: 'websocket', event: 'message', data }, typeof data === 'string' ? [] : [data]);
    socket.onerror = async () => {
      reply({ type: 'websocket', event: 'error' });
      const response = await fetch(`${prefix}/session`).catch(() => null);
      if (response?.status === 401) showRetry('Your DataMiner session is missing or expired. Sign in again to continue.');
    };
    socket.onclose = ({ code, wasClean }) => {
      if (active.get(id) === socket) active.delete(id);
      reply({ type: 'websocket', event: 'close', code, reason: '', wasClean });
    };
  } catch (error) {
    const aborted = error.name === 'AbortError';
    fail(aborted ? 'AbortError' : 'Error', aborted ? 'Fetch aborted.' : 'Preview bridge request failed.');
  }
}

window.addEventListener('message', event => {
  if (event.source !== frame.contentWindow || event.origin !== 'null') return;
  const message = event.data;
  if (message?.network?.action === 'connect' && event.ports.length === 1) {
    resetBridge();
    const channel = port = event.ports[0];
    channel.onmessage = ({ data }) => bridge(data?.network, channel);
    channel.postMessage({ network: { type: 'ready', version: 1 } });
  }
  if (typeof message?.url?.set === 'string') {
    const url = new URL(message.url.set, location.origin);
    if (url.origin === location.origin && url.pathname === '/index.html') {
      history.replaceState(null, '', `/dev-host.html${url.search}${url.hash}`);
    }
  }
  if (typeof message?.storage?.write?.key === 'string') {
    storage.set(message.storage.write.key, message.storage.write.data);
  }
  if (typeof message?.storage?.read?.key === 'string') {
    const { key } = message.storage.read;
    frame.contentWindow.postMessage({ storage: { key, data: storage.get(key) ?? null } }, '*');
  }
  if (header.hidden) return;
  if (Array.isArray(message?.header?.set)) {
    controls = message.header.set;
    renderControls();
  }
  if (Array.isArray(message?.header?.update)) {
    const update = items => items.map(item => ({
      ...item, ...message.header.update.find(patch => patch.identifier && patch.identifier === item.identifier),
      ...(item.children ? { children: update(item.children) } : {}),
    }));
    controls = update(controls);
    renderControls();
  }
  if (message?.frameStyle?.set || message?.frameStyle?.update) {
    if (message.frameStyle.set) frame.removeAttribute('style');
    for (const [key, value] of Object.entries(message.frameStyle.set ?? message.frameStyle.update)) {
      const property = key.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
      if (['z-index', 'box-shadow', 'border-radius', 'overflow', 'opacity'].includes(property)) {
        frame.style.setProperty(property, value ?? '');
      }
    }
  }
});

frame.addEventListener('load', () => {
  resetBridge();
  sendTheme();
});
try {
  const response = await fetch(`${prefix}/session`, { cache: 'no-store' });
  if (response.status === 204) {
    sessionStorage.removeItem(attempted);
    session.hidden = true;
    frame.src = `/index.html${location.search}${location.hash}`;
    frame.hidden = false;
  } else if (response.status === 401) {
    if (sessionStorage.getItem(attempted)) {
      showRetry('DataMiner sign-in did not establish a preview session. Retry to sign in again on this localhost preview.');
    } else {
      signIn();
    }
  } else {
    showRetry('Cannot check the DataMiner session. Check the configured host, network and certificate trust.', false);
  }
} catch {
  showRetry('Cannot reach the preview server. Restart it and check the connection again.', false);
}
