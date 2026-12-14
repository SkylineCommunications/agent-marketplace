---
name: dataminer-apps-prepare
description: Director for the Prepare phase of building a DataMiner app (NEW or UPDATE). Use after Intake to find out what is being built, which data it uses and what already exists, before moving on to Build.
license: LicenseRef-Skyline-Agent-Marketplace
user-invocable: true
metadata:
  updated: 2026-12-08
  version: 1.3
---

# Prepare

Know what is being built, which data it uses and what already exists. Use the scenario and DataMiner version from Intake. Do these steps in order, and only perform a step if the current scenario is listed in its title.

## Step 1 — Inspect the existing app - UPDATE

Make sure you have access to the app's code and can run the app locally. If you don't have access, ask the user for it. Use the `dataminer-apps-inspect` skill for this step.

Record the project setup from Inspect in the update plan.

## Step 2 — Requirements and plan - NEW and UPDATE

- **NEW:** ask the user only for the app name, the features, the data to display and the actions. Choose description, icon or color yourself based on the task. Then create the plan.
- **UPDATE:** ask what needs to change and extend the existing plan.

Save the plan as `PLAN.md` in the root of the app directory. Understand the user's exact needs before proceeding. It has three parts:

1. **Metadata.** The app details that are later used to create `App.info.json`:

| Field | Required | Description |
|-------|----------|-------------|
| `ID` | No | GUID for a staging override |
| `Name` | Yes | Display app name, as given by the user |
| `Description` | No | Short description of the app, based on the task |
| `Color` | Yes | App color that fits the app's purpose |
| `Icon` | Yes | [Material icon name](https://fonts.google.com/icons?icon.size=24) that fits the app's purpose, or a relative path to an image in the app assets (in `public/` for Vite) |

2. **Features.** List every feature and describe it in detail. Make sure everything the user asked for is covered.

3. **Data sources and actions.** Document every data source and action the user mentions: the type of data source, the queries involved, and the expected behavior of each action.

## Step 3 — Determine data sources and actions - NEW and UPDATE

- **Read:** elements, DOM, ad hoc data sources, queries.
- **Write:** existing Automation scripts. Edits are always saved on the DataMiner system.

Use these skills, based on how the app is hosted:

- `dataminer-apps-api`: for integrated apps; check the published docs for the host features the plan needs.
- `dataminer-apps-api-legacy`: for apps built the legacy way.
- Check the target host's HTTP docs for direct DOM reads. Use `dataminer-apps-discovery` only if you need to discover a GQI query.

## Step 4 — Test plan - NEW and UPDATE

- **NEW:** create the test plan.
- **UPDATE:** extend the existing test plan.

Save the test plan as `TEST_PLAN.md` in the `e2e` folder of the app directory. Use the testing skill for the app's hosting model, but in this phase only do its first step (the test plan). Writing and running the tests happens later.

- **Integrated app:** `dataminer-apps-testing`
- **Legacy `/public` app:** `dataminer-apps-testing-legacy`

## Step 5 — Route to the next phase - NEW and UPDATE

Continue with Build: `dataminer-apps-build`.
