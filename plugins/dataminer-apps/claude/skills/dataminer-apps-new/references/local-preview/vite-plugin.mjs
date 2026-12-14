import { randomUUID } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';

const prefix = '/__dm-preview';
const cookie = 'DMPreview';
const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const protocolPath = '/API/v1/WebSocket.ashx';
const validityPath = '/API/v1/Json.asmx/IsConnectionAlive';
const normalize = path => path.toLowerCase();

function previewPage(appName) {
  const name = appName.replace(/[&<>]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char]);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>DataMiner local preview</title>
  <style>
    @font-face { font-family: Inter; src: url('/fonts/InterVariable.woff2') format('woff2'); font-weight: 100 900; }
    @font-face { font-family: DataMinerIcons; src: url('/fonts/DataMinerIcons.woff2') format('woff2'); font-weight: 300; }
    :root {
      color-scheme: light dark;
      font: 14px/20px Inter, "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
      --surface: light-dark(#FDFDFD, #23272F);
      --border: light-dark(#E1E1E2, #383C43);
      --divider: light-dark(#D3D4D5, #44484E);
      --text: light-dark(#151A22, #FDFDFD);
      --secondary: light-dark(#44484E, #CECFD1);
      --hover: light-dark(#E8E8E9, #30353C);
    }
    body { margin: 0; min-height: 100dvh; display: flex; flex-direction: column; }
    #session { padding: 8px 16px; }
    header {
      min-height: 49px; box-sizing: border-box; padding: 8px; border-bottom: 1px solid var(--border);
      background: var(--surface); color: var(--text);
    }
    header:not([hidden]), #actions { display: flex; align-items: center; gap: 8px; }
    header:not([hidden]), #actions { flex-wrap: wrap; }
    .system-brand {
      display: flex; flex-direction: column; justify-content: center;
      height: 32px; gap: 2px; margin-right: 4px; flex: none;
    }
    .logo {
      display: block; width: 99px; height: 16px; flex: none; background: currentColor;
      mask: url('/.dataminer-preview/dataminer-logo.svg') left top / contain no-repeat;
    }
    .system-brand small { flex: none; font-size: 12px; line-height: 15px; color: var(--secondary); }
    .app-icon { width: 32px; height: 32px; border-radius: 3px; flex: none; }
    .app-title {
      flex: 0 1 auto; min-width: 0; box-sizing: border-box;
      padding: 5px 7px; border: 1px solid transparent; border-radius: 3px;
      color: var(--secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    #actions { flex: 1 1 auto; justify-content: flex-end; min-width: 0; }
    .header-control {
      display: inline-flex; height: 32px; min-width: 32px; align-items: center; gap: 6px; padding: 5px 7px;
      font: inherit; color: var(--secondary); background: transparent; border: 1px solid transparent; border-radius: 3px;
      box-sizing: border-box; cursor: pointer; white-space: nowrap;
    }
    .header-control:hover:not(:disabled), details[open] > summary.header-control {
      color: var(--text); background: var(--hover); border-color: var(--hover);
    }
    .header-control:focus-visible { outline: 2px solid #2563EB; outline-offset: -2px; }
    .header-control:disabled { opacity: .5; cursor: default; }
    .header-control[data-type='cta'] { color: #FDFDFD; background: #2563EB; }
    .header-control[data-type='danger'] { color: #FDFDFD; background: #B91C1C; }
    .header-control[data-type]:hover:not(:disabled) { filter: brightness(.92); }
    .header-control[data-type='cta']:hover:not(:disabled) { color: #FDFDFD; background: #2563EB; border-color: transparent; }
    .header-control[data-type='danger']:hover:not(:disabled) { color: #FDFDFD; background: #B91C1C; border-color: transparent; }
    .icon { font: 300 20px/20px DataMinerIcons; width: 20px; flex: none; overflow: hidden; }
    .separator { width: 1px; height: 20px; flex: none; border-radius: 3px; background: var(--divider); }
    .header-control.icon-only, #theme { padding-inline: 5px; }
    #theme { margin-left: auto; }
    details { position: relative; }
    details > summary::-webkit-details-marker { display: none; }
    details > div {
      position: absolute; z-index: 1; right: 0; background: var(--surface);
      padding: 4px; border: 1px solid var(--border); border-radius: 3px;
    }
    details > div .header-control { width: 100%; }
    @media (max-width: 768px) {
      #actions > .has-icon, #actions > details > .has-icon { padding-inline: 5px; }
      #actions > .has-icon .label, #actions > details > .has-icon .label { display: none; }
    }
    iframe { flex: 1; border: 0; width: 100%; }
  </style>
</head>
<body>
  <header id="header">
    <img class="app-icon" src="/favicon.ico" alt="" width="32" height="32">
    <div class="system-brand">
      <span class="logo" role="img" aria-label="DataMiner"></span>
      <small title="This is a placeholder header for local previews">Local preview</small>
    </div>
    <span class="separator" aria-hidden="true"></span>
    <span class="app-title">${name}</span>
    <nav id="actions" aria-label="App actions"></nav>
    <button id="theme" class="header-control" type="button" aria-label="Dark theme" aria-pressed="false"></button>
  </header>
  <div id="session">
    <p id="status" role="status">Checking DataMiner sign-in...</p>
    <button id="retry" type="button" hidden>Retry DataMiner sign-in</button>
  </div>
  <iframe id="app" title="App preview" sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads" hidden></iframe>
  <script type="module" src="/.dataminer-preview/host.js"></script>
</body>
</html>`;
}

export function dataMinerPreview(host, { appName = 'DataMiner', endpoints = [], websocket = false } = {}) {
  const target = new URL(host);
  if (target.protocol !== 'https:' || target.href !== `${target.origin}/`) {
    throw new Error('DM_PREVIEW_HOST must be an HTTPS origin without a path or credentials.');
  }
  const allowed = new Set(endpoints.map(normalize));
  const sessions = new Map();
  const sessionId = req => req.headers.cookie?.match(/(?:^|;\s*)DMPreview=([\da-f-]+)/i)?.[1];
  const session = req => sessions.get(sessionId(req));

  function localOrigin(req) {
    return `http://${req.headers.host}`;
  }

  function sameOrigin(req) {
    return req.headers['sec-fetch-site'] === 'same-origin'
      && (!req.headers.origin || req.headers.origin === localOrigin(req));
  }

  async function send(path, options) {
    return fetch(new URL(path, target), {
      ...options,
      redirect: 'error',
      signal: AbortSignal.any([AbortSignal.timeout(30_000), ...(options.signal ? [options.signal] : [])]),
    });
  }

  async function valid(req) {
    const connection = session(req)?.connection;
    if (!connection) return false;
    const response = await send(validityPath, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ connection }),
    });
    const invalid = response.status === 401 || response.status === 403;
    if (!response.ok && !invalid) throw new Error('DataMiner session check failed.');
    const { d } = invalid ? { d: false } : await response.json();
    if (typeof d !== 'boolean') throw new Error('Unexpected DataMiner session response.');
    const current = session(req);
    if (current?.connection !== connection) return false;
    if (!d) delete current.connection;
    return d;
  }

  function status(res, code) {
    res.writeHead(code, { 'Cache-Control': 'no-store' }).end();
  }

  const authProxy = {
    target: target.origin,
    changeOrigin: true,
    cookieDomainRewrite: '',
    autoRewrite: true,
    protocolRewrite: 'http',
    configure(proxy) {
      proxy.on('proxyReq', (out, req) => {
        out.setHeader('accept-encoding', 'identity');
        if (req.headers.origin === localOrigin(req)) out.setHeader('origin', target.origin);
        if (req.headers.referer?.startsWith(`${localOrigin(req)}/`)) {
          out.setHeader('referer', target.origin + req.headers.referer.slice(localOrigin(req).length));
        }
        out.removeHeader('cookie');
        const upstreamCookies = req.headers.cookie?.split(/;\s*/).filter(value => !value.startsWith(`${cookie}=`));
        if (upstreamCookies?.length) out.setHeader('cookie', upstreamCookies.join('; '));
      });
      proxy.on('proxyRes', (response, req) => {
        const current = session(req);
        if (!current || req.method !== 'POST' || response.statusCode !== 200
          || !/\/(?:GrantAppAccess|ConnectAppAndInfo|ReconnectAppAndInfo)(?:\?|$)/i.test(req.url)) return;
        const chunks = [];
        let size = 0;
        response.on('data', chunk => {
          size += chunk.length;
          if (size <= 1024 * 1024) chunks.push(chunk);
        });
        response.on('end', () => {
          if (size > 1024 * 1024) return;
          try {
            const { d } = JSON.parse(Buffer.concat(chunks).toString());
            const connection = typeof d === 'string' ? d : d?.Connection;
            if (uuid.test(connection) && connection !== '00000000-0000-0000-0000-000000000000') {
              current.connection = connection;
            }
          } catch {
            // A missing connection is handled by the retry UI; never report raw sign-in responses.
          }
        });
      });
    },
  };

  return {
    name: 'dataminer-local-preview',
    apply: (_, { command, isPreview }) => command === 'serve' && !isPreview,
    transformIndexHtml: {
      handler: (_, { path }) => path === '/index.html' ? [{
        tag: 'script',
        injectTo: 'head-prepend',
        children: `
          if (window.parent !== window) {
            window.addEventListener('message', event => {
              if (event.source !== window.parent || event.origin !== location.origin) return;
              const scheme = event.data?.dataminerPreview?.colorScheme;
              if (scheme === 'light' || scheme === 'dark') {
                document.documentElement.style.colorScheme = scheme;
              }
            });
          }
        `,
      }] : [],
    },
    config: () => ({
      server: {
        host: 'localhost',
        strictPort: true,
        cors: { origin: /^null$/, methods: ['GET', 'HEAD'] },
        proxy: { '/auth': authProxy, '/API': authProxy, '/api': authProxy },
      },
    }),
    configureServer(server) {
      const sockets = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 * 1024 });
      server.httpServer.on('close', () => {
        for (const socket of sockets.clients) socket.terminate();
        sockets.close();
        sessions.clear();
      });
      server.httpServer.on('upgrade', async (req, socket, head) => {
        if (req.url !== `${prefix}/socket`) return;
        if (!websocket || req.headers.origin !== localOrigin(req) || !session(req)) return socket.destroy();
        try {
          if (!await valid(req)) return socket.destroy();
          const connection = session(req).connection;
          const url = new URL(protocolPath, target);
          url.protocol = 'wss:';
          url.searchParams.set('token', connection);
          url.searchParams.set('app', '/dev-host.html');
          const protocols = req.headers['sec-websocket-protocol']?.split(',').map(p => p.trim()) ?? [];
          const upstream = new WebSocket(url, protocols, { handshakeTimeout: 15_000 });
          upstream.on('error', () => socket.destroy());
          socket.once('close', () => upstream.terminate());
          upstream.once('open', () => {
            // Select the same subprotocol as DataMiner when completing the local handshake.
            if (upstream.protocol) req.headers['sec-websocket-protocol'] = upstream.protocol;
            else delete req.headers['sec-websocket-protocol'];
            sockets.handleUpgrade(req, socket, head, client => {
              client.on('message', (data, binary) => {
                if (upstream.readyState === WebSocket.OPEN) upstream.send(data, { binary });
              });
              upstream.on('message', (data, binary) => {
                if (client.readyState !== WebSocket.OPEN) return;
                if (data.includes(connection)) return client.close(1008, 'Unsafe preview response.');
                client.send(data, { binary });
              });
              client.on('error', () => upstream.terminate());
              upstream.on('close', () => client.close());
            });
          });
        } catch {
          socket.destroy();
        }
      });

      server.middlewares.use(async (req, res, next) => {
        const path = req.url.split('?')[0];
        if (!/^localhost:\d+$/.test(req.headers.host ?? '')) return status(res, 403);
        if (path === '/dev-host.html' && req.method === 'GET') {
          if (!session(req)) {
            const id = randomUUID();
            sessions.set(id, {});
            res.setHeader('Set-Cookie', `${cookie}=${id}; HttpOnly; SameSite=Lax; Path=/`);
          }
          res.writeHead(200, {
            'Cache-Control': 'no-store',
            'Content-Type': 'text/html; charset=utf-8',
          }).end(previewPage(appName));
          return;
        }
        if (/^\/(?:auth|api)(?:\/|$)/i.test(path)) {
          // Sign-in assets and calls are for the top-level DataMiner sign-in page only.
          const fromAuth = sameOrigin(req) && req.headers.referer?.startsWith(`${localOrigin(req)}/auth/`);
          const navigation = path.startsWith('/auth/') && req.method === 'GET'
            && req.headers['sec-fetch-dest'] === 'document'
            && ['none', 'same-origin'].includes(req.headers['sec-fetch-site']);
          if (!session(req) || (!fromAuth && !navigation)) return status(res, 403);
          return next();
        }
        if (!path.startsWith(`${prefix}/`)) return next();
        if (!sameOrigin(req)) return status(res, 403);
        const current = session(req);
        if (path === `${prefix}/session` && req.method === 'GET') {
          try {
            return status(res, await valid(req) ? 204 : 401);
          } catch {
            return status(res, 502);
          }
        }
        if (path === `${prefix}/retry` && req.method === 'POST') {
          if (current) delete current.connection;
          // A cached DataMiner login can return without issuing a connection to this restarted preview.
          res.setHeader('Set-Cookie', ['AK', 'DMAConnection'].map(name =>
            `${name}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`
          ));
          return status(res, 204);
        }
        if (path !== `${prefix}/fetch` || req.method !== 'POST') return status(res, 404);
        if (!current?.connection) return status(res, 401);
        const connection = current.connection;
        let command;
        try {
          let size = 0;
          const chunks = [];
          for await (const chunk of req) {
            size += chunk.length;
            if (size > 1024 * 1024) return status(res, 413);
            chunks.push(chunk);
          }
          command = JSON.parse(Buffer.concat(chunks).toString());
        } catch {
          return status(res, 400);
        }
        const { url, method, body } = command ?? {};
        if (typeof url !== 'string' || !normalize(url).startsWith('/api/v1/')) return status(res, 400);
        let upstreamPath;
        try {
          upstreamPath = new URL(url, target);
        } catch {
          return status(res, 400);
        }
        if (upstreamPath.origin !== target.origin || !allowed.has(normalize(upstreamPath.pathname))
          || !/^\/API\/v1\/[a-z0-9_]+\.asmx\/[a-z0-9_]+$/i.test(upstreamPath.pathname)
          || /\/(?:.*connect.*|.*token.*|.*auth.*|ChangePassword|GrantAppAccess|LogOut)$/i.test(upstreamPath.pathname)
          || upstreamPath.search || upstreamPath.hash || method !== 'POST') return status(res, 403);
        let data;
        try {
          data = JSON.parse(body ?? '{}');
          if (!data || typeof data !== 'object' || Array.isArray(data)) return status(res, 400);
        } catch {
          return status(res, 400);
        }
        const abort = new AbortController();
        res.on('close', () => abort.abort());
        try {
          const upstream = await send(upstreamPath.pathname, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...data, connection }), signal: abort.signal,
          });
          const bytes = Buffer.from(await upstream.arrayBuffer());
          if (bytes.includes(connection)) return status(res, 502);
          if (!upstream.ok && !await valid(req)) return status(res, 401);
          const type = upstream.headers.get('content-type');
          res.writeHead(200, {
            'Cache-Control': 'no-store',
            'Content-Type': 'application/octet-stream',
            'X-DM-Status': upstream.status,
            ...(type ? { 'X-DM-Content-Type': type } : {}),
          }).end(bytes);
        } catch {
          if (!res.destroyed) status(res, 502);
        }
      });
    },
  };
}
