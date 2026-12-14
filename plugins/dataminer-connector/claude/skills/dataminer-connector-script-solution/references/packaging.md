# Packaging a Connector Script Solution (`.dmprotocol`)

> **Parent**: `dataminer-connector-script-solution/SKILL.md`. Run **only on explicit request**, and only on a solution whose gates G1–G10 pass. Generic Packager CLI facts (local tool manifest, trailing-backslash `--output` gotcha, MSBuild wiring, Package Handoff Gate): `dataminer-connector-dmprotocol-packaging`. Package layout source: https://docs.dataminer.services/develop/devguide/Connector/DevelopingConnectorScriptsInVisualStudio.html#preparing-the-script-for-packaging. Rules partly ported from the ConnectorScriptAgent repository's scripted-protocol skill.

Scope: create and verify a local `.dmprotocol` file. **Uploading, installing and deploying are not implemented** in this workflow — never call an upload tool, `dataminer-package-deploy`, or Catalog upload, and never report the connector as uploaded or deployed.

## 1. Expected package content

```
Protocol/Protocol.xml
Scripts/<script-guid>/manifest.json
Scripts/<script-guid>/README.md
Scripts/<script-guid>/run/main.py
Scripts/<script-guid>/dependencies/             only when requirements.txt lists packages
  universal/                                     *-none-any.whl
  x86_64-windows-msvc/
  x86_64-linux-gnu/
```

- `<script-guid>` = `manifest.json` `project.id` = `<Edge><Scripts><Script guid>` (identity triangle, gate G4).
- Never packaged: `tests/`, fixtures, `tools/preview.py`, `.pyproj`, `.venv`, `__pycache__`, `.gitignore`.
- Wheels are resolved **by the packager** from `requirements.txt` (direct dependencies only; pip resolves the transitive graph). Never download wheels into the solution or commit them.

## 2. Pre-package checks (P1)

All must hold on the final files (most repeat G3–G10):

- Gates G1–G10 PASS in this session or the latest report; re-run G3–G5, G7 and G8 when files changed since.
- `protocol.xml` well-formed; `<Version>` is the version to ship; identity triangle holds; `entry_point` = `run/main.py`.
- Every `<Setting>` ↔ `<Argument>`/`<SettingRef>` ↔ argparse option is 1:1.
- `requirements.txt` lists direct third-party dependencies only, or is empty for stdlib-only scripts.
- No secrets in `run/`, `manifest.json`, README or `.pyproj`.

Any failure → fix in the owning file (builder) and re-run the gate; never package a failing solution.

## 3. Build the package (P2)

Run from the solution root (the folder with `protocol.xml`). Write output outside source folders, e.g. `<solution-root>\artifacts`.

```powershell
if (-not (Test-Path .config/dotnet-tools.json)) { dotnet new tool-manifest }
dotnet tool install Skyline.DataMiner.CICD.Tools.Packager   # skip when already in the manifest
dotnet tool restore
Remove-Item artifacts\*.dmprotocol -ErrorAction SilentlyContinue
dotnet tool run dataminer-package-create dmprotocol "." --output "artifacts" --name "<ProtocolName>"
```

- No trailing backslash inside quoted paths (`dataminer-connector-dmprotocol-packaging` gotcha).
- Pass `--version-override` only when the user asked for a version different from `<Version>`; never change the version on your own.
- Never handcraft or zip a `.dmprotocol` yourself. A packager failure → `BLOCKED` with the raw output.
- Wheel resolution needs the declared Python 3.14 x64 runtime and network access to the package index; when it fails, report the dependency stage and the raw error. Never remove or replace an approved dependency to make packaging pass.

## 4. Verify the package (P3)

```powershell
$pkg = Get-ChildItem artifacts\*.dmprotocol
Copy-Item $pkg.FullName "$env:TEMP\inspect.zip" -Force
Expand-Archive "$env:TEMP\inspect.zip" -DestinationPath "$env:TEMP\inspect-<Name>" -Force
Get-ChildItem -Recurse "$env:TEMP\inspect-<Name>" | Select-Object FullName
Get-FileHash $pkg.FullName -Algorithm SHA256
```

Pass criteria:

- Exactly one fresh `.dmprotocol` in the output folder.
- `Protocol/Protocol.xml` present, with the expected `<Name>` and `<Version>`.
- `Scripts/<script-guid>/manifest.json` and `Scripts/<script-guid>/run/main.py` present; folder name equals the script GUID.
- `dependencies/` present with wheels for every platform in `supported_platforms` when `requirements.txt` is non-empty; absent or empty otherwise.
- None of the "never packaged" items from §1.

If `Scripts/<guid>/` is missing, the installed packager does not support connector scripts: report `BLOCKED` with the packager version and the archive listing. Do not repair the archive by hand.

## 5. Report

Add to the completion report: package path, file name, size, SHA-256, packager version, protocol name/version, script GUID, archive listing (top two levels), and P1–P3 as PASS/FAIL/NOT RUN. State that the package was **not** uploaded or deployed, and that installing it is a separate, manual step.

Keep `artifacts/` out of source control (add it to the root `.gitignore` if missing). Commit the `.config/dotnet-tools.json` change.
