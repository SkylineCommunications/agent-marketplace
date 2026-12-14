# Canonical QAction Examples

Authoritative C# patterns for DataMiner connector QActions.
**Always follow these exact patterns.** Do NOT invent SLProtocol methods not shown here or in the `dataminer-connector-qaction` skill.

SLProtocol API: https://aka.dataminer.services/logic-q-actions

---

## Pattern 1: Parse JSON Response → Fill Table

The most common QAction pattern. Triggered by an HTTP response body parameter; parses JSON and fills a table.
For connectors with multiple QActions or non-trivial models/parsers, place the DTO models and parser classes in separate files under `QAction_1/` (`options="precompile"`, see Pattern 5 below) and keep `QAction_101/QAction_101.cs` as a thin entry point.

### `protocol.xml` Registration

```xml
<QAction id="101" name="ParseDevicesResponse" encoding="csharp" triggers="101">
```

- `triggers="101"` — fires when parameter 101 (the response body) changes. (`id="1"` is reserved for `Precompiled Code` in the standard connector template.)
- QAction entry-point class lives in `QAction_101/QAction_101.cs`.

### `QAction_101.cs`

Add the `Skyline.DataMiner.Utils.SecureCoding` runtime package and retain the `Skyline.DataMiner.Utils.SecureCoding.Analyzers` package. The runtime helper is required for deserialization; the analyzer alone does not provide it.

```csharp
using System;
using System.Collections.Generic;
using System.Globalization;

using Skyline.DataMiner.Scripting;
using Skyline.DataMiner.Utils.SecureCoding.SecureSerialization.Json.Newtonsoft;
using Skyline.Protocol.Devices;

/// <summary>
/// DataMiner QAction Class: Parse Devices Response.
/// </summary>
public class QAction
{
    /// <summary>
    /// The QAction entry point.
    /// </summary>
    /// <param name="protocol">Link with SLProtocol process.</param>
    public static void Run(SLProtocol protocol)
    {
        try
        {
            string rawResponse = Convert.ToString(protocol.GetParameter(Parameter.responsedevices_101));

            if (string.IsNullOrEmpty(rawResponse))
            {
                protocol.Log($"QA{protocol.QActionID}|Run|Empty response — skipping.", LogType.Information, LogLevel.NoLogging);
                return;
            }

            ParseAndFillTable(protocol, rawResponse);
        }
        catch (Exception ex)
        {
            protocol.Log($"QA{protocol.QActionID}|Run|Exception thrown:{Environment.NewLine}{ex}", LogType.Error, LogLevel.NoLogging);
        }
    }

    private static void ParseAndFillTable(SLProtocol protocol, string rawResponse)
    {
        var devicesResponse = SecureNewtonsoftDeserialization.DeserializeObject<DevicesResponse>(rawResponse);
        if (devicesResponse?.Devices == null)
        {
            protocol.Log($"QA{protocol.QActionID}|ParseAndFillTable|Null or empty devices list.", LogType.Error, LogLevel.NoLogging);
            return;
        }

        var tableRows = new List<object[]>();

        foreach (var device in devicesResponse.Devices)
        {
            tableRows.Add(new object[]
            {
                device.Id,                               // idx 0 — devicesIndex
                device.Name ?? String.Empty,             // idx 1 — devicesName
                ConvertStatus(device.Status),            // idx 2 — devicesStatus
            });
        }

        protocol.FillArray(Parameter.Devices.tablePid, tableRows, NotifyProtocol.SaveOption.Full);
    }

    private static double ConvertStatus(string status)
    {
        switch (status?.ToUpperInvariant())
        {
            case "ONLINE": return 1;
            case "DEGRADED": return 2;
            case "OFFLINE": return 3;
            default: return -1;
        }
    }
}

namespace Skyline.Protocol.Devices
{
    using System.Collections.Generic;
    using Newtonsoft.Json;

    /// <summary>
    /// Represents the JSON response from /api/v1/devices.
    /// </summary>
    internal class DevicesResponse
    {
        [JsonProperty("devices")]
        public List<DeviceItem> Devices { get; set; }
    }

    /// <summary>
    /// Represents a single device entry in the response.
    /// </summary>
    internal class DeviceItem
    {
        [JsonProperty("id")]
        public string Id { get; set; }

        [JsonProperty("name")]
        public string Name { get; set; }

        [JsonProperty("status")]
        public string Status { get; set; }
    }
}
```

### Key Rules Applied

