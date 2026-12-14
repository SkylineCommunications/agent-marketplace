---
name: dataminer-apps-build
description: 'Director for the Build phase of a DataMiner app (NEW, UPDATE or BUG). Use after Prepare or Debug to implement the app from PLAN.md: scaffold, authentication, UI, data sources and actions, then verify it with the user before moving on to Publish.'
license: LicenseRef-Skyline-Agent-Marketplace
user-invocable: true
metadata:
  updated: 2026-12-08
  version: 1.3
---

# Build

Implement the app based on the `PLAN.md` file in the app directory. Use the scenario and workflow from Intake. Do these steps in order, and only perform a step if the current scenario is listed in its title.

Carry the project setup from Inspect forward to Publish. If integration into an existing package is in scope, use Inspect's SDK guidance.

## Step 1 — Scaffold the project - NEW

Pick the skill based on how the app is hosted:

- **DataMiner custom app:** `dataminer-apps-new` for React/Vite.
- **Legacy way:** `dataminer-apps-new-legacy`

## Step 2 — Authentication and data sources - NEW, UPDATE and BUG

Set up authentication, then show the queries and data sources from the plan: standard endpoints, DOM and ad hoc data sources.

- **Authentication:** NEW and BUG only. For UPDATE, the existing app already handles it, so skip this part.
- **Data sources:** NEW, UPDATE and BUG.

Pick the skills based on how the app is hosted:

- **Integrated app:** `dataminer-apps-api` for host-managed data access and direct reads; `dataminer-apps-query` for GQI.
- **Legacy way:** `dataminer-apps-api-legacy` for authentication and direct reads; `dataminer-apps-query-legacy` for GQI.
- Use `dataminer-apps-discovery` only if you need to discover a GQI query.

## Step 3 — UI and styling - NEW, UPDATE and BUG

Build the UI following the design skill: colors and theme, fonts, icons, layout and components.

- **NEW:** copy the fonts into the project after the scaffold and set up the base styling.
- **UPDATE and BUG:** only style what changes or what's broken, following the same design rules. Don't copy the fonts again or redo the base styling.

Pick the skill based on the app's hosting model:

- **Integrated app:** `dataminer-apps-design`
- **Legacy `/public` app:** `dataminer-apps-design-legacy`

## Step 4 — Actions and write-back - NEW, UPDATE and BUG

Choose the mechanism for each action, then implement the request in the app's code. Every edit is saved on the DataMiner system through one of these mechanisms.

- **NEW:** implement the actions listed in the plan. If the plan has none, skip this step.
- **UPDATE:** only add or change the actions in the updated plan.
- **BUG:** only fix the action that's broken.

Load `dataminer-apps-actions` first; it decides which of the other two you need:

- `dataminer-apps-automation`: when the action is an Automation script.
- `dataminer-apps-ias`: when the action is an interactive Automation script. The app always builds the dialog UI itself; never use DataMiner's built-in IAS UI.

Integrated apps can expose app-level actions (e.g. save, refresh, export) in the DataMiner header where supported. See "Header" in `dataminer-apps-design` for the published docs and version checks.

## Step 5 — Verify - NEW, UPDATE and BUG

Verify the app **locally** on the dev server (`npm run dev` in the app folder) in two rounds, using the `dataminer-apps-inspect` skill. The app runs locally, but always with live data and live actions on the user's DataMiner system. Mocks are only for automated tests; never reuse them in the preview.

1. **Verify it yourself.** Open the app in the integrated browser and check every feature in the plan. Check that the app made a successful request to the real DataMiner host and shows its response. Fix what's wrong before you continue.
2. **Let the user verify it.** Share the integrated browser page with the user, list what to check (the features and actions from the plan), and ask them to try the app. Wait for their answer before you continue.

- If live data can't be loaded, tell the user exactly what blocks it. Never show sample data instead.
- If something can't be checked locally, tell the user and leave that part for the live test in Publish. Don't deploy to check it.
- If the result isn't right for the user, go back to Step 2 of `dataminer-apps-prepare` (Requirements and plan).
- For iframe-bridge apps, open the shared placeholder host (`dev-host.html`, see `dataminer-apps-new`); add it if missing. For legacy `/public` apps, open the app directly.

## Step 6 — Route to the next phase - NEW, UPDATE and BUG

Only when the user approves the app, continue with Publish: `dataminer-apps-publish`. Ask with these choices:

- **Approve and deploy:** run Publish, including the deploy.
- **Request changes:** go back to Step 2 of `dataminer-apps-prepare`.
