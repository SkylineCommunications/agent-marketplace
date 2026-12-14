---
name: dataminer-apps-automation
description: Use when implementing or debugging a call to the DataMiner ExecuteAutomationScriptWithOutput JSON API from an app on any DataMiner version. Contains the exact JSON request structure, scriptOptions fields, and how parameters are encoded.
license: LicenseRef-Skyline-Agent-Marketplace
metadata:
  updated: 2026-12-08
  version: 1.3
---

# Execute Automation Script With Output Skill

Execute an automation script and receive its output via the DataMiner JSON API.

Use this skill to run a non-interactive Automation script from the app. If the script is interactive (it shows dialogs), use the `dataminer-apps-ias` skill instead: the app builds the dialog UI itself and never relies on DataMiner's built-in IAS UI. Before execution, record the target environment, caller identity/permissions, script version, parameter contract, timeout, and lock behavior.

## Endpoint

```
POST /API/v1/Json.asmx/ExecuteAutomationScriptWithOutput
Content-Type: application/json
```

## Request Body

`connection` depends on the app's DataMiner version:

- **Legacy `/public` apps:** pass the session GUID, as described in `dataminer-apps-api-legacy`.
- **Integrated apps:** use host-managed data access as documented in `dataminer-apps-api`.

```json
{
  "connection": "<session token>",
  "script": {
    "__type": "Skyline.DataMiner.Web.Common.v1.DMAAutomationScript",
    "Name": "<script name>",
    "Folder": "<folder name>",
    "Description": "",
    "Settings": {
      "__type": "Skyline.DataMiner.Web.Common.v1.DMAAutomationScriptSettings",
      "RequireInteractive": false,
      "HasFindInteractiveClient": false
    },
    "Parameters": [
      {
        "__type": "Skyline.DataMiner.Web.Common.v1.DMAAutomationScriptParameter",
        "ParameterId": 1,
        "Values": null,
        "MemoryFile": "",
        "Name": "<param name>",
        "Value": "<encoded value>"
      }
    ],
    "Dummies": [],
    "MemoryFiles": []
  },
  "scriptOptions": {
    "__type": "Skyline.DataMiner.Web.Common.v1.DMAAutomationScriptOptions",
    "WaitForScript": true,
    "CheckSets": true,
    "LockElements": false,
    "ForceLockElements": false,
    "WaitWhenLocked": true,
    "IsInUse": false,
    "AskForConfirmation": false,
    "GenerateStartedInfoEvent": true,
    "customSuccessMessage": null,
    "hideSuccessPopup": true,
    "skipPresetsIfComplete": true,
    "hidePresets": true,
    "popupIsMinimizable": false,
    "popupType": 1,
    "ClientTimeZone": { "Type": 0, "Info": null }
  }
}
```

## Parameter Value Encoding

Script parameters in C# typically deserialize their `Value` string using `JsonSerializer.Deserialize<string[]>`. The encoding convention is:

| Intent | `Value` to send |
|---|---|
| Provide a value | `'["<value>"]'` — JSON-encoded string array |
| Skip / no change | `"null"` — literal string null |
| Clear / empty | `"[]"` — empty JSON array |
| Raw string (no deserialization) | Plain string e.g. `"update"` |

**Important:** `""` (empty string) ≠ `"null"`. Use `"null"` to skip, `"[]"` to clear.

All defined parameters should be included in every call — use `"null"` for any you don't want to change.

## Response

```json
{
  "d": {
    "ErrorCode": 0,
    "Output": [
      { "Name": "string", "Value": "string" }
    ]
  }
}
```

A non-zero `ErrorCode` or an exception message in the response indicates the script failed.

## Execution completion gate

- Treat `ErrorCode: 0` as an API-call result, not proof that the script's semantic output is correct.
- Validate the returned output contract (names, keys, cardinality, and non-sensitive values) against the script's documented behavior.
- Do not place credentials, tokens, raw sensitive payloads, or exception details in the request, output, logs, or UI.
- Record the target, script identity/version, request correlation, result, and cleanup/rollback action. Use QAOps for repeatable live-system regression rather than ad hoc API calls.

## Frontend Wrapper

In the app, wrap `ExecuteAutomationScriptWithOutput` in a helper function that handles encoding automatically. Provide only the params you want to set; the wrapper maps omitted ones to `"null"` and empty strings to `"[]"`.
