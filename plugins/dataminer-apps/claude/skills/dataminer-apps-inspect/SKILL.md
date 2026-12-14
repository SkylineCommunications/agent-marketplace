---
name: dataminer-apps-inspect
description: 'Inspect a DataMiner app: review its code, or run it locally or live on a DataMiner system and capture its console output, network requests and WebSocket messages with Playwright. Use to understand an existing app, verify changes, test a deployed app, or reproduce a bug.'
license: LicenseRef-Skyline-Agent-Marketplace
user-invocable: true
metadata:
  updated: 2026-12-08
  version: 1.3
---

# Inspect

There are two ways to inspect an app:

- **Review the code** to understand how the app is built.
- **Run the app**, either locally or live on a deployed DataMiner system, to inspect its behaviour, network requests, WebSocket messages...

## Inspect code

Review the app's source code.

- For UPDATE, MIGRATION, and BUG, check the project as well as the app: look for a web app project (`DataMinerType` is `WebApplication`) and a DataMiner package project (`DataMinerType` is `Package`). Check the package's `PackageContent\ProjectReferences.xml` includes the app after applying its filters. A solution file or a built `.dmapp` alone doesn't prove package membership.
- Also check for a legacy app shipped the old way: its build output goes to the package's `PackageContent\CompanionFiles\...\Webpages\public\<app>` folder, or the installer script calls `RegisterStaticApp`. Treat it as packaged, and record what you find (the companion-file folder, the `RegisterStaticApp` call, or both), so it can be reported to the user.
- Record whether the app is standalone or packaged. If packaged, pass the app, solution, and package project paths to the next phase. If the source isn't available, report that packaging couldn't be verified.
- Keep the existing setup unless adding the React app to an existing package is in scope. For that integration, follow the [DataMiner SDK web application guide](https://aka.dataminer.services/11857dHxT): register the web app project in the solution and package, and keep `App.info.json` with a stable app ID at the project root. Don't create a new package or change SDK versions automatically.
- For a packaged app, or when adding the app to a package, compare the package's versions with the [SDK guide's prerequisites](https://aka.dataminer.services/11857dHxT): the Skyline DataMiner SDK version (for example in `global.json`) and the `Skyline.DataMiner.Core.AppPackageInstaller` version. If either is too old, tell the user which upgrade is needed and ask before changing it. If the required version isn't published yet, tell the user and let them decide.

## Inspect app running locally or remotely

### Step 1 — Pick the host

The app may run locally or on a remote DataMiner system. Figure out the right URL before debugging:

- **Local dev server.** Always use this during Build and Migrate. Choose by app type, not just by server version:
  - **Iframe-bridge app:** use the shared **Local preview host** from `dataminer-apps-new`. Run `npm run dev` in the app project and open `/dev-host.html` on the printed `localhost` origin, not `index.html`.
  - **Legacy `/public` app:** open the existing app directly at its Vite preview URL, using its own sign-in flow and `/auth/` and `/API/` proxy.
- **Remote / cloud host** — only for an app that's already deployed: the live test in Publish, or Debug. Never deploy an app just to inspect it. If you don't have the host, ask the user for it. The URL depends on the app's hosting model:
  - **Iframe-bridge app:** open the app through DataMiner, for example from its landing page or its app link.
  - **Legacy `/public` app:** open `https://<host>/auth/?url=%2Fpublic%2F{BuildFolderName}%2Findex.html`.

### Step 2 — Open the page with `openBrowserPage`

### Step 3 — Authenticate if needed

Do this immediately after opening the page — before reading source code, before any analysis.

Check the current URL and page of the shared browser:

- If it contains `/auth/login` or any other sign-in path → DataMiner is asking the user to sign in. This happens on every DataMiner version when the user isn't signed in yet.
- Send this message to the user:

  > "The app redirected to the DataMiner sign-in page. Please sign in at `<URL>` in the shared browser, then let me know once you're past the login and I'll continue."

Rules:

- Wait for the user to confirm they're signed in before doing anything else.
- Never ask for credentials — the user signs in themselves in the browser.
- For `dev-host.html`, let the scaffold handle the single automatic redirect. If it shows **Retry DataMiner sign-in**, report the blocker and use that action rather than navigating repeatedly.

Before sharing a local preview for approval, verify that an app data request succeeded against the real host and that the app rendered its result (in the iframe for bridge apps, on the page for legacy apps). A sign-in, bridge-ready event, or passing mocked test is not enough. Report any blocker; never substitute sample data.

### Step 4 — Use `runPlaywrightCode` to attach listeners, then trigger the broken flow.

For iframe apps, use the app's frame (`page.frames()`) to read or click elements. Attach only the listeners needed, **after** sign-in. Never record auth traffic, cookies, full URLs, headers, bodies, or raw console messages and WebSocket frames. Record status and known endpoint names, and check expected result fields in memory without logging the payload.

Example Playwright snippet to check a local iframe-bridge request; for a legacy app, wait for its actual DataMiner API response instead:

```js
const [response] = await Promise.all([
  page.waitForResponse(r => new URL(r.url()).pathname === '/__dm-preview/fetch'),
  page.reload(), // Or trigger a read-only app action in the iframe.
]);
return { proxyStatus: response.status(), upstreamStatus: await response.headerValue('x-dm-status') };
```

Arm the check before triggering the app request. For WebSocket-backed data, check the expected rows in the UI after the matching response, not just that the socket opened. Other useful signals:

- **Blank screen / crash** → `console` levels and `pageerror` types; inspect and redact locally before reporting details.
- **Data not loading** → `response` (non-2xx) + `requestfailed`.
- **GQI / live data wrong** → verify the expected operation and row count without dumping frames.
- **Wrong UI state** → `readPage` / `screenshotPage` to inspect the DOM.

### Step 5 — Read what came back, find the mistake, fix it, re-check.

---

## Rules

Inspect first, conclude from real evidence, then fix. Only ask the user if the cause genuinely can't be observed (e.g. needs their credentials or a manual action).
