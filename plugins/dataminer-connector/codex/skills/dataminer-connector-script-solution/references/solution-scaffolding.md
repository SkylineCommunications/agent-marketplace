# Solution Scaffolding (verified commands)

> **Parent**: `dataminer-connector-script-solution/SKILL.md`. Template parameter authority: `dataminer-sdk/references/connector-template-reference.md`.

Verified with `Skyline.DataMiner.VisualStudioTemplates` (templates `dataminer-connector-solution` and `dataminer-connector-script`), .NET SDK 10.0.4xx, the official validator CLI (`Skyline.DataMiner.CICD.Tools.Validator`) 3.5.2, on Windows/PowerShell.

## 0. Pre-flight

```powershell
dotnet new update
dotnet new list dataminer-connector-script      # must list "DataMiner Connector Script  dataminer-connector-script  Python"
dotnet new list dataminer-connector-solution
```

If missing: `dotnet new install Skyline.DataMiner.VisualStudioTemplates`, then re-check. Still missing → **stop** and report (never hand-craft the project).

Check the output folder does not exist or is empty — never overwrite an existing solution.

Check Python for the virtual environment (step 6): `py -3.14 -c "import struct,sys; print(sys.version, struct.calcsize('P')*8)"` must report 3.14.x and `64` (**not** 3.15, not 32-bit). Missing → continue, but step 6 and gate G7 become **NOT RUN**; tell the user to install 64-bit Python 3.14.

## 1. Connector solution (virtual)

```powershell
dotnet new dataminer-connector-solution `
  --connector-name "<ConnectorName>" `
  --provider-name "Skyline Communications" `
  --vendor-name "<Vendor>" `
  --vendor-oid "1.3.6.1.4.1.8813.2.XX" `
  --device-oid "XX" `
  --integration-id "DMS-DRV-XXXX" `
  --element-type "<ElementType>" `
  --connection-type virtual `
  --param:author "<Author>" `
  -o "<OutputDir>\<ConnectorName>"
```

Notes:
- The message `The post action 84c0da21-… is not supported` (opens protocol.xml in VS) is harmless on the CLI.
- Output contains `Protocol.sln`, `protocol.xml`, `QAction_1` (precompile), `QAction_2` (after startup), `QAction_Helper`, `Internal`, `DefaultTemplates`, `Dlls`, `Documentation`, and an empty **Connector Scripts** solution folder.

## 2. Connector script project

Run **inside** the solution folder; name must follow `ConnectorScript_{n}`:

```powershell
cd "<OutputDir>\<ConnectorName>"
dotnet new dataminer-connector-script -n ConnectorScript_1 -o ConnectorScript_1 --param:author "<Author>"
```

Generates `manifest.json` (fresh `project.id` GUID), `ConnectorScript_1.pyproj`, `run/main.py` (requests-based skeleton), `tests/test_main.py`, `tests/__init__.py`, `requirements.txt` (`requests==…`), `README.md`, `.gitignore`.

Read the GUID back — never invent it:

```powershell
(Get-Content ConnectorScript_1\manifest.json | ConvertFrom-Json).project.id
```

## 3. Add the Python project to the solution

`dotnet sln add` **fails** for `.pyproj` on the CLI (Python Tools targets missing). Use `.slnx` and add the entry manually:

```powershell
dotnet sln Protocol.sln migrate          # creates Protocol.slnx
Remove-Item Protocol.sln
Rename-Item Protocol.slnx "<ConnectorName>.slnx"
$pyGuid = ([xml](Get-Content ConnectorScript_1\ConnectorScript_1.pyproj)).Project.PropertyGroup[0].ProjectGuid.Trim('{}')
```

Replace `<Folder Name="/Connector Scripts/" />` with:

```xml
<Folder Name="/Connector Scripts/">
  <Project Path="ConnectorScript_1/ConnectorScript_1.pyproj" Type="888888a0-9f3d-457c-b088-3a5042f75d52" Id="<pyGuid>">
    <Build Project="false" />
  </Project>
</Folder>
```

- `888888a0-9f3d-457c-b088-3a5042f75d52` = Python project type. `Build Project="false"` keeps `dotnet build` and the validator working.
- If the user insists on `.sln`, add a `Project("{888888A0-9F3D-457C-B088-3A5042F75D52}")` entry nested under the `Connector Scripts` folder with only `ActiveCfg` lines (no `Build.0`). `.slnx` is the default because it is verified and matches the reference solution.

## 4. Remove unused template QActions

A connector script solution normally needs no QActions. Unless the approved plan uses them:

1. Delete folders `QAction_1` and `QAction_2`; remove their `<Project>` lines from the `.slnx` (keep the empty `/QActions/` folder).
2. In `protocol.xml` empty `<QActions>`, `<Groups>`, `<Triggers>`, `<Actions>`, `<Timers>` (keep the elements, empty), keep `Param 2 AfterStartup`.
3. Keep `QAction_Helper` (DIS expects it; it builds stand-alone). Do not hand-edit `QAction_Helper.cs`; regenerate only via `dataminer-connector-qaction-helper` when C# code consumes it.

## 5. Root housekeeping

- Root `.gitignore` (template has none): `.vs/`, `bin/`, `obj/`, `*.user`, `*.suo`, `__pycache__/`, `*.pyc`, `.venv/`.
- Optionally `git init` when the user wants a repo (ask; never push).

## 6. Virtual environment (automatic)

Create the project-local `.venv` in `ConnectorScript_1` right after scaffolding; do not leave it to the developer:

```powershell
cd "<OutputDir>\<ConnectorName>\ConnectorScript_1"
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -c "import struct,sys; assert sys.version_info[:2]==(3,14) and struct.calcsize('P')==8, sys.version; print(sys.version)"
if ((Get-Item requirements.txt).Length -gt 0) { .\.venv\Scripts\python.exe -m pip install -r requirements.txt }
```

- Never overwrite an existing `.venv`; if one exists, verify it with the assert line and reuse it.
- Re-run the `pip install` line whenever `requirements.txt` changes.
- `.venv/` is in the root `.gitignore`; never commit it.
- Register `.venv` in `ConnectorScript_1.pyproj` (`<InterpreterId>` + `<Interpreter>` item, exact XML in `python-script.md` §5) so Visual Studio selects it automatically; no manual "Add Environment" step.

## 7. Baseline check

```powershell
dotnet build "<ConnectorName>.slnx"     # expect 0 errors
```

The validator reports `The specified page 'General' does not exist` (Major) until at least one Param is positioned on `General` — expected at this stage; it must be gone at the final gate.

## Resulting layout

```
<ConnectorName>/
├── <ConnectorName>.slnx
├── protocol.xml
├── Directory.Build.props
├── .gitignore
├── DefaultTemplates/  Dlls/  Documentation/  Internal/
├── QAction_Helper/
└── ConnectorScript_1/
    ├── ConnectorScript_1.pyproj  manifest.json  requirements.txt  README.md  .gitignore
    ├── run/main.py
    ├── tests/__init__.py  payload_rules.py  test_main.py  test_payload.py  test_push.py
    ├── tests/fixtures/<endpoint>_response.json  expected_payload.json
    └── tools/preview.py
```
