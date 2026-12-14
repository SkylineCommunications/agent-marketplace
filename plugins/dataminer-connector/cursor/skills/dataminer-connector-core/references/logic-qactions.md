# QActions Logic

Authority scope: this file explains QAction runtime behavior and C# execution constraints. It is not the XML schema reference. For valid `QAction` XML attributes, enum values, and schema structure, use `dataminer-connector-protocol-xml`.

## QAction Role

QActions are C# logic blocks for behavior that cannot be implemented cleanly with parameters, groups, triggers, actions, or conditions.

Common use cases:

- Parsing JSON or complex payloads.
- Calculating derived values.
- Coordinating table updates.
- Performing API-dependent logic.
- Processing trap/all-binding data.
- Setting historical values.

Do not create QActions for simple if-checks, direct copies, increments, or queueing patterns that XML logic can express.

## Execution Process

- QActions run in `SLScripting`, a separate 32-bit process.
- Calls from a QAction to `SLProtocol` cross process boundaries.
- Minimize `SLProtocol` calls and batch reads/writes where possible.
- Long-running QActions block related protocol logic unless explicitly queued/asynchronous.
- Unhandled exceptions can have severe process impact; entry points should catch and log exceptions.

## Triggering

A QAction executes when any trigger parameter raises a change event. Parameter change-event rules are owned by `logic-parameters.md`.

## Entry Points

- The default entry point is a public `Run` method on a public `QAction` class in the global namespace.
- The default entry point receives `SLProtocol` unless an extended protocol API is intentionally used.
- Static entry points create a fresh method execution per trigger.
- Instance entry points create one class instance per element; the instance persists until SLScripting restart or element stop/restart/removal.
- Multiple entry points can map trigger parameters to specific methods.
- Entry point methods must be public methods of public classes.

`public static class QAction` must stay in the global namespace. Placing the entry point in a namespace prevents DataMiner's scripting engine from finding it.

## API Surface Ownership

Do not use `SLProtocol`, generated helper types, and package extension methods interchangeably.

| Surface | Owner | What it provides |
|---------|-------|------------------|
| `SLProtocol` | `SLManagedScripting.dll`, referenced through `Skyline.DataMiner.Dev.Protocol` | Core parameter, table, trigger, and logging APIs. |
| `Parameter`, `SLProtocolExt`, `{Table}QActionTable`, `{Table}QActionRow` | Generated `QAction_Helper` project | Connector-specific constants, named scalar properties, table properties, and typed row/table wrappers. |
| `GetColumns`, `SetColumns`, `GetColumn`, `SetCell`, `DeleteRows`, dictionary `SetParameters` | `Skyline.DataMiner.Utils.Protocol.Extension` | Optional package extension methods on `SLProtocol`; add the package and namespace explicitly. |

The following table operations are direct `SLProtocol` members in the current pinned Dev Pack and public API:

