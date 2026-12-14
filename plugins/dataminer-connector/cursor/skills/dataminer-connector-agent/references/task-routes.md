# Connector Task Routes, Lifecycle, and Final Gates

Authority scope: This reference defines the lifecycle route ownership, review and lifecycle context,
task-type-specific execution rules, and final completion gates for the single-owner `dataminer-connector` agent.

> **Parent skill**: `dataminer-connector-agent/SKILL.md` — return there for skill routing and planning rules.

---

## Connector Lifecycle Route Ownership

Keep these stages separate even when one pipeline invokes them sequentially:

| Stage | Owner/authority | Completion evidence |
|-------|-----------------|--------------------|
| Build and protocol validation | `dataminer-connector` + `dataminer-connector-validation` | Exact solution/project identity, build output, and official validator result |
| Package creation | `dataminer-sdk`, `dataminer-connector-dmprotocol-packaging`, or (connector scripts) `dataminer-connector-script-solution/references/packaging.md` | Fresh artifact, version/protocol identity, inspected contents, and SHA-256 |
| QAOps integration verification | `dataminer-qaops-integration-testing` + `dataminer-qaops-test-runs` | `.dmtest` identity, target, credentials/BridgeId gate, discovery, exact filter, per-test results, logs, and cleanup. Escalation: email `support.boost@skyline.be` on infrastructure/provisioning failures. |
| Catalog publication | Catalog/release owner + official CatalogUpload route | Explicit Catalog target, upload result, immutable artifact identity, and metadata validation |
| Deployment | Official DataMinerDeploy/Catalog/QAOps route | Target environment, deployed version/hash, health/rollback result |
| Post-deploy verification | Request-specific test owner | Runtime result tied to the deployed artifact and target; unresolved failures remain visible |

Do not report a later-stage outcome from an earlier-stage success. A package is not published, a published artifact is not deployed, and a deployed artifact is not runtime-verified until its own gate passes.

---

## Review and Lifecycle Context

When analyzing tasks for `REVIEW`, `TESTING`, `PACKAGING`, `RELEASE`, `DEPLOYMENT`, or `MIGRATION`, read the full connector surface relevant to the route: `protocol.xml`, all affected QAction `.cs` files, solution/project structure, package/tool manifests, and existing release/deployment metadata. Read-only routes must not mutate files.

Before planning, establish the review context:

- **Review profile**: `normal` by default, or explicit `first-release`.
- **Connector lifecycle**: draft, shipped maintenance, first Catalog release, or another explicit lifecycle.
- **Checklist file**: external path or attachment for the supplied OneNote checklist; never search the repository for a raw checklist copy.
- **Connection type**: from the connector plus caller confirmation where conditional rules depend on it.
- **Feature flags**: tables, writes, QActions, traps, DVE, DCF, Spectrum Analyzer, Matrix, topology, HTTP sessions, tests, and simulation.
- **Evidence supplied**: vendor documentation/MIB/API, simulation, QAOps/device target, Catalog/DCP records, human UI evidence, approvals, and test results.
- **Required human sign-offs**: named owners and any known exceptions or waivers.

Do not infer `first-release` from version, branch, NEW classification, scaffold state, or "pre-release" wording. If a first-release request lacks lifecycle or evidence context, carry the gap into the plan as `UNVERIFIED`/`BLOCKED`; do not silently default it or claim release readiness.

For **REVIEW** plans:
- Include the complete review context: profile, lifecycle, external checklist path, connection type, feature flags, supplied/missing evidence, human sign-offs, and the expected developer feedback format (`normal` remains the default).
- A `first-release` plan must state that the normal baseline runs first, the first-release matrix is loaded only after explicit opt-in, existing findings are not duplicated, and unresolved external/runtime evidence prevents a `READY` release verdict.
- See `dataminer-connector-agent/references/plan-templates.md#plan-format-review` for the complete Review Plan template.

---

## Task-Type-Specific Execution

When executing Phase 4 (Implement), `dataminer-connector` owns the route directly using the specialist skills for the classified task type:

