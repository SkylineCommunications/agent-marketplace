---
name: dataminer-apps-migrate
description: Director for the Migrate phase. Use when converting a legacy /public app into an integrated DataMiner app, either as its own request or before an UPDATE or BUG on that app.
license: LicenseRef-Skyline-Agent-Marketplace
user-invocable: true
metadata:
  updated: 2026-12-08
  version: 1.3
---

# Migrate

Convert an existing legacy `/public` app to the integrated app workflow selected during Intake. Check [integrated app availability](https://aka.dataminer.services/dataminer-apps) for the target. Do these steps in order, and only perform a step if the current scenario is listed in its title.

Migration changes how the app is hosted, signs in and talks to DataMiner. It doesn't change what the app does: keep its features, data sources, queries and actions as they are.

## Step 1 — Inspect the existing app - MIGRATION

Make sure you have access to the app's code and can run it. If you don't have access, ask the user for it. Use the `dataminer-apps-inspect` skill.

Inspect the source app as a legacy `/public` app. Keep its existing local preview and sign-in; the iframe preview is only for the converted app in Step 7.

Check the source and intended destination project using Inspect. If the converted app is to be part of an existing package, follow the SDK guide and pass the package project path to Publish. If Inspect found the legacy package setup (companion files or `RegisterStaticApp`), the app stays in that package unless the user wants a standalone app.

Tell the user that migrating doesn't remove an installed legacy copy: on systems that already have the app, its `/public/{BuildFolderName}` folder and any landing-page tile stay, and old `/public/...` links keep opening the legacy version. Ask whether they want to keep it or remove it manually after the migrated app is installed; don't remove it automatically.

List everything that has to change in the next steps: build configuration, cookie and `/auth/` handling, `localStorage`/`sessionStorage`/`indexedDB`/cookie use, the app's own header, logo, sign-out and theme switcher.

## Step 2 — Update the build configuration - MIGRATION

Follow the `dataminer-apps-new` skill for the build configuration:

- Set `base: './'` instead of `/public/{BuildFolderName}/`.
- Make API URLs root-relative (`/API/v1/...`). Replace every `../../API/...`.
- Turn off source maps and keep fonts as `.woff2` only, so the output only contains allowed file types.
- Remove any `.aspx` or `.asp` pages.

## Step 3 — Replace sign-in and API access - MIGRATION

Follow the `dataminer-apps-api` skill and its published [data access guide](https://aka.dataminer.services/dataminer-apps-data):

- Remove reading the `DMAConnection` cookie, `IsConnectionAlive`, `/auth/` redirects, the sign-out flow and the `sessionStorage` loop-breaker.
- Remove the `connection` field from HTTP request bodies (the host adds it to bridged requests) and the WebSocket `SetConnectionID` handshake (the bridge opens the socket with the signed-in session); start with `GetEvents`. For WebSocket methods that take a `connection`, such as IAS, follow `dataminer-apps-ias`.
- Move HTTP and WebSocket traffic to host-managed data access. Show loading and error states in the app instead of handling sign-in or redirecting.

For GQI queries, follow the `dataminer-apps-query` skill:

- Use the app's single shared WebSocket and one `GetEvents` queue; remove any WebSocket the app opens per query.
- Move query session calls to the documented host data access.

For actions, Automation scripts and IAS, follow `dataminer-apps-actions`, `dataminer-apps-automation` and `dataminer-apps-ias`. Their logic stays the same; only check that their calls go through the bridge and use the shared WebSocket.

## Step 4 — Replace browser storage and URL handling - MIGRATION

- Move non-sensitive settings to [app preferences](https://aka.dataminer.services/dataminer-apps-preferences).
- Keep the address bar in sync using the [URL and navigation guide](https://aka.dataminer.services/dataminer-apps-navigation).
- Audit direct browser storage and other browser APIs against the [hosting guide](https://aka.dataminer.services/dataminer-apps-iframe-hosting). Replace unsupported dependencies or report the limitation.

## Step 5 — Update the UI - MIGRATION

Follow the `dataminer-apps-design` skill:

- Remove the app's own header, logo, sign-out button and theme switcher.
- Move app-level actions that were in the app's header (save, refresh, export,...) to the DataMiner header controls.
- Define colors with `color-scheme: light dark` and `light-dark()`, and remove any theme classes or JavaScript theme logic.
- Use relative font paths (`./fonts/...`).
- Make the app fill the available space, without an outer frame, page border or shadow, and check that it works when embedded without the DataMiner header.

## Step 6 — Update the test plan - MIGRATION

Update `e2e/TEST_PLAN.md` with the `dataminer-apps-testing` skill, but in this phase only the test plan:

- Remove scenarios that no longer apply: sign-in redirect, sign-out and the theme switcher.
- Add scenarios for the network bridge connection, the loading state and the header controls.

Writing and running the tests happens in Publish.

## Step 7 — Verify - MIGRATION

Verify the migrated app on the dev server with the `dataminer-apps-inspect` skill: first yourself, then share the integrated browser page with the user and ask them to check it too.

- Copy and configure the shared **Local preview host** from `dataminer-apps-new`; don't recreate the sign-in flow. With `dataminer-apps-inspect`, verify sign-in recovery and a live app data request before sharing `dev-host.html`.

## Step 8 — Route to the next phase - MIGRATION

- **Migration only:** continue with Publish: `dataminer-apps-publish`. Publish creates `App.info.json` from the existing app. If tests fail there, come back to this phase.
- **Migration accepted during an UPDATE or BUG request:** once the migration is done, continue with the original request on the migrated app: Prepare (`dataminer-apps-prepare`) for UPDATE, Debug (`dataminer-apps-debug`) for BUG. The app is published at the end of that flow.
