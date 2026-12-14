---
name: dataminer-connector-script-solution
description: 'Build a DataMiner Connector Script (Python, Edge Node) connector SOLUTION from an API endpoint: API contract discovery questions, official `dotnet new` template scaffolding, .slnx wiring, protocol.xml Params/Settings/Edge authoring, Python run/main.py, fixtures, unit tests, validation gates, and — on explicit request — packaging the solution into a local .dmprotocol (Protocol/ + Scripts/<guid>/ + resolved wheels) with the official Packager. Use for "create a scripted connector / connector script solution for API X" or "package this connector script solution as a .dmprotocol". Upload and deployment are not supported.'
argument-hint: 'Describe the API: e.g. "create a connector script solution for https://api.coinlore.net/api/ticker/?id=90" or "scripted connector for the Open-Meteo forecast endpoint"'
license: LicenseRef-Skyline-Agent-Marketplace
metadata:
  updated: 2026-12-02
  version: 1.8
---

# DataMiner Connector Script Solution Builder

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.8 | 2026-12-02 | Updated `references/api-discovery.md` so Turn-1 responses with a known sample/documented payload emit a draft §4 confirmation summary with proposed defaults, `Open points`, explicit `dataminer-connector-script-solution` + `G1–G10` ownership, and an approval prompt. |
| 1.7 | 2026-12-01 | Clarified in `references/api-discovery.md` to skip live HTTP GET probes when the user already provided a sample response or when the endpoint uses a reserved/test domain (`.invalid`, `example.com`). |
| 1.6 | 2026-12-01 | Consolidated `SCRIPTED` execution workflow (`CONTRACT MISMATCH` stop rule, Phases 1–6, and `PACKAGE-ONLY` verification) into this skill for direct single-agent `dataminer-connector` ownership. |
| 1.5 | 2026-11-30 | Added `references/packaging.md` (packaging gates P1–P3): build a local `.dmprotocol` from the solution with `Skyline.DataMiner.CICD.Tools.Packager`, verify the `Protocol/` + `Scripts/<guid>/` layout and resolved wheels, report the hash. Layout rules partly ported from the ConnectorScriptAgent repository's scripted-protocol skill. Upload and deployment remain unsupported. |
| 1.4 | 2026-11-18 | Aligned with repo conventions: removed the v1 package-builder section and references to components outside this repository; validator referred to as the official validator CLI; templates as `dotnet new` commands. |
| 1.3 | 2026-11-18 | Invalid values no longer fail the run: sentinel `-1` (or `-2147483648` for signed Params) + `<Exception>` → `N/A` on every numeric Param; `safe_number`/`safe_text`/`safe_utc_text` in the template; tests for sentinels and protocol exceptions. Triggered by CoinLore `csupply = "0?"`. |
| 1.2 | 2026-11-18 | `.venv` is registered in the `.pyproj` (`InterpreterId` + `Interpreter` item) so Visual Studio selects it automatically (`python-script.md` §5). |
| 1.1 | 2026-11-18 | Project-local `.venv` (Python 3.14 x64, verified) is now created automatically during scaffolding (`solution-scaffolding.md` §6); G7 runs in it; report includes the venv. |
| 1.0 | 2026-11-18 | Initial release. API-discovery and confirmation rules, official-template scaffolding, tests, and validation gates. Verified against template output, the official validator CLI (`Skyline.DataMiner.CICD.Tools.Validator`) 3.5.2, and the `Coinlore_ScriptedConnector` reference solution. |

> **Paired agent**: `dataminer-connector` owns the `SCRIPTED` route end-to-end: classification, API discovery & confirmation summary (`references/api-discovery.md`), explicit user approval before disk writes (stopping immediately on `CONTRACT MISMATCH`), official-template scaffolding, `protocol.xml` + Python + unit tests authoring, G1–G10 validation gates (`references/validation-gates.md`), and — on explicit request or `PACKAGE-ONLY` for an existing connector script solution (`<Edge><Scripts><Script>` + `ConnectorScript_*`) — local `.dmprotocol` packaging via P1–P3 (`references/packaging.md`). This skill owns the runtime contract, file formats, templates, and gates.

## Sources of truth

| Topic | Source |
|---|---|
| Visual Studio project, registration, packaging layout | https://docs.dataminer.services/develop/devguide/Connector/DevelopingConnectorScriptsInVisualStudio.html |
| Edge Node / Data API payload rules, run behavior, tests | https://docs.dataminer.services/develop/devguide/Connector/ConnectorScript/Python/TestConnectorScripts.html |
| Table/JSON mapping | https://docs.dataminer.services/dataminer/Functions/Data_Sources/Data_API.html |
| Connector template parameters | `dataminer-sdk/references/connector-template-reference.md` |
| Generic protocol.xml schema and validator rules | `dataminer-connector-protocol-xml`, `dataminer-connector-validator-prevention`, `dataminer-connector-validation` |
| Reference implementation | `Coinlore_ScriptedConnector` (two endpoints, scalars + one table, stdlib HTTP, full test suite, validator clean) |

