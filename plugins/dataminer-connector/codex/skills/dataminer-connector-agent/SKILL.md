---
name: dataminer-connector-agent
description: 'Reference material for DataMiner connector development: plan templates, Connector Map format, skill routing table, task routes, and NuGet package guidance. Loaded by the dataminer-connector agent for planning and execution.'
argument-hint: 'Describe the connector task: e.g. "create SNMP connector for Vendor X", "add HTTP polling group to existing connector", "fix validator error 2.5.1", "investigate why table is not populating", "review my connector", "generate help documentation"'
license: LicenseRef-Skyline-Agent-Marketplace
metadata:
  updated: 2026-12-02
  version: 2.24
---

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 2.24 | 2026-12-02 | Enforced exact backticked active-route skill IDs and `DataMiner Connector` ownership across all plans (including Lightweight Mode) and draft §4 confirmation summaries on Turn-1 `SCRIPTED` requests. |
| 2.23 | 2026-12-01 | Updated route matrix, `plan-templates.md`, and `task-routes.md` from multi-subagent delegation to single-agent `dataminer-connector` ownership backed by specialist skills. |
| 2.22 | 2026-11-30 | Updated `plan-templates.md` for explicit `row="true"` planning in the QActions table and same-table deadlock prevention (`Protocol.QActions.QAction-row`). |
| 2.21 | 2026-11-30 | Added the planning rule in `plan-templates.md` requiring `<Decimals>8</Decimals>` in both `<Interprete>` and `<Display>` for `options="date"`, `options="datetime"`, and `options="datetime:minute"` parameters. |
| 2.20 | 2026-11-20 | Added explicit classification headers to all plan templates in `plan-templates.md` to ensure Phase 1 task classification is retained in the final response and plan. |
| 2.19 | 2026-11-16 | Added the Prior-Change and Regression-History Gate in `task-routes.md` and `plan-templates.md` so `BUGFIX` and `FEATURE` plans check `<VersionHistory>` and git history before altering shipped `<NamingFormat>`, column types, foreign keys, or polling behavior. |
| 2.18 | 2026-10-27 | Updated `plan-templates.md` to require ordering planned parameters strictly from low PID to high PID (with only the read/write pair exception; never grouped or interleaved by page/endpoint) and using `Request@pid` instead of `Request@url` when a parameter holds an HTTP request URL. |
| 2.17 | 2026-10-26 | Added explicit planning rule in `plan-templates.md` requiring read/write parameter pairs to be planned with identical `<Name>`, `<Description>`, and `<Positions>` (never `_Write` or `(Write)` suffixes). |
| 2.16 | 2026-10-23 | Added auto-generated worktree placeholder branch detection and prompt-aligned semantic branch naming constraint via rename_branch and rename_session. |
| 2.15 | 2026-10-23 | Updated Connector Map and FEATURE/NEW plan templates to plan multi-file folder/namespace structures inside `QAction_1/` (`precompile`) and explicit `dllImport="[ProtocolName].[ProtocolVersion].QAction.1.dll"` / `ProjectReference` wiring instead of assuming a single `QAction_1.cs` file. |
| 2.14 | 2026-10-22 | Clarified that conditional `QAction_Helper.cs` generation applies to both existing and planned QAction consumers (including NEW connectors with empty scaffold stubs) and forbade manual helper synthesis. |
| 2.13 | 2026-10-21 | Added dynamic minimum DataMiner version retrieval from official Software Support Lifecycles docs to avoid prompting users for omitted target versions. |
| 2.12 | 2026-10-16 | Enforced .NET Framework 4.8 (`net48`) and C# 7.3 for connector QActions and added the hard compilation gate forbidding non-compiling code from being returned to the user or committed/pushed to a PR. |
| 2.11 | 2026-10-12 | Added version bumping and VersionHistory synchronization guidance across plan templates, task routes, and validation gates. |
| 2.10 | 2026-10-07 | Relaxed requirement for IntegrationID, VendorOID, and DeviceOID; default to DMS-DRV-XXXX, 1.3.6.1.4.1.8813.2.XX, and XX when omitted. |
| 2.9 | 2026-10-07 | Renamed skill from dataminer-orchestrator to dataminer-connector-agent. |
| 2.8 | 2026-10-05 | Added discrete parameter planning rules with numeric backend for alarming and trending pre-known values. |
| 2.7 | 2026-10-02 | Added task-routes reference covering lifecycle route ownership, task-specific delegation, and final gates; archived historical orchestrator changelog. |
| 2.6 | 2026-09-27 | Aligned packaged resource references and execution contracts. |
| 2.5 | 2026-09-15 | Added connector task classes, artifact ownership, Connector Map route coverage, bounded retries, and task-specific final gates. |
| 2.4 | 2026-09-14 | Aligned planning with conditional QAction helper generation and helper-free projects. |
| 2.3 | 2026-09-11 | Replaced the removed connector guide URL with the current getting-started page. |
| 2.2 | 2026-05-14 | Added `dataminer-dis` routing and major-change compare planning guidance. |
| 2.1 | 2026-05-14 | Added `dataminer-sdk` routing and SDK-first planning rules. |
| 2.0 | 2026-04-13 | Removed duplicated Phase 1-6 workflow (now owned exclusively by the paired agent). Skill now focuses on reference routing, NuGet guidance, and constraints. |
| 1.2 | 2026-03-28 | Initial release. |

