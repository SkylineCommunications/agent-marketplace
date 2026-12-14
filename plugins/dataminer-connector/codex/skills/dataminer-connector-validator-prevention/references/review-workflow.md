# Connector Review Execution Workflow

Authority scope: Read-only connector review procedure, `normal` and `first-release` output contracts, and optional cross-session verdict reporting for `dataminer-connector`.

> **Parent skill**: `dataminer-connector-validator-prevention/SKILL.md` — return there for prevention rules, severity policy, and XML authority boundaries.

---

## Read-Only Boundary & Required Authorities

Connector review (`REVIEW`) is strictly report-only. Apply `dataminer-manifest/references/read-only-assessment.md` before running diagnostics or writing optional coordination logs:

- Read source files in place; execute potentially writing diagnostics (`dotnet build`, `dataminer-validator`) only in a disposable copy with an external output directory.
- Never repair findings, add suppressions, regenerate `QAction_Helper`, or modify files during a `REVIEW` pass. Repairs require explicit user approval in a separate implementation turn.
- Load `dataminer-connector-core`, `dataminer-connector-debugging`, `dataminer-connector-xml-authoring`, `dataminer-connector-qaction`, and `dataminer-connector-validation` alongside this skill as applicable.

---

## Review Profile Contract

`normal` is the default profile. Never infer `first-release` from a version number, branch name, `NEW` classification, scaffold state, or "pre-release" wording.

Activate `first-release` **only** when the caller explicitly supplies `review_profile=first-release` and includes the connector lifecycle:

- **Review profile**: `normal` or `first-release`.
- **Connector lifecycle**: draft, shipped maintenance, first Catalog release, or another explicit lifecycle.
- **Checklist file**: external path or attachment for the supplied OneNote checklist (never stored in the repository; if absent, do not search the repository for a substitute).
- **Connection type**: SNMP, HTTP, serial, smart-serial, virtual, or confirmed repository-derived value.
- **Feature flags**: tables, writes, QActions, traps, DVE, DCF, Spectrum Analyzer, Matrix, topology, HTTP sessions, tests, and simulation.
- **Evidence paths/references**: vendor documentation/MIB/API, simulation, QAOps/device target, Catalog/DCP records, human UI evidence, approvals, and test results.

If a required first-release checklist, lifecycle, target, or approval input is missing, run all safe static checks and report the missing input as `UNVERIFIED` or `BLOCKED` without claiming release readiness. Retain checklist source version/date as `unknown` and preserve `SCRXXX` IDs verbatim. When a OneNote checklist item conflicts with schema, validator, SDK/DIS/QAOps, vendor, or safety facts, report `CONFLICT`, cite both sources, and block invalid/unsafe fix advice.

---

## Execution Steps

1. **Read the full connector**: Inspect `protocol.xml`, all QAction `.cs` files across `QAction_*/**/*.cs` (including subfolders in `QAction_1/` and `QAction_N/`), and the solution/project structure.
2. **Check XML conventions**:
   - All 10 required metadata tags, parameter camelCase naming, ascending numeric ID ordering (with Read/Write pair adjacency and identical `<Name>`/`<Description>`/`<Positions>`), abbreviated alarm tags, `trending` attribute, `<Decimals>8</Decimals>` on `date`/`datetime` parameters, numeric backend discreets, table PK `string` + separator `<NamingFormat>` + Measurement `tab=columns`, timer design, General/WebInterface UI layout, and XML comment hygiene (only copyright and justified `SuppressValidator` comments allowed).
   - SNMP table persistence: flag saved automatically polled `<ColumnOption type="snmp">` (`;save`) as **Major** on new/modified connectors and **Minor** on existing shipped connectors (include table PID, column PID, and source line; alarm/trending never justify `;save`).