When a rule here conflicts with the live docs, the live docs win; report the conflict.

## What a Connector Script solution is

A normal DataMiner connector solution (`protocol.xml`, `virtual` type) with **no QActions doing the work**. A Python project (`ConnectorScript_N`) runs on a DataMiner **Edge Node** on a schedule, collects data, and POSTs JSON to the local Edge Node. The Data API maps the JSON keys onto the connector's `<Param>` names.

```
API ──(Python run/main.py on Edge Node, every <Schedule>)──► POST localhost:5016/api/data ──► Data API ──► element Params/tables
             ▲ --arg=value from <Edge><Scripts><Script><Arguments> ← <Settings>
```

Identity triangle (must be identical): `manifest.json` `project.id` = `<Script guid>` in protocol.xml = packaged `Scripts/<guid>/` folder.

## Reference files (load on demand)

| File | Load when |
|---|---|
| `references/api-discovery.md` | Intake (probing, questions, §4 confirmation summary, approval) and checking the approved contract against the live API |
| `references/solution-scaffolding.md` | Implementation – running official `dotnet new` templates, wiring `.slnx`, `.venv` setup, cleanup |
| `references/protocol-xml-edge.md` | Implementation – Params, tables, Settings, Edge, suppressions |
| `references/python-script.md` | Implementation – `run/main.py`, dependencies, manifest, README |
| `references/testing.md` | Implementation – fixtures, `payload_rules.py`, tests, preview tool |
| `references/validation-gates.md` | Validation – the full G1–G10 gate checklist, completion report, and commands |
| `references/packaging.md` | Packaging (explicit request or `PACKAGE-ONLY` only) – build and verify a local `.dmprotocol` (gates P1–P3) |
| `references/templates/*.py.template` | Copy-and-adapt starting points (stdlib HTTP variant); save without the `.template` suffix |

## Hard rules (summary — details in references)

1. **One API contract per transaction.** Never invent endpoints, fields, auth, units, or settings. Unknown → ask. Never reuse values from an earlier request/session.
2. **Official templates only** for the solution and script project (`dotnet new dataminer-connector-solution` with `--connection-type virtual`, then `dotnet new dataminer-connector-script`). Never hand-create `manifest.json` GUIDs or `.pyproj` files.
3. **Every published JSON key = one `<Param><Name>`** (exact, case-sensitive). Scalars → scalar Params; arrays of objects → table Params whose column Param names equal the row keys. A key without a Param is silently lost.
4. **Every table row has a stable, unique, non-empty `id`** as first key; one spelling (`id`) everywhere.
5. **Settings → Arguments → argparse**: each configurable input is one `<Setting>`, one `<Argument>` + `<SettingRef>`, and one `parser.add_argument("--<name>")`. Arguments arrive as `--name=value`. No settings when the API needs no input.
6. **Payload contract**: non-empty JSON object, ≤ 1 MB, no NaN/Infinity, no booleans (convert to text), no top-level `null` (send `N/A` or omit deliberately), empty arrays are ignored (cannot clear a table).
7. **Run contract**: every network call has a timeout (run is killed after 300 s); structural failures (API/Edge Node unreachable, invalid JSON, wrong response shape, missing row `id`) must raise (non-zero exit) — never catch-and-print; `EDGE_RUN_SECRET` → `runSecret` header; never log secrets.
7a. **Invalid values never fail the run**: missing/invalid numeric values → sentinel (`-1`, or `-2147483648` for Params that can be negative) + warning; missing text → `"N/A"`. Every numeric Param has an `<Exception>` mapping its sentinel to `N/A` (`python-script.md` §2a, `protocol-xml-edge.md` §4a).
8. **Dependencies**: prefer the standard library (`urllib`); `requirements.txt` lists only **direct** third-party dependencies (never `pip`, never transitive). If the template's `requests` is unused, remove it.
9. **No secrets in the repo**: not in `.pyproj` Debug Script Arguments, fixtures, README, or tests.
10. **Gates before "done"**: Python tests green, protocol↔payload key test green, `dotnet build` 0 errors, the official validator CLI (`Skyline.DataMiner.CICD.Tools.Validator`) 0 unsuppressed Critical/Major (Minor/Warning fixed or justified-suppressed).
11. **Packaging only on explicit request**, after all gates pass, following `references/packaging.md`: official Packager only, never a hand-made archive, verified `Scripts/<guid>/` content. **No upload or deployment** — not implemented; never claim either.