- [`FillArray`](https://aka.dataminer.services/skyline-data-miner-scripting-sl-protoco-3c9b855b)
- [`FillArrayNoDelete`](https://aka.dataminer.services/skyline-data-miner-scripting-sl-protoco-14a2b9b0)
- [`FillArrayWithColumn`](https://aka.dataminer.services/skyline-data-miner-scripting-sl-protoco-718806b5)
- [`SetRow`](https://aka.dataminer.services/skyline-data-miner-scripting-sl-protocol-set-row)
- [`AddRow`](https://aka.dataminer.services/skyline-data-miner-scripting-sl-protocol-add-row)
- [`DeleteRow`](https://aka.dataminer.services/skyline-data-miner-scripting-sl-protoco-4534d4e6)
- [`GetRow`](https://aka.dataminer.services/skyline-data-miner-scripting-sl-protocol-get-row)
- [`GetKeys`](https://aka.dataminer.services/skyline-data-miner-scripting-sl-protoco-ec1c4fd9)
- [`Exists`](https://aka.dataminer.services/skyline-data-miner-scripting-sl-protocol-exists)
- [`CheckTrigger`](https://aka.dataminer.services/skyline-data-miner-scripting-sl-protoco-2517552a)

Call those methods directly on `SLProtocol`. The generated `SLProtocolExt` interface inherits them. When using generated helper properties or tables, change the QAction entry point parameter directly to `SLProtocolExt protocol` (no casting inside the method). In legacy DataMiner versions before 10.1.1, several table methods were exposed as `NotifyProtocol` extension methods; verify the selected target and Dev Pack instead of applying current assumptions to an older target.

[`GetColumns`](https://aka.dataminer.services/skyline-data-miner-utils-protocol-exten-9611364a) and [`SetColumns`](https://aka.dataminer.services/skyline-data-miner-utils-protocol-exten-76840d10) are package extension methods. They are invoked on an `SLProtocol` instance only after referencing `Skyline.DataMiner.Utils.Protocol.Extension` and importing its namespace.

Generated helper types are optional conveniences:

- [`Parameter`](https://aka.dataminer.services/skyline-data-miner-scripting-parameter) centralizes generated parameter, table, column PID, and column index constants.
- [`SLProtocolExt`](https://aka.dataminer.services/skyline-data-miner-scripting-sl-protocol-ext) adds connector-specific scalar and table properties.
- [`QActionTable`](https://aka.dataminer.services/skyline-data-miner-scripting-q-action-table) binds table operations to one table ID.
- [`QActionTableRow`](https://aka.dataminer.services/skyline-data-miner-scripting-q-action-table-row) supplies typed generated row subclasses and object-array conversion.

When the existing solution consumes those generated members and `protocol.xml` changes their names, IDs, types, or table layout, refresh the helper with the approved generator and build. When the solution is intentionally helper-free, keep IDs in descriptive local constants and use `SLProtocol` directly. Do not add helper generation as a completion gate merely because XML changed.

## Input Parameters And Reads

`inputParameters` values are captured at QAction start time.

- Use `inputParameters` when the QAction needs a consistent snapshot at start.
- Use table input parameters only when the QAction needs the whole table.
- `SLProtocol.GetParameter` and related APIs read current values at call time.
- Batch reads with multi-parameter APIs when possible.

## Writes And Blocking

`SetParameter` can synchronously trigger logic before the QAction continues.

- If the set triggers direct actions/triggers/QActions, the call blocks until they complete.
- If the set only queues a group, the call returns after queue insertion.
- `CheckTrigger` follows the same blocking rule.

Design with this distinction in mind. Do not assume a queued group has already executed after `SetParameter` or `CheckTrigger` returns.

## Row Context (`row="true"`)

Setting `row="true"` on `<QAction>` ([`Protocol.QActions.QAction-row`](https://docs.dataminer.services/develop/schemadoc/Protocol/Protocol.QActions.QAction-row.html)) executes the QAction when a row of a table has changed and exposes row context to the script:

- [`protocol.RowKey()`](https://docs.dataminer.services/develop/api/types/Skyline.DataMiner.Scripting.SLProtocol.RowKey.html): Retrieves the primary key of the row that triggered the QAction (**always use `RowKey()` instead of `RowIndex()`**).
- [`protocol.NewRow()`](https://docs.dataminer.services/develop/api/types/Skyline.DataMiner.Scripting.SLProtocol.NewRow.html) and [`protocol.OldRow()`](https://docs.dataminer.services/develop/api/types/Skyline.DataMiner.Scripting.SLProtocol.OldRow.html): Retrieve an `object[]` of 7-element cell-detail arrays (`[value, timestamp, user, displayString, displayState, ms, TBD]`) for changed cells (`null` for unchanged cells) and previous cell-detail arrays before the row update — **not** a method to create/insert a row (use `AddRow` / `SetRow` / `FillArray`) and **not** the flat row value array returned by `protocol.GetRow(tablePid, rowKey)`.
- [`protocol.RowRTT()`](https://docs.dataminer.services/develop/api/types/Skyline.DataMiner.Scripting.SLProtocol.RowRTT.html) and [`protocol.RowPingTimestamp()`](https://docs.dataminer.services/develop/api/types/Skyline.DataMiner.Scripting.SLProtocol.RowPingTimestamp.html): Available when `row="true"` is combined with `options="group"` on a multithreaded timer group response QAction.
- [`protocol.RowIndex()`](https://docs.dataminer.services/develop/api/types/Skyline.DataMiner.Scripting.SLProtocol.RowIndex.html): Retrieves the 1-based row position of the triggering row. **Do not use anymore — use `protocol.RowKey()` instead** (official `SLProtocol.RowIndex` API remarks state: *"Note that this method should not be used. Using RowKey instead is highly recommended."*).

### Valid Trigger Targets with `row="true"`

1. **Table write column parameter ID** (`triggers="<writeColumnPid>" row="true"`):
   - Standard pattern when an operator or automation modifies an editable cell or clicks a button in a table row (HTTP, serial, virtual, or SNMP).
   - Without `row="true"`, `protocol.RowKey()` is empty when the write column triggers the QAction.
2. **Table read column parameter ID** (`triggers="<readColumnPid>" row="true"`, DataMiner 9.5.1+ per [QAction execution](https://docs.dataminer.services/develop/devguide/Connector/LogicQActionsExecution.html)):
   - Executes when a read column cell value changes in a row.
   - **CRITICAL Deadlock Hazard**: When tables are filled via QActions and a `<QAction row="true">` triggers on a read column parameter, the executed QAction **must never** attempt to edit that **same table** (`FillArray`, `FillArrayWithColumn`, `SetRow`, `DeleteRow`, etc.). Because the table is locked during the fill, attempting to edit the same table causes a **deadlock**. Compute derived column values inside the QAction that fills the table before calling `FillArray`, or trigger on a write column parameter instead.
   - **Multiple read-column triggers**: When multiple values change in a row (for example via `SetRow`), multiple triggers can go off (one per read column trigger defined), each receiving the updated values via `protocol.NewRow()`.
   - **`protocol.NewRow()` separate-run exceptions**: There are two exceptions where `protocol.NewRow()` will not have the up-to-date data in the initial run and will instead be triggered in a separate run of the QAction:
     1. Default values (for merge results).
     2. Deleted rows on a state column.
3. **SNMP table parameter ID** (`triggers="<snmpTablePid>" row="true"`):
   - Valid only for SNMP-polled tables (fires each time a row is updated during SNMP table polling).
   - Adjusting `displayColumn` directly in a `row="true"` QAction triggered by an SNMP table is overwritten when the complete table is retrieved — use `<NamingFormat>` instead.
   - Do **not** use `row="true"` with a table array PID on a QAction-filled (HTTP/serial/virtual) table.
4. **Multithreaded timer group ID** (`options="group" triggers="<groupId>" row="true"`, per [Multithreaded timers](https://docs.dataminer.services/develop/devguide/Connector/AdvancedMultithreadedTimers.html)):
   - The response QAction triggers on the poll group referenced in the multithreaded timer's `<Content><Group>` and executes per polled row.
   - QActions referenced through the timer's `qactionBefore:<id>` or `qactionAfter:<id>` options are not triggered via `triggers`; the timer executes them per row.

### When NOT to Use `row="true"`

- Never set `row="true"` on a `<QAction>` triggered by a standalone parameter (such as an HTTP response body/status parameter, `afterStartup` dummy parameter, standalone write parameter, or a table `<TableName>_ContextMenu` write parameter, which is a standalone `<Type>write</Type>` parameter outside `<ArrayOptions>`).
- Never set `row="true"` on a QAction-filled table's array parameter ID (`<Type>array</Type>`).

## Compilation And DLLs

- C# QActions compile to DLLs.
- The official connector template currently includes a generated helper project and QAction project reference by default.
- That helper reference is required only when source code consumes generated `Parameter`, `SLProtocolExt`, table, or row types. A helper-free QAction project can compile against `Skyline.DataMiner.Dev.Protocol` alone.
- Without precompile behavior, compilation happens on first trigger.
- Shared/no-trigger QActions should be precompiled (`<QAction id="1" name="Precompiled Code" encoding="csharp" options="precompile" />`).
- Referenced generic QActions must be precompiled and defined earlier when another precompiled QAction depends on them.
- Use protocol name/version placeholders in DLL imports (`dllImport="[ProtocolName].[ProtocolVersion].QAction.1.dll"`) to avoid version churn, and add `<ProjectReference Include="..\QAction_1\QAction_1.csproj" />` in the consuming `QAction_N.csproj` so `dotnet build` resolves shared namespaces and types.
- **Multi-file QAction project structure**: SDK-style `QAction_*.csproj` projects (`Microsoft.NET.Sdk`) and the DataMiner CICD assembler/validator (`ProtocolSolution` / `ProtocolBuilder`) automatically compile and combine all `**/*.cs` files inside `QAction_<id>/` and its subfolders. Code in `QAction_1` (or any complex `QAction_N`) does **not** have to live in one giant `QAction_1.cs` file — organize shared models, parsers, helpers, and managers into logical folders, sub-namespaces, and separate `.cs` files (one primary public type per file, with `using` directives placed **inside** the `namespace` block so multi-file concatenation never triggers `CS1529` or StyleCop `SA1200`). Never declare a global `public class QAction` entry point in `QAction_1` (`CS0436`).
- Edited QAction DLLs require an element restart to load new versions.
- Edited third-party DLLs require a DataMiner restart.
- QActions compile strictly with **C# 7.3** (`<LangVersion>7.3</LangVersion>`) and target **.NET Framework 4.8** (`<TargetFramework>net48</TargetFramework>`). Never use C# 8.0/9.0+ syntax (such as target-typed `new()`, file-scoped namespaces, `record`, `init`, switch expressions, `is not null`, `using var`, or `<Nullable>enable</Nullable>`) or bump `<LangVersion>` above `7.3`.
- Only fully compiling QAction solutions (`dotnet build` with 0 errors) may ever be returned to the user or committed/pushed to a PR.

Reusable code should live in the shared precompiled `QAction_1` project (structured into clean folders, namespaces, and class files) rather than being duplicated in individual QActions or crammed into a single monolithic `QAction_1.cs`.

## Queued And Concurrent QActions

Queued QActions execute asynchronously.

- They can allow other QActions or protocol logic to run before they finish.
- Use only when necessary.
- Synchronize shared state.
- Avoid static fields for element-specific state because the same protocol version can run for multiple elements.
- Persist state across element restarts in saved parameters, not member fields.

## Tables From QActions

- Batch table updates where possible.
- Avoid clearing entire tables when selective row removal or fill-array behavior is sufficient.
- **Never edit the same QAction-filled table from a read-column `row="true"` QAction**: If a QAction fills a table (`FillArray`, `SetRow`, etc.) and another `<QAction row="true">` triggers on a read column of that table, the triggered QAction must not call `FillArray`, `FillArrayWithColumn`, `SetRow`, or `DeleteRow` on that same table because the table lock is already held and will deadlock.
- For DCF-generating tables, avoid frequent updates and direct table-change QActions because interface creation is asynchronous and can cause deadlocks or stale reads.
- Fill display-key and identity columns before alarm-capable or trended values.

## History Sets From QActions

- History sets can only be performed from QActions.
- History-set ordering and timeout side effects are owned by `logic-parameters.md`.

## WebSocket Data In QActions

- WebSocket outgoing frames default to binary unless the command specifies text frame behavior.
- In Unicode protocols, WebSocket UTF-8 response bytes stored in string parameters may need binary QAction input and manual decoding.
- Do not assume plain string input preserves raw WebSocket UTF-8 bytes.

## Logging And Exceptions

- Log enough context to identify the QAction and operation.
- Use full exception text, including stack trace, when logging exceptions.
- Avoid logging only exception messages.
- Keep entry point wrappers concise and fail-safe.

## Automation And External Work

- Starting automation scripts from QActions is possible but should be deliberate.
- File and external process work can block or destabilize protocol execution; use it only when required and handle errors explicitly.
- Third-party DLLs cannot be unloaded once loaded; updating them requires DataMiner restart.

## Performance Rules

- Minimize IPC calls.
- Batch parameter reads and writes.
- Keep QActions focused.
- Avoid long-running work on critical paths.
- Prefer official utility packages over custom implementations for rates, SNMP helpers, safe conversion, table context menus, and testing support.
