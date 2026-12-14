---
name: dataminer-apps-new
description: Scaffold an integrated DataMiner app as a static React frontend for ZIP upload. Not for server-side DataMiner artifacts.
license: LicenseRef-Skyline-Agent-Marketplace
user-invocable: true
metadata:
  updated: 2026-12-08
  version: 1.3
---

# DataMiner Create New App Skill for integrated apps

Set up the project structure and static build for an integrated app. Read the [hosting guide](https://aka.dataminer.services/dataminer-apps-iframe-hosting) for what the app can access and what DataMiner provides.

## Project structure

- Create a React/Vite project in a dedicated subfolder (e.g. `my-app-name/`), not at the workspace root. Create the React files directly, then run `npm install` in the app folder.
- The output is static HTML, CSS, and JavaScript for ZIP upload.
- Always use the latest version of dependencies (React, Vite, TypeScript, etc.) unless the user specifies otherwise or a specific version is required for compatibility.

## Architecture constraints

- No backend, proxies, or server middleware in the production bundle
- No server-side rendering: `.aspx` and `.asp` pages are blocked
- Lightweight and optimized
- All logic runs client-side

## Deployment model

- The user uploads the build output as a ZIP during Publish.
- Users open the integrated app through DataMiner.
- No server-side runtime required
- No Node runtime required after build

## Build configuration requirements

- A dedicated production build path
- A clean output folder
- No unnecessary dependencies
- Optimized, minimal bundle size
- Set `base: './'`. The app's GUID isn't known at build time, so all asset paths must be relative.
- All API URLs must be root-relative (`/API/v1/...`) — no hardcoded hosts or protocols, and never `../../API/...`
- The entry point is `index.html` in the root of the build output

## Allowed file types

The app's ZIP may only contain these file types. Configure the build so it produces nothing else:

| Category | Extensions |
|----------|------------|
| Web | `.html`, `.htm`, `.css`, `.js`, `.mjs`, `.webmanifest`, `.woff2`, `.wasm` |
| Data | `.json`, `.xml`, `.txt`, `.csv`, `.pdf` |
| Images | `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.avif`, `.svg`, `.ico` |
| Audio | `.mp3`, `.wav`, `.ogg`, `.oga`, `.opus`, `.m4a`, `.aac`, `.flac` |
| Video | `.mp4`, `.webm`, `.ogv`, `.mov`, `.m4v` |
| Compression | `.br`, `.gz` |

In practice:

- Turn off source maps in the production build (`build.sourcemap: false`); `.map` files aren't allowed.
- Use fonts only as `.woff2`; `.woff`, `.ttf` and `.otf` aren't allowed.

## Dependency management guidelines

- Avoid third-party npm packages unless they provide significant value
- Do not reinvent the wheel - use established packages for complex functionality (e.g., date manipulation, charting)
- Prefer native browser APIs and vanilla JavaScript when feasible
- Check dependency requirements against the published hosting guide. Don't use packages that rely on browser APIs unavailable to the app.

## Local preview host (dev server only)

For integrated apps, reuse the local preview reference files for local development only. This scaffold is not the production contract or a compatibility check. Use the published feature docs in `dataminer-apps-api` for production code.

1. Copy these reference files into `.dataminer-preview/` in the app project: [`vite-plugin.mjs`](./references/local-preview/vite-plugin.mjs), [`host.js`](./references/local-preview/host.js) and [`dataminer-logo.svg`](./references/local-preview/dataminer-logo.svg). Add `ws` as a dev dependency (`npm install -D ws`). The plugin serves `/dev-host.html` with the live header's dimensions and order: app icon (`favicon.ico`), DataMiner logo with a compact **Local preview** notice in place of the system name, divider, and app title. App actions and the theme switch sit on the right; system menus are omitted. Use the favicon and fonts from `dataminer-apps-design`. Embedded mode hides the header. Remove any older hand-built preview host and its auth proxy.
2. Merge this into the app's Vite config. Set `DM_PREVIEW_HOST` to the user's HTTPS DataMiner origin in the shell that starts Vite. Add the app's documented JSON Web Services POST paths to `endpoints` and set `websocket: true` only if it uses DataMiner WebSockets. The preview bridge supports these operations, not all production bridge endpoints.

   ```js
   import { dataMinerPreview } from './.dataminer-preview/vite-plugin.mjs';

   // Inside defineConfig(({ command, isPreview }) => ({ ... })):
   plugins: [
     // Keep the existing plugins.
     ...(command === 'serve' && !isPreview ? [dataMinerPreview(process.env.DM_PREVIEW_HOST, {
       appName: 'My app',
       endpoints: ['/API/v1/Json.asmx/GetDataMinerAgentsInfo'],
       websocket: false,
     })] : []),
   ],
   ```

3. Run `npm run dev` from the app project and open `http://localhost:<port>/dev-host.html` in the VS Code browser. Keep the same `localhost` origin for sign-in and return. If the DataMiner certificate is trusted by Windows but not Node, use Node's system CA support (`NODE_USE_SYSTEM_CA=1`); don't disable certificate checks.

**Preview theme:** The host sends the selected scheme on iframe load and on each toggle. A script injected only by the Vite dev server checks the sender and applies the scheme to the iframe document's own root. Don't add a theme listener to production code or rely on changing the parent or iframe element's `color-scheme`.

**Sign-in and cookie scope:** The top-level page uses DataMiner's proxied `/auth/?url=<encoded local path, query and hash>`. `url` only controls where the browser returns; it doesn't move cookies. The proxy strips the upstream `Domain` so cookies belong to `localhost` and keeps their `Path`, `HttpOnly`, `Secure`, and `SameSite` attributes. Don't switch to `127.0.0.1` or the live host mid-flow. Cookies aren't scoped by port: use one localhost preview per browser profile at a time, or separate profiles for separate targets.

The dev server holds the DataMiner connection in memory and injects it upstream. The app iframe gets only bridge responses, never credentials, cookies, or session tokens. The local session check returns status only. Keep the scaffold outside `public/`, out of production build inputs, and out of packages. Don't log sign-in requests or responses, cookies, request bodies, or raw WebSocket URLs or frames.

**After a Vite config change:** The dev server restarts and loses its in-memory DataMiner session. Vite's reconnect may log a `SharedWorker` error inside the opaque iframe. Wait for Vite to be ready, reload `/dev-host.html` (not the iframe), and sign in again. If the return still shows `401`, use **Retry DataMiner sign-in** once the server is stable. Don't loosen the sandbox to fix reconnect errors.

**Before sharing:** Verify fresh sign-in and return, then confirm a missing or expired session triggers at most one automatic redirect. If no valid session returns, **Retry DataMiner sign-in** clears the localhost sign-in cookies and lets the user try again; don't redirect again for them. Confirm a real app data request to the configured DataMiner succeeds and the iframe renders the result. If blocked, report the exact blocker instead of showing sample data.
