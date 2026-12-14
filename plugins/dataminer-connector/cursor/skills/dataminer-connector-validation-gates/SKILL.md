---
name: dataminer-connector-validation-gates
description: 'Run inline validation gates during connector development: schema verification for protocol.xml, C# style prevention (SA1505/SA1508/SA1028), and build quality checks for QActions. Use between XML authoring and QAction development to catch errors early.'
argument-hint: 'Describe the validation task: e.g. "validate XML after authoring", "check build quality after QAction changes", "run schema verification gate"'
license: LicenseRef-Skyline-Agent-Marketplace
metadata:
  updated: 2026-12-01
  version: 2.6
---

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 2.6 | 2026-12-01 | Updated Step 4 build failure handling and paired-agent description for single-agent `dataminer-connector` ownership. |
| 2.5 | 2026-11-30 | Added Step 2 `<QAction row="true">` verification rules (valid trigger targets, required `row="true"` for row context, forbidden uses on standalone/response/context-menu triggers, and read-column same-table deadlock check). |
| 2.4 | 2026-10-27 | Added explicit Step 2 checks for strict low-to-high `<Params>` ordering (never interleaving higher-ID tables before lower-ID parameters) and HTTP `Request@pid` vs `Request@url` (forbidding `url="[param:...]"`). |
| 2.3 | 2026-10-23 | Expanded Step 3 C# Style Gate scope from `QAction_*/QAction_*.cs` to `QAction_*/**/*.cs` to cover multi-file QAction projects and enforced `using`-inside-`namespace` (`SA1200`/`CS1529`). |
| 2.2 | 2026-10-16 | Enforced .NET Framework 4.8 (`net48`) and C# 7.3 in Step 4 and made a zero-error `dotnet build` a hard blocker before returning code to the user or committing/pushing to a PR. |
| 2.1 | 2026-10-07 | Updated agent reference to dataminer-connector-qaction-writer. |
| 2.0 | 2026-05-27 | Removed EcsAgent CLI dependency. XML validation is now agent-driven using `dataminer-connector-protocol-xml` schema files. C# style is prevention-only (no post-hoc CLI fixer). Build validation uses plain `dotnet build`. |
| 1.2 | 2026-05-24 | Step 8 (official validator checkpoint) replaced inline CLI snippet with a pointer to `dataminer-connector-validation` for the full CLI reference. |
| 1.1 | 2026-04-13 | Added Step 3: Fix C# (fix-csharp) for SA1505/SA1508/SA1028 auto-fix. Renumbered subsequent steps. |
| 1.0 | 2026-04-07 | Initial release. |

# Validation Gates

Inline validation gates that run between development phases to catch errors before they cascade. No external CLI tool is required — gates are implemented via agent-driven schema verification and standard `dotnet build`.

> **Paired agent**: `dataminer-connector` — runs these gates directly between XML, helper, C#, and test steps. This skill owns gate definitions and result interpretation.

## Step 1: Locate the solution

1. Locate the connector solution root (folder containing `.sln` or `.slnx`).
2. Identify `protocol.xml` (usually at the root of the connector project folder).

## Step 2: XML Schema Verification (after XML authoring)

Run after any `protocol.xml` changes, before QAction_Helper regeneration.

### Procedure

1. **Load core schema reference files** from `dataminer-connector-protocol-xml` — always load these four:
   - `dataminer-connector-protocol-xml/references/protocol-root.md`
   - `dataminer-connector-protocol-xml/references/protocol-params.md`
   - `dataminer-connector-protocol-xml/references/protocol-tables.md`
   - `dataminer-connector-protocol-xml/references/protocol-execution.md`

2. **Load area-specific references** based on what was changed:
   - SNMP parameters → `protocol-snmp.md`
   - HTTP sessions → `protocol-http.md`
   - Serial/smart-serial → `protocol-serial-smartserial.md`
   - WebSocket → `protocol-websocket.md`
   - Port settings/connections → `protocol-portsettings-connections.md`
   - Display/UI → `protocol-display-ui.md`
   - Alarming/trending → `protocol-monitoring.md`
   - QAction registration → `protocol-qactions.md`
   - Types/enums → `protocol-types-and-enums.md`
   - DVE/DCF/advanced → `protocol-advanced-features.md`

