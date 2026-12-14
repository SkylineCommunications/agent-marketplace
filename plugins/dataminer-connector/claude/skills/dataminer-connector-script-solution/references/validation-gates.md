# Validation Gates

> **Parent**: `dataminer-connector-script-solution/SKILL.md`. Run in order; max 3 fix attempts per gate, then stop and report `BLOCKED` with the raw output.

| # | Gate | Command / check | Pass criterion |
|---|---|---|---|
| G1 | Template present | `dotnet new list dataminer-connector-script` | listed |
| G2 | Baseline build | `dotnet build "<Name>.slnx"` right after scaffolding + slnx wiring | 0 errors |
| G3 | XML well-formed | `[xml](Get-Content protocol.xml -Raw)` | no exception |
| G4 | Identity triangle | `manifest.json project.id` == `<Script guid>`; `entry_point` == `run/main.py` | equal |
| G5 | Settings ↔ Arguments ↔ argparse | every `SettingRef@id` exists; every `<Argument name>` has `add_argument("--name")` and vice versa | 1:1 |
| G6 | Payload ↔ Params | `test_payload` key test | no unknown keys |
| G7 | Python tests | `.\.venv\Scripts\python.exe -m unittest discover -s tests -t . -p "test*.py" -v` (in `ConnectorScript_1`, `.venv` from scaffolding §6, verified 3.14 x64) | all OK |
| G8 | Validator | `dataminer-validator validate protocol-solution --solution-path "<Name>.slnx" --output-directory "<temp>" -of JSON` | 0 unsuppressed Critical/Major; Minor/Warning fixed or suppressed with justification |
| G9 | Final build | `dotnet build "<Name>.slnx"` | 0 errors |
| G10 | Hygiene | `requirements.txt` direct deps only; no secrets in pyproj/fixtures/README; no TODO/explanatory XML comments; `.gitignore` present; no `.venv`/`__pycache__` committed | all true |

Write validator output **outside** the solution (e.g. `%TEMP%\opencode\val-<Name>`), then read `Issues[]` (`Severity`, `ErrorId`/`Id`, `Description`). Interpretation and suppression syntax: `dataminer-connector-validation`.

## Known validator findings for connector scripts

| Finding | Cause | Resolution |
|---|---|---|
| Major: page `General` does not exist | No Param positioned on `General` | Expected right after scaffolding; resolved once Params exist |
| 2.53.2 (Param name) | Table column names are lowercase/snake_case JSON keys | `SuppressValidator 2.53.2 scripted connector matches on column name.` around `<Name>` |
| 2.9.7 (missing units) | Counts, ranks, supplies | Suppress "No units applicable" or add a real unit |
| 2.9.4 (invalid unit) | Currency/custom units such as `USD` | Suppress "valid unit" |
| 2.11.1 (missing range) | Signed or unbounded values | Suppress "range not applicable" or add `<Range>` |

Never rename a payload key just to satisfy a naming rule without changing `transform()` and the tests in the same step.

## Completion report must include

- Path of the solution, `.slnx`, script GUID.
- Result of each gate (PASS / FAIL / NOT RUN + reason), validator counts (incl. suppressed).
- Open points (UNVERIFIED items, e.g. secret delivery, wheels for `requests`).
- `.venv` path and Python version/bitness (or NOT RUN + reason).
- Next steps: open in VS (`.venv` is preselected via the `.pyproj`; after a fresh clone recreate it with `py -3.14 -m venv .venv`), run tests, .dmprotocol packaging via `references/packaging.md` when requested (gates P1–P3; no upload/deploy), Edge Node installation link https://docs.dataminer.services/dataminer/Functions/DataMiner_Edge/EdgeNodes/Installing_an_Edge_Node.html.