3. **Check QAction quality**:
   - `.NET Framework 4.8` (`net48`) and **C# 7.3** compliance: flag as **Critical** any `dotnet build` error, `<LangVersion>` > `7.3`, `<Nullable>enable</Nullable>`, or C# 8.0/9.0+ syntax.
   - Entry-point `try/catch` with `e.ToString()`, bulk `SLProtocol` calls (never in loops), `CultureInfo.InvariantCulture`, Allman bracing, explicit access modifiers, `using` directives **inside** `namespace` across `QAction_*/**/*.cs` (`SA1200`/`CS1529`), multi-file `QAction_1` (`options="precompile"`, no global `QAction` class) + `ProjectReference` + `dllImport`, and log format `QA{protocol.QActionID}|MethodName|...`.
   - `<QAction row="true">` correctness (`Protocol.QActions.QAction-row`): verify `row="true"` on table-column, SNMP-table, and multithreaded-timer `options="group"` QActions or callers of `RowKey()`/`NewRow()`/`OldRow()`; flag deprecated `RowIndex()`; flag `row="true"` on standalone/HTTP-response/`_ContextMenu` triggers or QAction-filled table PIDs; flag as **Critical** any read-column `row="true"` QAction editing the same QAction-filled table (deadlock).
4. **Walk the normal quality domains**: Load and walk every domain in `references/review-checklist.md` without skipping domains where nothing looks obviously wrong.
5. **Apply `first-release` when explicitly selected**: Load `references/first-release-review-matrix.md` after the normal baseline; evaluate `existing` rows without duplicating normal findings, `enhance` rows for additional gates, and `new` rows only when `applies_if` is proven. Keep `Other Remarks`, `Remark (1st)`, and `Developer Comments` as manual context only. Reuse single build/validator/inventory runs across rows.
6. **Run diagnostics**: Run `dataminer-validator` (in a disposable copy) and incorporate findings alongside SNMP retrieval/MTU, smart-serial queue/Swarming/TLS, and existing RTE/Stream Viewer evidence.
7. **Categorize & suggest fixes**: Group findings by **Critical**, **Major**, **Minor**, and **Style** with concrete suggested fixes and post-fix validation steps. Recommend next remediation steps (XML structure first when XML and QAction issues coexist) without applying edits automatically.

---

## Output Format

Start with `### Classification: REVIEW`. For the `normal` profile, present:

| # | Severity | Domain | File | Line | Finding | Suggested Fix |
|---|----------|--------|------|------|---------|---------------|

Group by severity (Critical first), followed by summary counts, overall assessment, and recommended remediation order.

For `review_profile=first-release`, include the normal findings table and append:

```text
## First-Release Review Context
- Profile: first-release
- Lifecycle: [explicit lifecycle]
- Connection type: [value and evidence]
- Feature flags: [confirmed/inferred features]
- Checklist file: [external path or attachment; never a repository copy]
- Source version/date: unknown
- Supplied evidence: [paths, references, or unavailable items]

## Coverage Summary
| Domain | Applicable | PASS | FAIL | NOT_APPLICABLE | UNVERIFIED | BLOCKED | WAIVED | CONFLICT |
|--------|------------|------|------|----------------|------------|---------|--------|----------|

## First-Release Findings
| Checklist ID | Status | Severity | Domain | Location / Evidence | Developer feedback | Action / Owner |
|--------------|--------|----------|--------|---------------------|--------------------|----------------|

## Human and External Evidence Required
- [exact evidence request, owner, and release impact]

## Verdict
- AI code review: PASS/FAIL
- Release readiness: READY/NOT READY/BLOCKED/HUMAN SIGN-OFF PENDING
```

For every `FAIL` matrix row, include the matrix key and original source ID, exact repository-relative location, minimal 3–15 line snippet (redacting secrets), why it matters, concrete correction (unless `CONFLICT` blocks it), owner, and post-fix validation command. For `UNVERIFIED`/`BLOCKED`, name the missing prerequisite, unblock action, owner, and release impact.

---

## Cross-Session Reporting (Optional)

When spawned as a sibling session and the kickoff prompt supplies a `chat_session_id` or `session_id`:

1. If `send_session_message` is available, send the verdict (`PASS`/`FAIL`, Critical/Major/Minor/Style counts, blocking findings, and for `first-release` separate `AI code review` + `Release readiness` verdicts, coverage counts, and developer actions) with immediate delivery. Never substitute a background-agent ID.
2. If the tool is unavailable or delivery fails, state **verdict not delivered** and include the verdict locally. Do not invent another reporting tool or claim delivery without success.
3. Skip silently when no target session ID was provided.
