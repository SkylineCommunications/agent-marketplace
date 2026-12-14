---
name: dataminer-apps-publish
description: Director for the Publish phase of a DataMiner app (NEW, UPDATE, MIGRATION or BUG). Use after Build or Migrate to create App.info.json, create and run the tests, build, package and deploy the app, and test it on the live DataMiner system.
license: LicenseRef-Skyline-Agent-Marketplace
user-invocable: true
metadata:
  updated: 2026-12-08
  version: 1.3
---

# Publish

Test, build, package and bring the app to DataMiner. Use the scenario and workflow from Intake. Use the SDK path below only if Inspect confirmed the custom app belongs to an existing package. Do these steps in order, and only perform a step if the current scenario is listed in its title.

## Step 1 — Create App.info.json - NEW and MIGRATION

For DataMiner custom apps only; skip this step for the legacy way.

For standalone apps, put `App.info.json` in Vite's `public/` folder so the build copies it to the root of the output. For SDK-packaged apps, keep it at the web app project root. See `references/App.info.json` for an example.

- **NEW:** fill it in from the metadata in `PLAN.md`.
- **MIGRATION:** fill it in from the existing app (name, entry point, metadata).

| Field | Required | Description |
|-------|----------|-------------|
| `ID` | Yes for SDK-packaged apps | Keep an existing app's ID. Generate a GUID for a new SDK-packaged app; for standalone apps, omit it unless a staging override is requested |
| `Name` | Yes | Display name |
| `Description` | No | Short description of the app |
| `Color` | Yes | Accent color as a hex, RGB or HSL string |
| `Icon` | Yes | `ms-Icon--` prefix, Material icon name, or relative path to an image in the assets |
| `DefaultDocument` | No | Path to the home page |
| `Manifest` | No | Path to the web manifest |
| `Sections` | No | Array of landing-page sections |

## Step 2 — Create or update tests - NEW, UPDATE, MIGRATION and BUG

Base the tests on `e2e/TEST_PLAN.md`, using the testing skill for the app's hosting model:

- **DataMiner integrated app:** `dataminer-apps-testing`. Always use this one for MIGRATION.
- **Legacy way:** `dataminer-apps-testing-legacy`

- **NEW:** create the tests.
- **UPDATE and MIGRATION:** update the tests according to the updated test plan.
- **BUG:** add a regression test that fails without the fix.

## Step 3 — Run tests - NEW, UPDATE, MIGRATION and BUG

Run the tests with the testing skill from Step 2.

If tests fail, use the test output to find out whether the app or the test is wrong. Fix the app in Build (`dataminer-apps-build`), or in Migrate (`dataminer-apps-migrate`) for MIGRATION. Fix a wrong test with the testing skill. Then run the tests again.

## Step 4 — Create the build - NEW, UPDATE, MIGRATION and BUG

- **Existing SDK package:** check the [SDK guide's prerequisites](https://aka.dataminer.services/11857dHxT), then run `dotnet build "<package-project-path>" -c Release` from the solution folder to produce a fresh `.dmapp`.
- **Standalone or legacy app:** run the production build with the build script from the scaffold.

- The build must succeed without errors before the work is considered complete.
- Check that the output is complete and deployable: `index.html` and all assets are in the output folder.

## Step 5 — Verify the package or create the ZIP - NEW, UPDATE, MIGRATION and BUG

For DataMiner custom apps only; skip this step for the legacy way.

- **Existing SDK package:** verify that the `.dmapp` includes the expected web app under `AppInstallContent/ZipFiles/WebApp/`. Check the app files inside its `content.zip` before deploying.
- **Standalone app:** zip the **contents** of the app build output, not the folder itself. Check that `App.info.json` and `index.html` are at the root, all asset paths are relative, and all files use types allowed by `dataminer-apps-new`.

## Step 6 — Deploy - NEW, UPDATE, MIGRATION and BUG

Only deploy with explicit user approval. Approval to migrate is not approval to deploy.

**Existing SDK package:** make sure the user's deployment approval covers the target DMA and the whole package, including any other artifacts it installs. On a supported Windows setup, use the official [DataMinerDeploy tool](https://aka.dataminer.services/1186pC6m4) and its documented authentication (don't put passwords on the command line or in logs):

```powershell
dataminer-package-deploy from-artifact --path-to-artifact "<dmapp>" --dm-server-location "<host>"
```

If direct deployment is blocked, report why and give the user the `.dmapp` with the [supported installation options](https://aka.dataminer.services/installing-application-packages).

**Standalone app:** give the user the ZIP from Step 5 and tell them to upload it with **Add > Upload app** on the DataMiner landing page.

**Legacy way:** don't zip the build; deploy the build folder.

1. Check whether the host is local, or whether `C:\Skyline DataMiner\Webpages\Public` is reachable through a path you're allowed to use (for example an admin share the user has access to).
2. If the destination folder already exists, choose a new, unused `{BuildFolderName}`. Before copying, set Vite's `outDir` to that name and `base` to `/public/{BuildFolderName}/`, then rebuild. Update any hardcoded app asset paths, sign-in return URLs, and test URLs that use the old folder name. Verify that the rebuilt app loads its assets under the new path.
3. If access works, copy only the app's build folder there. Then open `http(s)://<your-dma>/auth/?url=%2Fpublic%2F{BuildFolderName}%2Findex.html` in the VS Code browser and continue with Step 7.
4. Only if direct deployment is blocked, say why, and tell the user:

   > "We added a build folder to the project named `{BuildFolderName}`. Copy that folder to the `C:\Skyline DataMiner\Webpages\Public` folder on your DataMiner system. Then open it through DataMiner's sign-in page at: `http(s)://<your-dma>/auth/?url=%2Fpublic%2F{BuildFolderName}%2Findex.html` (the `url` value is URL-encoded — `%2F` represents `/`). Opening `/public/{BuildFolderName}/index.html` directly will not have a session."

## Step 7 — Test the app on the live DMA - NEW, UPDATE, MIGRATION and BUG

Open the deployed app on the DataMiner system and test it, using the `dataminer-apps-inspect` skill. Ask the user for the host if you don't know it, and open the live app in the shared browser.

- **DataMiner custom app:** verify the installed app opens from DataMiner after a package deploy; package success alone doesn't prove the app was installed. For a standalone app, wait for the user to upload the ZIP and open their draft from the landing page. Only the uploader can see the draft. If the integrated browser shows a blank page or "We could not find the app", open a fresh page and sign in if asked.
- **Legacy way:** open it through `/auth/?url=%2Fpublic%2F{BuildFolderName}%2Findex.html`.

If the app doesn't work on the live DMA, find the cause with Debug (`dataminer-apps-debug`), which reproduces the problem with evidence and hands the fix to Build.

When it works, hand over to the user: what was built or changed, the test plan, the build and test commands with their actual results, and how to open the app.