| Rule | What Was Done |
|------|---------------|
| Always try/catch the `Run` method | Outer try/catch wraps the entire entry point |
| Avoid scattered parameter IDs | Uses `Parameter.responsedevices_101` because this example consumes a generated helper; helper-free code uses descriptive local constants |
| Use `e.ToString()` not `e.Message` | Full exception with stack trace in log |
| Use `String.Empty` not `""` | Applied to null-safe field assignment |
| Log format `QA{id}|MethodName|message` | Prefix on all log messages |
| Use `CultureInfo.InvariantCulture` for parsing | Would apply if `double.Parse()` were used |
| Null check before iterating | `devicesResponse?.Devices == null` check |

---

## Pattern 2: Get/Set Multiple Scalar Parameters (Bulk)

Use `GetParameters` / `SetParameters` for batch operations — NEVER call `GetParameter`/`SetParameter` in a loop.

```csharp
using System;
using System.Globalization;

using Skyline.DataMiner.Scripting;

/// <summary>
/// DataMiner QAction Class: Process Status Response.
/// </summary>
public class QAction
{
    /// <summary>
    /// The QAction entry point.
    /// </summary>
    /// <param name="protocol">Link with SLProtocol process.</param>
    public static void Run(SLProtocol protocol)
    {
        try
        {
            // ✅ Bulk read — one IPC call instead of N
            object[] values = (object[])protocol.GetParameters(new uint[]
            {
                Parameter.systemname_102,
                Parameter.systemuptime_101,
            });

            string systemName = Convert.ToString(values[0]);
            double uptime = Convert.ToDouble(values[1], CultureInfo.InvariantCulture);

            // ... process values ...

            string processedName = systemName.Trim();
            double uptimeSeconds = uptime / 100.0;

            // ✅ Bulk write — one IPC call instead of N
            protocol.SetParameters(
                new int[] { Parameter.systemname_102, Parameter.systemuptime_101 },
                new object[] { processedName, uptimeSeconds });
        }
        catch (Exception ex)
        {
            protocol.Log($"QA{protocol.QActionID}|Run|Exception thrown:{Environment.NewLine}{ex}", LogType.Error, LogLevel.NoLogging);
        }
    }
}
```

---

## Pattern 3: Update a Single Table Column (FillArrayWithColumn)

When only one column of data changes, use `FillArrayWithColumn` to update just that column without touching others.

```csharp
using System;
using Skyline.DataMiner.Scripting;

/// <summary>
/// DataMiner QAction Class: Update Device Status Column.
/// </summary>
public class QAction
{
    /// <summary>
    /// The QAction entry point.
    /// </summary>
    /// <param name="protocol">Link with SLProtocol process.</param>
    public static void Run(SLProtocol protocol)
    {
        try
        {
            // Build lists of primary keys and new column values
            var keys = new object[] { "device-001", "device-002", "device-003" };
            var statuses = new object[] { 1.0, 2.0, 1.0 };

            // ✅ Updates only the DevicesStatus column — does not touch DevicesName or other columns
            protocol.FillArrayWithColumn(
                Parameter.Devices.tablePid,
                Parameter.Devices.Pid.devicesstatus_1003,
                keys,
                statuses);
        }
        catch (Exception ex)
        {
            protocol.Log($"QA{protocol.QActionID}|Run|Exception thrown:{Environment.NewLine}{ex}", LogType.Error, LogLevel.NoLogging);
        }
    }
}
```

---

## Pattern 4: Add or Update a Single Row (SetRow / AddRow)

Use `SetRow` to update an existing row. Use `AddRow` to add a row only when its primary key is absent; it does nothing when that key already exists. Prefer `FillArray` for full table refreshes and `FillArrayNoDelete` for bulk upserts.

```csharp
using System;

using Skyline.DataMiner.Scripting;

/// <summary>
/// DataMiner QAction Class: Upsert Device Row.
/// </summary>
public class QAction
{
    /// <summary>
    /// The QAction entry point.
    /// </summary>
    /// <param name="protocol">Link with SLProtocol process.</param>
    public static void Run(SLProtocol protocol)
    {
        try
        {
            const string rowKey = "device-001";
            var row = new object[] { rowKey, "Main Switch", 1.0 };
            if (protocol.Exists(Parameter.Devices.tablePid, rowKey))
            {
                protocol.SetRow(Parameter.Devices.tablePid, rowKey, row);
            }
            else
            {
                protocol.AddRow(Parameter.Devices.tablePid, row);
            }
        }
        catch (Exception ex)
        {
            protocol.Log($"QA{protocol.QActionID}|Run|Exception thrown:{Environment.NewLine}{ex}", LogType.Error, LogLevel.NoLogging);
        }
    }
}
```

