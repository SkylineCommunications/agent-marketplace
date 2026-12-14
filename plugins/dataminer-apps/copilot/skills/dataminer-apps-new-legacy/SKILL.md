---
name: dataminer-apps-new-legacy
description: Scaffold a new React or static frontend app served from the DataMiner web server legacy /public folder.
license: LicenseRef-Skyline-Agent-Marketplace
user-invocable: true
metadata:
  updated: 2026-12-08
  version: 1.3
---

# DataMiner Create New Legacy App Skill

Set up the project structure and build configuration for a legacy `/public` app.

## Project structure

- **Framework:** React
- **Output:** Static build (HTML / CSS / JS)
- Do not use `npm create vite` or any CLI scaffold. Create all files directly, then run `npm install` once.
- All app files must be created inside a dedicated project subfolder (e.g. `my-app-name/`) — never at the workspace root.
- Always use the latest version of dependencies (React, Vite, TypeScript, etc.) unless the user specifies otherwise or a specific version is required for compatibility.

## Architecture constraints

- No backend, proxies, or server middleware in the deployed bundle
- For local development only, use a loopback Vite proxy for `/auth/` and `/API/` (`changeOrigin: true`, `ws: true` for WebSocket apps). Keep TLS verification and cookie security attributes intact. Sign in through DataMiner's own page.
- Lightweight and optimized
- All logic runs client-side

**Legacy preview check:** In the dev proxy, translate incoming `Origin` and `Referer` to the configured DMA origin only when their origins exactly match the configured loopback origin (including the port). After sign-in, verify that `IsConnectionAlive` returns `d: true` (HTTP 200 alone isn't enough) and that a real protected read renders data. If either fails, diagnose the proxy before handing off; mocked tests don't verify this.

## Deployment model

- The build will be placed directly onto the hosting platform
- No server-side runtime required
- No Node runtime required after build

## Build configuration requirements

- A dedicated production build path
- A clean output folder
- No unnecessary dependencies
- Optimized, minimal bundle size
- Production build output is served from `/public/{BuildFolderName}/` on the DataMiner host
- All API and auth URLs must be relative — no hardcoded hosts or protocols
- Set `outDir` and `base` to the project name. For example, for a project named `my-app`: `outDir: 'my-app'` and `base: '/public/my-app/'`.
- Keep `outDir` and `base` aligned with the deployed folder name. If that name changes, update both settings and rebuild; renaming the output folder alone does not change the generated asset URLs.

## Dependency management guidelines

- Avoid third-party npm packages unless they provide significant value
- Do not reinvent the wheel - use established packages for complex functionality (e.g., date manipulation, charting)
- Prefer native browser APIs and vanilla JavaScript when feasible