3. **Verify** each new or changed XML element against the loaded references:
   - Parent path exists in the schema references
   - Child element is valid at that parent path
   - Attributes are valid for that element/type
   - Required children and attributes are present
   - Enum values use exact casing and spelling
   - IDs match simple-type patterns
   - Elements are ordered by ascending ID from low to high within their section (in `<Params>`, only read/write pairs are adjacent at the read parameter's ID position — never grouped or interleaved by page, endpoint, or feature in a way that places higher-ID parameters before lower-ID parameters)
   - For HTTP `<Request>` elements, `url` contains only a literal URL path (`Protocol.HTTP.Session.Connection.Request-url`) and `pid` is used (omitting `url`) when a parameter contains the URL (`Protocol.HTTP.Session.Connection.Request-pid`) — never `url="[param:...]"`
   - For `<QAction>` elements (`Protocol.QActions.QAction-row`), `row="true"` is present whenever `triggers` targets a table write column PID, a table read column PID (9.5.1+), an SNMP-polled table PID, or a multithreaded timer group (`options="group"`), and is omitted on standalone/HTTP-response/afterStartup/context-menu triggers and on QAction-filled table array PIDs; no `<QAction row="true">` triggered by a read column of a QAction-filled table edits that same table (deadlock hazard)

4. **If violations are found**: fix them directly using the Error-to-Fix Mapping (Step 4 below), then re-read the affected section to confirm the fix is correct.

### What this gate catches

- Unknown or misplaced elements (e.g., `<Trending>` as `<Param>` child)
- Unknown or misplaced attributes (e.g., `foreignId` on `<Discreets>`)
- Invalid enum values (wrong RawType, SNMP Type, Measurement Type, OID type)
- Missing required elements (e.g., `<Monitored>` in `<Alarm>`)
- Wrong element ordering

## Step 3: C# Style Gate (after QAction C# code)

C# style issues (SA1505/SA1508/SA1028) are **prevented at authoring time** by the `dataminer-connector-qaction` skill rules:
- **SA1505**: Never add blank lines immediately after opening brace `{`
- **SA1508**: Never add blank lines immediately before closing brace `}`
- **SA1028**: Never leave trailing whitespace on any line
- **Empty blocks**: Use `// TODO: Implement.` as placeholder — never leave empty brace bodies

If these issues slip through (visible in build output), fix them directly via file editing:
1. Remove any blank line immediately after `{`
2. Remove any blank line immediately before `}`
3. Remove trailing whitespace from affected lines
4. Insert `// TODO: Implement.` in empty `try`/`catch`/method bodies
5. Ensure all namespaced `.cs` files (including every file in `QAction_1/` and any secondary `.cs` files in `QAction_N/`) place `using` directives **inside** the `namespace` declaration (`SA1200` / `CS1529` when concatenating multi-file QActions)

Scope: Check all C# files across QAction projects (`QAction_*/**/*.cs`). Skip `QAction_Helper` (auto-generated) and `QAction_Tests` (unit test projects).

## Step 4: Build Quality Gate — Hard Compilation Gate (after C# code)

Run after writing or modifying QAction C# code, and again after any final test/validator/formatting edit:

```bash
dotnet build "{solution_root}/{solution_name}.sln" --warnaserror
```

- **Target & Language Rule**: All QAction projects MUST target **.NET Framework 4.8** (`<TargetFramework>net48</TargetFramework>`) and **C# 7.3** (`<LangVersion>7.3</LangVersion>`). Never use C# 8.0/9.0+ syntax (target-typed `new()`, file-scoped namespaces, `record`, `init`, switch expressions, `is not null`, `using var`, `??=`, `<Nullable>enable</Nullable>`) and never bump `<LangVersion>` above `7.3` to silence `CS8370`.
- **Hard Compilation Gate**: **Only fully compiling code (`dotnet build` passing with 0 errors across the solution) may ever be returned to the user or committed/pushed to a PR.**
- If build **succeeds with 0 errors**: gate passes.
- If build **fails with errors**: read the MSBuild output, resolve all compilation errors (`error CS*`) and SA*/SLC*/SXA* warnings (treated as errors by `--warnaserror`) directly in the owning QAction files using `dataminer-connector-qaction` and Step 3 rules, and rebuild.
- Retry up to **3 times**. If the build still fails after 3 attempts, stop in `BLOCKED` state and report the blocker — **never return uncompiled code as a finished deliverable and never run `git commit`, `git push`, or create/update a PR while compilation errors remain.**

## Step 5: XSD Error-to-Fix Mapping

When schema verification or `dotnet build` reports XML structural issues, match each finding against this table to determine the exact fix. Apply fixes directly instead of guessing.

| Error Pattern | Root Cause | Fix |
|---|---|---|
| `has invalid child element 'WebInterface'` | `<WebInterface>` is not a valid `<Protocol>` child | Remove `<WebInterface>`. Add `Webinterface#http://[Polling Ip]/` to `<Display pageOrder="...">` |
| `has invalid child element 'Trending'` | `<Trending>` is not a valid `<Param>` child | Remove `<Trending>true</Trending>`, add `trending="true"` attribute to `<Param>` |
| `has invalid child element 'Subtext'` | `<Subtext>` is not a valid `<Param>` child | Move to `<Information><Subtext>` inside `<Param>` |
| `has invalid child element 'Units'` | `<Units>` is not a valid `<Param>` child | Move to `<Display><Units>` |
| `has invalid child element 'Includes'` | `<Includes>` is not a valid `<Param>` child | Move to `<Information><Includes>` |
| `attribute 'foreignId' is not declared` | `foreignId` does not exist on `<Discreets>` | Remove the attribute. Use `<ColumnOption type="foreignkey" ... options=";foreignkey={pid}" />` instead |
| `not valid.*EnumParamInterpretRawType` | Invalid `<RawType>` value (often an SNMP type name) | Replace with valid RawType (`other`, `numeric text`, `unsigned number`, etc.). Consult `dataminer-connector-protocol-xml/references/protocol-types-and-enums.md` |
| `not valid.*EnumSNMPType` | Invalid `<SNMP><Type>` value (short form or wrong casing) | Use full lowercase form: `gauge32`, `counter32`, `uinteger32`, `octetstring`. Consult `dataminer-connector-protocol-xml/references/protocol-types-and-enums.md` |
| `not valid.*EnumParamMeasurementType` | Invalid `<Measurement><Type>` value | Use valid value: `table` (not `tab`), `number`, `string`, `discreet`, etc. Consult `dataminer-connector-protocol-xml/references/protocol-types-and-enums.md` |
| `not valid.*EnumOIDType` | Invalid `<OID type>` attribute (SNMP type name) | Change to `complete` and put the SNMP type in `<SNMP><Type>` instead |
| `not valid.*EnumColumnOptionType` | Invalid `<ColumnOption type>` attribute | Use valid type: `snmp`, `retrieved`, `custom`, `displaykey`, `foreignkey`, etc. Never `write` |
| `not valid.*TypeAlarmTemplateDefaultValues` | Alarm threshold with comma decimal separator | Replace `,` with `.` in alarm threshold values (e.g., `3,4` → `3.4`) |
| `not valid.*EnumParamInterpretType` | Invalid `<Interprete><Type>` value | Only 3 valid values: `string`, `double`, `high nibble` |

**Workflow when schema issues are found**:
1. Match against this table and fix directly.
2. Re-verify the fixed section against the loaded schema references.
3. For unknown errors not in this table, consult `dataminer-connector-protocol-xml/references/protocol-types-and-enums.md` or the relevant branch reference file.

## Step 6: Official validator checkpoint

For non-trivial XML changes and before final handoff, run the official Skyline validator. Load `dataminer-connector-validation` for the full CLI reference (current `validate protocol-solution` vs. legacy `validate-protocol-solution`, options, JSON parsing, suppression).

Use this to confirm that the connector is not only schema-clean, but also compliant with broader Skyline validator rules.
