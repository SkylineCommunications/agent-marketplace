# QAction XML Schema

Authority scope: authored from `protocol.xsd` 1.1.10.
Coverage: complete for `/Protocol/QActions/QAction` attributes, direct children, mixed content, and XSD-patterned option tokens listed here. Unlisted QAction descendants/options MUST NOT be authored.

## QActions

`/Protocol/QActions` contains `QAction` zero or more times.

QAction IDs and names are unique within `/Protocol/QActions`. This is a separate key space from parameters, commands, responses, pairs, groups, timers, triggers, and actions.

## QAction

`QAction`:

- Mixed content: script text/CDATA is allowed.
- Required attributes: `id` `TypeObjectId`, `name` `TypeNonEmptyString`.
- Optional attributes: `dllImport`, `encoding`, `entryPoint`, `include`, `inputParameters`, `options`, `row`, `triggers`.
- Optional child: `Condition`.

Attribute types:

- `encoding`: values `jscript`, `vbscript`, `csharp`.
- `dllImport`: `TypeDllImport`, semicolon-separated DLL-name pattern.
- `inputParameters`: `TypeSemicolonSeparatedNumbers`.
- `options`: `TypeQActionOptions`; tokens/patterns are `binary`, `debug`, `group`, `precompile`, `queued`, `dllName=<value>`.
- `row`: `EnumTrueFalse` (`true` | `false`). If set to `true`, the QAction is executed when a row of a table has changed ([`Protocol.QActions.QAction-row`](https://docs.dataminer.services/develop/schemadoc/Protocol/Protocol.QActions.QAction-row.html)).
- `triggers`: `TypeSemicolonSeparatedNumbers`.

Do not add child elements under `QAction` other than mixed content and `Condition`.

### `row="true"` Semantics and Trigger Rules

When `row="true"` is specified on `<QAction>`, DataMiner executes the QAction for the affected table row and populates row context ([`protocol.RowKey()`](https://docs.dataminer.services/develop/api/types/Skyline.DataMiner.Scripting.SLProtocol.RowKey.html), [`protocol.NewRow()`](https://docs.dataminer.services/develop/api/types/Skyline.DataMiner.Scripting.SLProtocol.NewRow.html), [`protocol.OldRow()`](https://docs.dataminer.services/develop/api/types/Skyline.DataMiner.Scripting.SLProtocol.OldRow.html), plus [`protocol.RowRTT()`](https://docs.dataminer.services/develop/api/types/Skyline.DataMiner.Scripting.SLProtocol.RowRTT.html) and [`protocol.RowPingTimestamp()`](https://docs.dataminer.services/develop/api/types/Skyline.DataMiner.Scripting.SLProtocol.RowPingTimestamp.html) for multithreaded timer groups; note that [`protocol.RowIndex()`](https://docs.dataminer.services/develop/api/types/Skyline.DataMiner.Scripting.SLProtocol.RowIndex.html) also exists on `SLProtocol` **but should not be used anymore — `protocol.RowKey()` should be used instead**):

- **Valid `triggers` targets with `row="true"`**:
  1. **Table write column parameter ID** (`triggers="<writeColumnPid>" row="true"`): Executes when an operator or automation sets a cell or clicks a button in a table row (HTTP, serial, virtual, or SNMP).
  2. **Table read column parameter ID** (`triggers="<readColumnPid>" row="true"`, DataMiner 9.5.1+ per [QAction execution](https://docs.dataminer.services/develop/devguide/Connector/LogicQActionsExecution.html)): Executes when a read column cell changes in a row.
     - **Deadlock prohibition**: When tables are filled via QActions and a `<QAction row="true">` triggers on a read column parameter, the executed QAction **MUST NOT** attempt to edit that **same table** (`FillArray`, `FillArrayWithColumn`, `SetRow`, `DeleteRow`, etc.). Because the table is locked during the fill, editing the same table from that read-column trigger will not work and causes a **deadlock**.
     - **Multiple read-column triggers**: When multiple values change in a row (for example via `SetRow`), multiple triggers can go off (one per read column trigger defined), each receiving the updated row values via `protocol.NewRow()`.
     - **`protocol.NewRow()` separate-run exceptions**: There are two exceptions where `protocol.NewRow()` does not have the up-to-date data in the initial run and is instead triggered in a separate run of the QAction: (1) default values (for merge results) and (2) deleted rows on a state column.
  3. **SNMP table parameter ID** (`triggers="<snmpTablePid>" row="true"`): Valid only for SNMP-polled tables (fires each time a row is updated during SNMP polling; adjusting `displayColumn` directly in a `row="true"` QAction is overwritten when the complete table is retrieved — use `<NamingFormat>` instead). Do **not** use `row="true"` on a QAction-filled (HTTP/serial/virtual) table's array parameter ID.
  4. **Multithreaded timer group ID** (`options="group" triggers="<groupId>" row="true"`, per [Multithreaded timers](https://docs.dataminer.services/develop/devguide/Connector/AdvancedMultithreadedTimers.html)): The response QAction triggers on the poll group referenced in the timer's `<Content><Group>` and executes per polled row. QActions referenced through the timer's `qactionBefore:<id>` or `qactionAfter:<id>` options are not triggered via `triggers`; the timer executes them per row.
- **Forbidden uses**:
  - **NEVER** set `row="true"` on a `<QAction>` triggered by a standalone parameter (such as an HTTP response body/status parameter, `afterStartup` dummy parameter, standalone write parameter, or a table `<TableName>_ContextMenu` write parameter).
  - **NEVER** omit `row="true"` on a `<QAction>` triggered by a table column parameter when C# code accesses `protocol.RowKey()`, `protocol.NewRow()`, or `protocol.OldRow()`.
  - **NEVER** use `protocol.RowIndex()` — use `protocol.RowKey()` instead.
