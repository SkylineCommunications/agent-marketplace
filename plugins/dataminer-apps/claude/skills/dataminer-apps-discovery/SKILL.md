---
name: dataminer-apps-discovery
description: Perform AI-assisted data discovery against a live DataMiner system using the CreateAIGeneratedQuery endpoint. Use when the user asks to discover data, query DataMiner with natural language, run data discovery on goals, items, products, releases, or any DataMiner entity.
argument-hint: Natural language prompt, e.g. 'show me all goals' or 'list roadmap items by status'
license: LicenseRef-Skyline-Agent-Marketplace
user-invocable: true
metadata:
  updated: 2026-12-08
  version: 1.3
---

# Data Discovery Skill

> **Note:** NL2GQI (`CreateAIGeneratedQuery`) requires the **DataMiner Assistant DxM** (v1.0.0+) to be installed and running. If it is missing, the HTTP call returns `{"d":null}` but no query arrives over the WebSocket (you get a `WebSocketError` `DMAEvent` and the discovery times out). Install it first: https://aka.dataminer.services/assistant-dx-m

Use discovery to generate a GQI query for ad hoc data sources, custom queries, or reads that the target host's documented Web API doesn't cover. For straightforward reads of DOM definitions or instances, elements, alarms, views, or services, prefer the documented Web API when it meets the need: see `dataminer-apps-api` or `dataminer-apps-api-legacy`.

The full flow is two steps:

1. **Discover**: As an agent step, authenticate to DataMiner and run a Node.js script that calls `CreateAIGeneratedQuery` (NL2GQI) directly. The agent captures the discovered query object from the script output — no user action needed.
2. **Build**: Hardcode the discovered query into the production app and execute it using `OpenQuerySessionAsync`. See the **dataminer-apps-query** skill for the full production execution flow.

> **Discovery sign-in is not app sign-in.** In Step 1, the agent signs in with `ConnectAppAndInfo` and the user's credentials. This is a development-time step run by the agent on its own machine; never put it in the app.

Official references:
- GQI: https://aka.dataminer.services/about-gqi
- NL2GQI: https://aka.dataminer.services/nl2-gqi

---

## WebSocket protocol (discovery)

NL2GQI data delivery happens over a WebSocket connection.

- The discovery script below contains everything it needs: the WebSocket URL (`<host>/API/v1/WebSocket.ashx?token=<connection>&app=CopilotDiscovery`), `SetConnectionID`, the `GetEvents` subscription and the incrementing `ClientSubscriptionID`. No other skill is needed for discovery, whatever the DataMiner version.
- The `connection` string is the GUID returned by `ConnectAppAndInfo` in Step 1 below.
- The discovery script calls the API with absolute URLs built from the host (`<host>/API/v1/{endpoint}`). For production app code, use the API skill for the app's hosting model instead of copying the discovery client's transport.

**Subscribe to queue events (used after `CreateAIGeneratedQuery`):**

After calling `CreateAIGeneratedQuery`, subscribe via WebSocket:

| Step | Direction | Message |
|------|-----------|---------|
| 1 | client→server | `{"ClientSubscriptionID":<N>,"Method":"GetEvents","Parameters":{"queueID":<same-queueID-as-HTTP-call>}}` |
| 2 | server→client | `DMAEvent` messages — the server delivers results as events on the subscribed queue |

---

## Step 1 — Discover the query (fully agent-orchestrated)

The agent executes the entire discovery process. The user provides their DataMiner host once and enters their credentials once, in a terminal the agent opens for them; the agent handles everything else.

> **Never ask for the username or password in the chat**, and never print, log or write them anywhere. The credentials are stored encrypted on the user's device and only used inside the sign-in script.

**Agent procedure:**

1. Ask the user for their DataMiner host URL (e.g. `http://my-dma` or `https://my-dma`), if you don't have it yet.
2. Check whether credentials for this host are already stored:

   ```powershell
   $hostName = ([Uri]'<host>').Host
   $credFile = Join-Path $env:LOCALAPPDATA "DataMinerApp\$hostName.credential.xml"
   Test-Path $credFile
   ```

   If the file exists, skip to step 4. Don't ask for credentials again.
3. If not, let the user enter their credentials in a **VS Code integrated terminal**. `Read-Host` prompts there, inside the terminal, and masks the password, so it never appears in the chat or in your output. The credentials are stored encrypted with Windows DPAPI, so only this Windows user on this device can use them.

   To avoid quoting problems, write the commands to a temporary script file and run that file:

   ```powershell
   $script = Join-Path $env:TEMP 'dataminer-store-credential.ps1'
   @'
   param([string]$HostName)
   $dir = Join-Path $env:LOCALAPPDATA 'DataMinerApp'
   New-Item -ItemType Directory -Force $dir | Out-Null
   $user = Read-Host "DataMiner username for $HostName"
   $pass = Read-Host "DataMiner password for $HostName" -AsSecureString
   if ($user -and $pass.Length) {
     New-Object PSCredential($user, $pass) | Export-Clixml (Join-Path $dir "$HostName.credential.xml")
     'Credentials stored.'
   }
   '@ | Set-Content $script
   & $script -HostName '<host name>'
   Remove-Item $script
   ```

   - Run it in an interactive VS Code integrated terminal that the user can see and type in.
   - Tell the user to enter their DataMiner username and password in that terminal.
   - Never type, pass or pre-fill the credentials yourself.
   - Wait until the user confirms they've entered them, then check that the file exists.

   If the user wants to remove the credentials later, they delete that file.