---

## Pattern 5: Shared Precompile Project Structure (QAction 1, Multi-File)

Place reusable logic, domain models/DTOs, parsers, and helper classes in **QAction 1** with `options="precompile"`.
**Do NOT put all shared code into a single giant `QAction_1.cs` file.** Because `QAction_1/QAction_1.csproj` is an SDK-style project (`Microsoft.NET.Sdk`), MSBuild and the DataMiner CICD assembler/validator (`ProtocolSolution` / `ProtocolBuilder`) automatically compile and combine all `**/*.cs` files in `QAction_1/`. Organize `QAction_1/` into folders, namespaces, and dedicated `.cs` files (one primary public type per file).

### Recommended `QAction_1/` Folder Layout

```text
QAction_1/
├── QAction_1.csproj
├── Models/
│   └── DeviceItem.cs
├── Parsers/
│   └── DeviceItemParser.cs
└── Helpers/
    └── ValueParseHelper.cs
```

> **Important rules for `QAction_1` (`options="precompile"`):**
> - **Never** declare a global `public class QAction` or `Run` method in `QAction_1` (`precompile` has no triggers, and a global `QAction` class causes `CS0436` type conflicts when referenced by `QAction_N`).
> - Replace or delete the scaffolded `MyClass` placeholder stub in `QAction_1/QAction_1.cs` when adding structured files so no dead stub remains.
> - Place all `using` directives **inside** the `namespace` block in every file under `QAction_1/` (`System.*` first) so multi-file concatenation (`CombineProjectFiles`) never triggers `CS1529` and StyleCop `SA1200` passes.

### `protocol.xml` Registration (`QAction 1` and Consuming `QAction 101`)

```xml
<QAction id="1" name="Precompiled Code" encoding="csharp" options="precompile" />
<QAction id="101" name="ParseDevicesResponse" encoding="csharp" triggers="101" dllImport="[ProtocolName].[ProtocolVersion].QAction.1.dll" />
```

### Consuming Project Reference (`QAction_101/QAction_101.csproj`)

Add a project reference to `QAction_1.csproj` so `dotnet build` resolves the shared namespaces and types (and keep NuGet `PackageReference` versions identical across QAction projects):

```xml
<ItemGroup>
  <ProjectReference Include="..\QAction_1\QAction_1.csproj" />
  <ProjectReference Include="..\QAction_Helper\QAction_Helper.csproj" />
</ItemGroup>
```

### `QAction_1/Models/DeviceItem.cs`

```csharp
namespace Skyline.Protocol.Models
{
    using Newtonsoft.Json;

    /// <summary>
    /// Represents a single device entry in the API response.
    /// </summary>
    public class DeviceItem
    {
        [JsonProperty("id")]
        public string Id { get; set; }

        [JsonProperty("name")]
        public string Name { get; set; }

        [JsonProperty("value")]
        public string Value { get; set; }
    }
}
```

### `QAction_1/Helpers/ValueParseHelper.cs`

```csharp
namespace Skyline.Protocol.Helpers
{
    using System.Globalization;

    /// <summary>
    /// Shared utility methods for all QActions.
    /// </summary>
    public static class ValueParseHelper
    {
        /// <summary>
        /// Safely parses a double from a string using invariant culture.
        /// Returns -1 on parse failure.
        /// </summary>
        /// <param name="value">The string to parse.</param>
        /// <returns>The parsed double, or -1 if parsing failed.</returns>
        public static double ParseDoubleOrDefault(string value)
        {
            if (double.TryParse(value, NumberStyles.Any, CultureInfo.InvariantCulture, out double result))
            {
                return result;
            }

            return -1;
        }
    }
}
```

---

## Pattern 6: Handle Table Write Column Action (`row="true"`)