- **NEW**: Scaffold using `dataminer-sdk` (`references/connector-template-reference.md`), then execute Phase 4 steps 2–8 if initial parameters were planned. Note that `multipleGet` on groups cannot be used for groups with table parameters in it, and the after-startup chain can still be used for one-time initialization (such as executing an initialization QAction), but must not be used to poll data that will be retrieved through a timer.
- **FEATURE**: Author XML changes first using `dataminer-connector-xml-authoring` with the approved version bump and `<VersionHistory>` entry. For non-breaking additions, increment MinorVersion (e.g. `1.0.0.4` -> `1.0.0.5`); for breaking changes or major redesigns, increment MajorVersion (e.g. `1.0.0.4` -> `1.0.1.1`). Root `<Version>` must always match the latest `<MinorVersion>` ID. Ensure the `<MinorVersion>` entry contains `<Date>` (`YYYY-MM-DD`), `<Provider>` (`<Author>` and `<Company>Skyline Communications</Company>`), `<Changes>` (`<NewFeature>` and/or `<Change>`), and optional `<References><TaskId>`. Execute Phase 4 steps 2–8.
- **BUGFIX**: Before proposing changes to shipped XML or C# logic, run the **Prior-Change and Regression-History Gate** below so fixing one regression does not silently undo an earlier task. Author XML changes first using `dataminer-connector-xml-authoring` with the approved version bump and `<VersionHistory>` entry (typically a MinorVersion increment e.g. `1.0.0.4` -> `1.0.0.5`, or a MajorVersion increment when the fix alters breaking display-key/PK/schema contracts). Root `<Version>` must synchronize with the latest `<MinorVersion>` ID. The `<MinorVersion>` entry must include `<Fix introducedIn="...">` referencing the version where the defect was introduced, `<Date>`, `<Provider>`, and optional `<References><TaskId>`. Execute Phase 4 steps 2–8.
- **INVESTIGATION**: Load `dataminer-connector-debugging` and `dataminer-manifest/references/read-only-assessment.md` for read-only analysis. Present diagnosis findings with evidence; ask the user before transitioning to a `BUGFIX` workflow.
- **REVIEW**: Load `dataminer-connector-validator-prevention` (`references/review-checklist.md` and `references/review-workflow.md`) with the approved Review Plan and all review-context fields. Incorporate disposable-copy validator results, row-level developer feedback, and separate AI code-review/release-readiness verdicts.
- **DOCUMENTATION**: Load `dataminer-connector-help` and `dataminer-docs-house-style` using the Connector Map. Verify front matter, exact path/filename, conditional sections, TOC placement, topic UIDs, and links before completion.
- **TESTING**: Build the Connector Map and test/project map first; use `dataminer-connector-unit-testing` (or `dataminer-qaops-integration-testing` for live system tests), build and run the exact test project, followed by the official validator when production connector files were touched.
- **PACKAGING**: Do not alter XML/C# source unless the package gate identifies a source defect. Connector script solutions (`<Edge><Scripts>` + `ConnectorScript_*`) follow `dataminer-connector-script-solution/references/packaging.md` (`PACKAGE-ONLY` mode; see [SCRIPTED Route](#scripted-route)); otherwise use `dataminer-sdk` for SDK-style output or `dataminer-connector-dmprotocol-packaging` for classic solutions, then verify package contents and build.
- **RELEASE**: Resolve version/branch/catalog inputs, run build, official validator, and compare/Major Change review when shipped behavior can change; use `dataminer-sdk` and `dataminer-dis` where applicable.
- **DEPLOYMENT**: Treat the connector/package as immutable input. Validate artifact identity and target environment first, then use the approved Catalog/package/QAOps deployment skill; do not re-author source as part of deployment. Contact `support.boost@skyline.be` if QAOps deployment or target provisioning fails.
- **MIGRATION**: Record source and target project/toolchain/package shapes in the Connector Map, preserve behavior through build/validator/compare gates, and require an explicit rollback or compatibility decision before release.
- **SCRIPTED**: see [SCRIPTED Route](#scripted-route).

---

## SCRIPTED Route

Connector script solutions (Python script running on an Edge Node) are built directly by `dataminer-connector` using `dataminer-connector-script-solution`.

- **Trigger**: only explicit wording such as "scripted connector", "connector script", "ConnectorScript", "Python connector" or "Edge Node connector". Never infer SCRIPTED from an API, REST, JSON or HTTP request alone: "create a connector for API X" is **NEW** on the classic route. Never ask the user whether they want a scripted connector.
- **Analyze**: load `dataminer-connector-script-solution` and run `references/api-discovery.md` §1–§4: probe when needed (one GET per real reachable public, read-only endpoint; never probe `.invalid` or `example.com` or when a sample response is already supplied), fill the contract checklist, and gather any open questions into §4 item 8 (`Open points`). No classic Connector Map, example finder, or QAction/`SLProtocol` planning.
- **Plan**: when the endpoint and sample/documented response are known, present the draft §4 confirmation summary immediately on Turn 1 (with proposed defaults and `Open points` for any omitted vendor/connector name/author/schedule), headed by `### Classification: SCRIPTED`, explicitly naming `DataMiner Connector` + `dataminer-connector-script-solution` and the `G1–G10` validation gates (plus `P1–P3` if packaging was requested), and ending with `"Please confirm any open points above — do you approve creating this solution?"`. Even when auth/response shape is unknown so §4 cannot yet be drafted, still name `dataminer-connector-script-solution` (`G1–G10` gates) and state that nothing is written before explicit approval.
- **Implement**: verify the approved summary against the live probe responses first — on any mismatch or missing required field, stop immediately with `CONTRACT MISMATCH` (no disk writes) and return to the user for re-approval (at most three attempts). Otherwise scaffold with official `dotnet new` templates (`references/solution-scaffolding.md`), author `protocol.xml` (`references/protocol-xml-edge.md`), write `run/main.py` (`references/python-script.md`), and add fixtures/unit tests (`references/testing.md`).
- **Validate**: run gates `G1–G10` (`references/validation-gates.md`), including `dotnet build` and the official `dataminer-validator` CLI, fixing findings in the owning file (at most three attempts per gate, then `BLOCKED`). Offer connector help documentation (`dataminer-connector-help`) as an optional next step.
- **Ownership**: `dataminer-connector` is the sole writer of the generated solution (`protocol.xml`, `ConnectorScript_*`, Python sources, fixtures, tests).
- **Final gate**: the `G1–G10` gate table (`validation-gates.md`) with build, Python unit tests, and official validator PASS; a gate that did not run is `NOT RUN`, never PASS. When packaging was requested, also `P1–P3` from `dataminer-connector-script-solution/references/packaging.md`.
- **Packaging (explicit request only)**: a scripted connector can be packaged into a local `.dmprotocol` following `dataminer-connector-script-solution/references/packaging.md` (never via the classic QAction packaging route).
  - *With creation* ("…and package it as a .dmprotocol"): add a "Packaging: local .dmprotocol in `<solution>/artifacts`" line to the §4 confirmation summary and run `P1–P3` after `G1–G10` pass.
  - *Existing solution* ("package my scripted connector at <path>"): confirm it is a connector script solution (`<Edge><Scripts><Script>` in `protocol.xml` + a `ConnectorScript_*` project; otherwise return `NOT A CONNECTOR SCRIPT SOLUTION`), state the plan (solution path, protocol name/version, output folder, no upload) and ask for approval, then run `G1–G10` (fixing only packaging blockers and listing every touched file) followed by `P1–P3` (`PACKAGE-ONLY` mode).
  - Report the package path, SHA-256, packager version, and archive listing; state explicitly that nothing was uploaded or deployed.
- **Out of scope**: uploading, installing, or deploying a scripted connector package (not implemented). If asked, say so and offer the local `.dmprotocol` instead.

---

## Prior-Change and Regression-History Gate

Before modifying or reverting an existing `<NamingFormat>`, foreign-key column, parameter/column interpretation type, discreet mapping, or polling/trigger chain on a shipped connector (`BUGFIX` or `FEATURE`):

1. **Inspect `<VersionHistory>` (including `<MajorVersion><Changes><Change><Impact>` and `<MinorVersion>` entries):** Identify which release and `<TaskId>` introduced the current XML or QAction behavior and why (for example, when a `<MajorVersion>` was created specifically to add a segment to a table's `<NamingFormat>`).
2. **Inspect git history (`git log -S` / `git log -L` when available):** Read the commit diff that introduced the touched lines so `introducedIn="..."` is verified from history rather than guessed, and confirm every requirement that prior change satisfied.
3. **Check Alarm Console & consumer coupling on `<Monitored>true</Monitored>` tables:** When any column of a table has `<Monitored>true</Monitored>`, DataMiner's Alarm Console identifies alarmed rows solely through the table's Display Key (`<NamingFormat>`). Removing a segment from `<NamingFormat>` strips that context from live alarms, alarm templates, correlation rules, dashboards, and reports.
4. **Preserve both requirements or surface the trade-off explicitly:** Never silently drop a previously shipped capability to fix a regression. Either preserve both behaviors cleanly (for example, using a QAction-formatted `type="retrieved"` column for optional display-key context) or document the deliberate trade-off, consumer impact, and versioning choice explicitly in the plan (`Risks` / `Open questions`) for human approval.

---

## Version Bumping and VersionHistory Synchronization Rules

All connector versions follow the 4-part DPML format: `Branch.SystemVersion.MajorVersion.MinorVersion` (e.g. `1.0.0.1`).

### Bumping Rules
- **Initial Release** (e.g. `1.0.0.1` for a new connector):
  - Sets root `<Version>` to `1.0.0.1`.
  - Creates `<VersionHistory>` with `<Branch id="1">`, `<SystemVersion id="0">`, `<MajorVersion id="0">`, and `<MinorVersion id="1">` containing `<Changes><NewFeature>Initial version</NewFeature></Changes>`.
- **MinorVersion increment** (e.g. `1.0.0.4` -> `1.0.0.5`):
  - Used for routine features, enhancements, optimizations, and bug fixes that maintain backward compatibility.
  - Adds a new `<MinorVersion id="...">` under the current `<MajorVersion>`.
- **MajorVersion increment** (e.g. `1.0.0.4` -> `1.0.1.1`):
  - Required for breaking changes or Major Changes (e.g., parameter ID reallocations, table index restructuring, incompatible communication changes, or findings flagged by DIS Comparer / Major Change Checker).
  - Starts a new `<MajorVersion id="...">` element, resets `<MinorVersion id="1">`, and documents breaking impact in `<MajorVersion><Changes><Change><Impact>...</Impact></Change></Changes>`.
- **SystemVersion / Branch increment**:
  - Incremented only when targeting a distinct major DataMiner system version or branching an independent connector evolution line.

### Synchronization Rules
- The root `<Version>` element directly under `<Protocol>` MUST exactly match `Branch.SystemVersion.MajorVersion.MinorVersion` corresponding to the latest `<MinorVersion>` node in `<VersionHistory>`.
- Never update `<Version>` without adding the corresponding `<MinorVersion>` in `<VersionHistory>`, and never add a `<MinorVersion>` without updating root `<Version>`.

### Required Node Structure
Every `<MinorVersion>` element must contain:
- `<Date>`: Release date in `YYYY-MM-DD` (`xs:date`).
- `<Provider>`:
  - `<Author>`: Author name.
  - `<Company>`: `Skyline Communications`.
- `<Changes>`: Choice of one or more of:
  - `<NewFeature>`: Clear summary of added capability.
  - `<Fix introducedIn="...">`: Bug fix summary with the `introducedIn` attribute set to the version where the bug was introduced (e.g. `introducedIn="1.0.0.2"`).
  - `<Change>`: Behavioral modification, performance optimization, or UI adjustment.
- `<References>` (optional): `<TaskId>` referencing the associated DCP / tracking task ID.

---

## Final Gate by Task Class

Run the task's required final gate after all workers finish:

| Class | Required final evidence |
|---|---|
| NEW / FEATURE / BUGFIX | `dotnet build --warnaserror` (0 errors, `.NET Framework 4.8` / `C# 7.3` verified; **only fully compiling code may ever be returned to the user or committed/pushed to a PR**) plus official validator; compare/Major Change review when shipped behavior may change; `<Version>` matches latest `<MinorVersion id="...">` in `<VersionHistory>` |
| TESTING | Exact test project build (0 compilation errors) and test result; official validator if production connector files changed |
| REVIEW / INVESTIGATION | Read-only findings with evidence; no mutation or success-shaped claim |
| DOCUMENTATION | Required page output plus front matter, exact path/filename, conditional-section, TOC/topic UID, and link validation |
| PACKAGING | Successful official package command, package-content inspection, and source/build identity |
| RELEASE | Build, official validator, version/release metadata, and compare/Major Change evidence when applicable |
| DEPLOYMENT | Immutable artifact hash/identity, target/environment confirmation, deployment result, and rollback evidence |
| MIGRATION | Source/target build, validator/compare result, compatibility decision, and rollback/migration evidence |