4. Authenticate via `ConnectAppAndInfo` using PowerShell — load the stored credentials inside the script and capture only the connection GUID from `d.Connection`.

   **Exact request body** (all fields are required; `host` must be present as an empty string):

   ```powershell
   $cred = Import-Clixml $credFile
   $body = [ordered]@{
     host             = ""          # obsolete but must be present
     login            = $cred.UserName
     clientAppName    = "CopilotDiscovery"
     clientAppVersion = "1.0"
     clientComputerName = "copilot" # marked optional in docs but DataMiner rejects the call without it
   }
   $body['password'] = $cred.GetNetworkCredential().Password   # decrypted only in memory, never output
   $body = $body | ConvertTo-Json

   $resp = Invoke-RestMethod `
     -Uri "<host>/API/v1/Json.asmx/ConnectAppAndInfo" `
     -Method POST -Body $body -ContentType "application/json" `
     -SkipCertificateCheck   # omit if the host uses a trusted cert
   Remove-Variable body, cred

   $connection = $resp.d.Connection
   ```

   Never output `$body`, `$cred` or the password. If sign-in fails with invalid credentials, ask the user to run the command from step 3 again.

   DataMiner ends the connection after 5 minutes of inactivity. When that happens, sign in again with the stored credentials; don't ask the user again.

   > **Windows only.** `Export-Clixml` only encrypts the password on Windows. On macOS or Linux, don't store credentials: run the sign-in from step 4 in an interactive terminal where the user enters the credentials with `Read-Host`, and keep only the resulting connection GUID.
5. Write a temporary Node.js discovery script to a temp file (see example below)
6. In the temp directory, run `npm install ws --save` to ensure the WebSocket package is available
7. Run the script with `node` via the powershell tool, passing host, connection, and prompt as arguments
8. Parse the JSON query object printed by the script
9. Delete the temp files
10. Proceed directly to Step 2 — hardcode the query into the production app

If the Node.js script can't open the WebSocket even with or without `token` in the URL, don't keep retrying it. Run the same flow inside a DataMiner page in the integrated browser instead, with `runPlaywrightCode`: reuse the connection from the stored credentials (don't ask the user to sign in again) and return only the query object.

**NL2GQI HTTP call (used in the agent-run Node.js script only):**

```json
POST /API/v1/Internal.asmx/CreateAIGeneratedQuery
{
  "queueID": <number>,
  "clientSubscriptionID": <number>,
  "connection": "<connection-string>",
  "prompt": "Give me all roadmap items\n"
}
```

The HTTP response `d` is `null` — the generated query arrives via **WebSocket**. Generate `queueID` and `clientSubscriptionID` as incrementing integers at runtime.

### Full sequence of operations (agent-run Node.js script)

1. Connect WebSocket and authenticate (`SetConnectionID`) — wait for confirmation before proceeding
2. Register the WebSocket message listener for the query discovery event
3. Call `CreateAIGeneratedQuery` via HTTP — enqueue the NL2GQI request
4. Send `GetEvents` via WebSocket with the same `queueID` — subscribe to queue events
5. Receive `DMAEvent` via WebSocket — `Data.Message` is the generated query object

Once the query is discovered in step 5, proceed to the **dataminer-apps-query** skill to open a session and fetch rows (steps 6–9 of the full flow: `OpenQuerySessionAsync` → `GetEvents` → `GetNextQuerySessionPage` → accumulate rows).

> **Race condition warning:** The WebSocket message listener must be registered BEFORE calling `CreateAIGeneratedQuery`, but `GetEvents` must be sent AFTER the HTTP call returns (the server-side queue doesn't exist until the HTTP call creates it).

### NL2GQI result format

The discovered query arrives as a WebSocket message:

```json
{
  "Type": "DMAEvent",
  "Data": {
    "ClientSubscriptionID": 1,
    "Message": {
      "__type": "Skyline.DataMiner.Web.Common.v1.DMAGenericInterfaceQuery",
      "ID": "Object manager",
      "Options": [ ... ],
      "Child": { ... },
      "Version": 65536,
      "Name": "All roadmap items",
      "NodeKey": "dbd1d9b7-..."
    }
  }
}
```

`Data.Message` is the **complete query object** — feed it directly into `OpenQuerySessionAsync` (see the **dataminer-apps-query** skill).

The agent runs the script, reads the printed query JSON from stdout, and proceeds directly to building the production app using **dataminer-apps-query** for integrated apps or **dataminer-apps-query-legacy** for legacy `/public` apps. No user action is needed after providing the host and storing the credentials.

---

## Step 2 — Build the production app

Once the agent has the discovered query object from the Node.js script output:

- Extract the `query` object and hardcode it in the production code
- Use the **dataminer-apps-query** skill to implement `OpenQuerySessionAsync` execution and row fetching in the production app
- Set up the app's WebSocket following `dataminer-apps-api` for integrated apps or `dataminer-apps-api-legacy` for legacy `/public` apps.
- Use root-relative URLs (`/API/v1/{endpoint}`) for HTTP calls in the app.

**Production constraints:**

- Production apps always use hardcoded query objects with `OpenQuerySessionAsync`
- `CreateAIGeneratedQuery` is only for agent-generated dev-time discovery scripts — never include it in the production app
- NL2GQI requires the DataMiner Assistant DxM (v1.0.0+) and may not be enabled on all systems — see the note at the top of this skill
- NL2GQI does not support column manipulations, custom operators, or data sources requiring parameter selection (e.g. "Get parameter table by ID")

---

## Agent-executed Node.js discovery script

Write this script to a temp file (e.g. `_discover.js`), run `npm install ws --save` in the same temp directory, then execute with `node _discover.js <host> <connection> "<prompt>"`. The discovered query object is printed to stdout as a single JSON line. Delete the temp files after reading the output.

```javascript
// _discover.js — run by the agent, never shipped in the app
const WebSocket = require('ws');
const https = require('https');
const http = require('http');