When an operator or automation writes to a table column (e.g., clicking a row button, toggling a state, or editing a cell in an HTTP, serial, virtual, or SNMP table), register the `<QAction>` with `triggers="<writeColumnPid>"` and **`row="true"`** ([`Protocol.QActions.QAction-row`](https://docs.dataminer.services/develop/schemadoc/Protocol/Protocol.QActions.QAction-row.html)). Without `row="true"`, `protocol.RowKey()` is empty at runtime.

### `protocol.xml` Registration

```xml
<QAction id="1053" name="Handle Device Status Write" encoding="csharp" triggers="1053" row="true" dllImport="[ProtocolName].[ProtocolVersion].QAction.1.dll" />
```

### `QAction_1053/QAction_1053.cs`

```csharp
using System;
using System.Globalization;

using Skyline.DataMiner.Scripting;

/// <summary>
/// DataMiner QAction Class: Handle Device Status Write.
/// </summary>
public static class QAction
{
    /// <summary>
    /// The QAction entry point.
    /// </summary>
    /// <param name="protocol">Link with SLProtocol process.</param>
    public static void Run(SLProtocolExt protocol)
    {
        try
        {
            string rowKey = protocol.RowKey();
            if (string.IsNullOrEmpty(rowKey))
            {
                protocol.Log($"QA{protocol.QActionID}|Run|RowKey is empty — ensure row=\"true\" is set on the QAction.", LogType.Error, LogLevel.NoLogging);
                return;
            }

            // The trigger is the write column, so read the written value through the trigger PID.
            double requestedStatus = Convert.ToDouble(
                protocol.GetParameter(protocol.GetTriggerParameter()),
                CultureInfo.InvariantCulture);

            // Update the corresponding read column cell for rowKey (or stage a request parameter + CheckTrigger):
            protocol.FillArrayWithColumn(
                Parameter.Devices.tablePid,
                Parameter.Devices.Pid.devicesstatus,
                new object[] { rowKey },
                new object[] { requestedStatus });
        }
        catch (Exception ex)
        {
            protocol.Log($"QA{protocol.QActionID}|{protocol.GetTriggerParameter()}|Run|Exception thrown:{Environment.NewLine}{ex}", LogType.Error, LogLevel.NoLogging);
        }
    }
}
```

> **CRITICAL Deadlock Rule (`Protocol.QActions.QAction-row`)**:
> A table **read column** parameter can also be used as a trigger on a `<QAction>` with `row="true"` (DataMiner 9.5.1+). However, if you fill tables via QActions and trigger a `row="true"` QAction on a **read column**, the triggered QAction **MUST NEVER** attempt to edit that **same table** (`FillArray`, `FillArrayWithColumn`, `SetRow`, `DeleteRow`, etc.). Because the table is locked during the fill, attempting to edit the same table causes a **deadlock**.

---

## Anti-Patterns: Never Do These

| ❌ Wrong | ✅ Correct | Reason |
|----------|-----------|--------|
| `protocol.RowKey()` / `protocol.NewRow()` / `protocol.OldRow()` in a QAction without `row="true"` in `protocol.xml` | `<QAction ... triggers="1053" row="true" />` | Without `row="true"`, `protocol.RowKey()` is empty at runtime |
| `protocol.RowIndex()` in a `row="true"` QAction | `protocol.RowKey()` | `SLProtocol.RowIndex` remarks state it should not be used; use `protocol.RowKey()` instead |
| `<QAction triggers="<readColPid>" row="true">` editing the same QAction-filled table | Compute derived columns before `FillArray` in the filling QAction, or trigger on the write column | Table is locked during QAction table fill; editing the same table from a read-column `row="true"` trigger causes a **deadlock** |
| `<QAction triggers="101" row="true">` on an HTTP response, `afterStartup`, or `_ContextMenu` param | `<QAction triggers="101">` (omit `row="true"`) | Standalone parameters (including `<TableName>_ContextMenu` write params) are not table rows |
| `protocol.GetParameter(1003)` (hardcoded ID) | `protocol.GetParameter(Parameter.devicesstatus_1003)` (or `Parameter.devicesstatus`) | Magic numbers trigger validator warning 3.6.2 |
| `protocol.GetParameter()` in a loop | `protocol.GetParameters(ids[])` once | Each call is IPC; loops cause RTEs |
| `protocol.SetParameter()` in a loop | `protocol.SetParameters(ids[], values[])` once | Same IPC cost problem |
| `catch (Exception ex) { ... ex.Message ... }` | `... ex.ToString() ...` | `ex.Message` loses stack trace |
| `public class QAction` inside a namespace | `public class QAction` at global scope | Namespaced class silently never fires |
| `double.Parse(str)` | `double.Parse(str, CultureInfo.InvariantCulture)` | Culture-dependent separators cause bugs |
| Empty `try` block (blank lines) | `// TODO: Implement.` placeholder | SA1505/SA1508 build warnings |
| Catching silently (no log) | Always log in `catch` | Silent failures are invisible |