> **Paired agent**: `dataminer-connector` — owns the Phase 1–6 single-writer workflow, persona, and task classification. This skill owns plan templates, skill routing, task routes, and NuGet guidance. Keep shared concepts (phase names, classify categories) in sync.

- Schema reference: https://docs.dataminer.services/develop/schemadoc/SchemaProtocol.html
- Dev guide: https://docs.dataminer.services/develop/devguide/Connector/Getting_started_with_data_source_integrations.html
- Coding guidelines: https://docs.dataminer.services/develop/codingguidelines/CodingGuidelines.html
- Advanced functionality: https://docs.dataminer.services/develop/devguide/Connector/AdvancedFunctionality.html
- UI Components: https://docs.dataminer.services/develop/devguide/Connector/UIComponents.html

Load the `dataminer-connector-core` skill for shared naming conventions and constraints. Load `dataminer-sdk` whenever the plan touches project setup, validation, build, packaging, publish, deployment, or official Skyline package/tool selection. Load `dataminer-nugets` whenever the plan touches NuGet package selection or package-specific API usage. Load `dataminer-dis` when the user is working in Visual Studio with DIS available and code-relevant DIS features would materially improve the workflow.

## Reference Files

| Topic | Reference File |
|-------|---------------|
| Connector Map template, plan formats (FEATURE/BUGFIX/INVESTIGATION/REVIEW/DOCUMENTATION), lightweight mode | `dataminer-connector-agent/references/plan-templates.md` |
| Task routes, lifecycle route ownership, delegation rules, and task-specific final gates | `dataminer-connector-agent/references/task-routes.md` |
| Archived orchestrator changelog (v1.1–v3.8) | `dataminer-connector-agent/references/CHANGELOG.md` |

---

## NuGet Package Selection

Before proposing changes in the plan, load `dataminer-nugets` and consult `dataminer-connector-core/references/nuget-packages.md` to identify utility packages that should be used. **ALWAYS prefer official Skyline utility packages over custom implementations** for: rate calculations, SNMP helpers, type conversions, table context menus, trap parsing, table cleanup, protocol wrappers, InterApp calls, and interface utilization. List selected packages in the plan so the user can review them before implementation.

## SDK-First Planning Rule

- Every implementation plan must name the official Skyline SDK, template, CLI, Dev Pack, or NuGet packages that will be used.
- If a manual approach is proposed, the plan must explain why the official Skyline tool could not be used.
- Plans that touch `protocol.xml` must schedule validation during the work, not only at the end.
- Plans that may change shipped connector behavior must state whether compare/Major Change Checker review is required and whether it will be done through DIS Comparer or the official compare CLI.

---

## Skill Reference

| Activity | Skill to Load |
|----------|---------------|
| Naming conventions, IDs, C# code style | `dataminer-connector-core` |
| Official Skyline SDK/templates/CLI tools, Dev Packs, packaging/publish/deploy flow | `dataminer-sdk` |
| Code-relevant DIS workflows in Visual Studio (validator, comparer/MCC, MIB generation, version editor) | `dataminer-dis` |
| Protocol XML structure and editing | `dataminer-connector-xml-authoring` |
| QAction_Helper.cs generation from protocol.xml | `dataminer-connector-qaction-helper` |
| C# QAction development | `dataminer-connector-qaction` |
| Manipulating the DataMiner System from code (elements, parameters, scripts via IDms) | `dataminer-idms` |
| Skyline NuGet package selection and package-specific API usage | `dataminer-nugets` |
| New connector scaffolding | `dataminer-sdk` (load `references/connector-template-reference.md`) |
| Unit tests with SLProtocolMock | `dataminer-connector-unit-testing` |
| Validator CLI and result interpretation | `dataminer-connector-validation` |
| Inline validation gates (XSD, build quality) | `dataminer-connector-validation-gates` |
| Connector help/documentation pages | `dataminer-connector-help` |
| Polling Manager implementation (configurable per-data-set polling) | `dataminer-connector-polling-manager` |
| Build manifest (shared agent state) | `dataminer-manifest` |
| Structured agent logging | `dataminer-logging` |