const [,, host, connection, prompt] = process.argv;
if (!host || !connection || !prompt) {
  console.error('Usage: node _discover.js <host> <connection> "<prompt>"');
  process.exit(1);
}

const baseUrl = host.replace(/\/$/, '');
const isHttps = baseUrl.startsWith('https://');
const agent = isHttps ? new https.Agent({ rejectUnauthorized: false }) : undefined;

function httpPost(path, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const mod = isHttps ? https : http;
    const url = new URL(baseUrl + path);
    const req = mod.request({ hostname: url.hostname, port: url.port || (isHttps ? 443 : 80), path: url.pathname, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }, ...(agent ? { agent } : {}) }, res => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

(async () => {
  let subID = 1;
  const nlQueueID = crypto.getRandomValues(new Uint32Array(1))[0];
  // token/app are required in the handshake from DataMiner 10.7.1
  const wsUrl = baseUrl.replace(/^https?/, isHttps ? 'wss' : 'ws') + '/API/v1/WebSocket.ashx'
    + `?token=${encodeURIComponent(connection)}&app=CopilotDiscovery`;
  const ws = new WebSocket(wsUrl, { rejectUnauthorized: false });

  const timeout = setTimeout(() => { ws.terminate(); console.error('Timeout: no query received within 60 seconds'); process.exit(1); }, 60_000);

  ws.on('open', () => {
    ws.send(JSON.stringify({ ClientSubscriptionID: subID++, Method: 'SetConnectionID', Parameters: { connectionID: connection } }));
  });

  ws.on('message', async raw => {
    const msg = JSON.parse(raw);
    if (msg.Type === 'String') {
      await httpPost('/API/v1/Internal.asmx/CreateAIGeneratedQuery', {
        connection, queueID: nlQueueID, clientSubscriptionID: subID++, prompt
      });
      ws.send(JSON.stringify({ ClientSubscriptionID: subID++, Method: 'GetEvents', Parameters: { queueID: nlQueueID } }));
    }
    if (msg.Type === 'DMAEvent' && msg.Data?.Message?.__type?.includes('DMAGenericInterfaceQuery')) {
      clearTimeout(timeout);
      ws.close();
      process.stdout.write(JSON.stringify(msg.Data.Message) + '\n');
      process.exit(0);
    }
  });

  ws.on('error', err => { clearTimeout(timeout); console.error('WebSocket error:', err.message); process.exit(1); });
})();
```

**PowerShell commands to run the script:**

Authenticate first with `ConnectAppAndInfo` and the stored credentials, as described in Step 1, to obtain `$connection`, then:

```powershell
# 1. Create temp folder, install ws, write script, run it
New-Item -ItemType Directory -Force -Path '_dm_discover' | Out-Null
Set-Location '_dm_discover'
npm install ws --save --silent
# (write _discover.js here)
$query = node _discover.js '<host>' $connection 'YOUR PROMPT HERE'

# 2. Parse the query and clean up
$queryObj = $query | ConvertFrom-Json
Set-Location ..
Remove-Item -Recurse -Force '_dm_discover'

# 3. Proceed to hardcode $queryObj into the production app using the dataminer-apps-query skill
```