## Connector Route Matrix

| Task class | Required analysis | Primary skill route (`dataminer-connector` single owner) | Final gate |
|---|---|---|---|
| NEW / FEATURE / BUGFIX | Full Connector Map and target/toolchain decision | `dataminer-connector-xml-authoring` → conditional `dataminer-connector-qaction-helper` → `dataminer-connector-qaction` → `dataminer-connector-unit-testing` | Build + official validator; compare when shipped behavior may change |
| SCRIPTED | API discovery & §4 confirmation summary | `dataminer-connector-script-solution` (official templates, virtual XML, Python, tests; optional `PACKAGE-ONLY`) | `G1–G10` gates (+ `P1–P3` when packaging requested) |
| INVESTIGATION / REVIEW | Full read-only Connector Map and source/evidence inventory | `dataminer-connector-debugging` or `dataminer-connector-validator-prevention` (`references/review-workflow.md`) | Evidence-backed report; no mutation |
| TESTING | Connector Map plus production/test project graph and seam boundary | `dataminer-connector-unit-testing` (or `dataminer-qaops-integration-testing` for live tests) | Exact test build/run; validator if production files changed |
| PACKAGING | Solution/project shape and package inputs | `dataminer-sdk` or `dataminer-connector-dmprotocol-packaging` (scripted: `dataminer-connector-script-solution`) | Official package command + content/identity verification |
| RELEASE | Version, branch, catalog, compare, and release metadata | `dataminer-sdk` / `dataminer-dis` / `dataminer-connector-validation` | Build + validator + compare/release evidence |
| DEPLOYMENT | Immutable artifact identity and target environment | Catalog/package/`dataminer-qaops` deployment route | Artifact hash, target result, rollback evidence |
| MIGRATION | Source/target project and compatibility map | `dataminer-sdk` + package/migration references | Source/target build, validator/compare, compatibility and rollback decision |

`dataminer-connector` owns execution ordering and retries directly as sole writer. Allow at most three attempts per failing gate with the exact finding; after the third failure, stop and report `BLOCKED`. For detailed lifecycle stage separation, task-type-specific execution rules, and required evidence per task class, see [references/task-routes.md](references/task-routes.md).

Always complete XML edits and conditional helper refresh before C# QAction changes (`references/plan-templates.md`).
REVIEW/INVESTIGATION bypass implementation repair gates and apply
`dataminer-manifest/references/read-only-assessment.md`.

---

## Constraints

- **ALWAYS verify and rename auto-generated worktree branches.** If the current branch is an auto-generated random placeholder (e.g. `<user>-<adjective>-<noun>`) or `<branch_rename_request>` is active, call `rename_branch` and `rename_session` on Turn 1 with a semantic name matching the connector change before planning or editing files.
- **NEVER skip the planning phase.** Every task gets a plan before implementation.
- **NEVER implement before building the Connector Map** (for existing connectors).
- **NEVER propose parameter/group/timer IDs without checking existing IDs** in the Connector Map.
- **ALWAYS prefer official Skyline SDK/templates/validator/packager/deploy tools over manual workflows.** If a manual fallback is required, state why.
- **For DataMiner connector QActions, ALWAYS target `.NET Framework 4.8` (`net48`) and `C# 7.3`.** Never use C# 8.0/9.0+ syntax or bump `<LangVersion>` above `7.3`.
- **Hard compilation gate: ONLY fully compiling code (`dotnet build` with 0 errors) may ever be returned to the user or committed/pushed to a PR.**
- **ALWAYS validate** after implementation. Do not consider a task complete without validation.
- **XML changes before QAction changes.** Always. Refresh `QAction_Helper` only when existing or planned code consumes generated members affected by the XML change (including NEW connectors whose QActions will reference `Parameter.*`), or when the user explicitly requests it; never manually synthesize `QAction_Helper.cs`. Preserve helper-free solutions.
- **Investigation tasks are read-only** until the user approves a fix.
- For XML topics not covered by loaded specialist skills (DCF, mediation, EPM, matrix, tree controls), load `dataminer-connector-protocol-xml` and the relevant bundled references. If the needed schema detail is not documented there, stop and request a reference expansion instead of reading raw `.xsd` files or guessing.
