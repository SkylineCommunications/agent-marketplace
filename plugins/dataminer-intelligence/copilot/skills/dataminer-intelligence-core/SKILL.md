---
name: dataminer-intelligence-core
description: Create DataMiner Intelligence Agents, Skills, Script tools, AdHoc Data Source tools, and DOM artifacts. Use for an agent over a DataMiner solution and its GQI data sources or Automation scripts. Not for VS Code or Copilot coding agents.
license: LicenseRef-Skyline-Agent-Marketplace
metadata:
  updated: 2026-12-18
  version: 1.1
---

> **Skill reference notice:** This skill refers to additional skills that are not included in this distribution: `dataminer-automation-core`, `dataminer-automation-gqi-ad-hoc-data-source`, `dataminer-dom-modeling`, `dataminer-sdk`. If the task needs one, report the missing prerequisite and obtain it or explicitly narrow the task; do not claim the unsupported route is complete.
> - `dataminer-automation-core`: Optional deeper implementation guidance when an Intelligence Script uses the DataMiner Automation contract.
> - `dataminer-automation-gqi-ad-hoc-data-source`: Optional deeper implementation guidance for AdHoc Data Source artifacts; the Intelligence plugin includes template-level authoring guidance.
> - `dataminer-dom-modeling`: Optional deeper DOM design and provisioning guidance; the Intelligence plugin includes template-level authoring guidance.
> - `dataminer-sdk`: Only needed when an Intelligence workflow also involves a separately documented SDK-style project or official SDK tool.

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.1 | 2026-12-18 | Clarified template identifiers to prevent false skill dependency detection during public packaging. |
| 1.0 | 2026-11-27 | Initial authoring workflow for all Intelligence artifact types. |

> **Paired agent**: `dataminer-intelligence` owns intake, fit, and scope decisions. This skill owns technical discovery, artifact implementation, and validation evidence.

An agent over a DataMiner solution means an Intelligence artifact, not a `.github/agents/` coding profile, unless explicitly requested. Work in an Intelligence project; do not create a new solution or change backing implementations without approval.

## Reference Files

| Topic | Reference File |
|-------|---------------|
| SDK and template prerequisites, build, runtime validation, and packaging | [`references/project-checks.md`](references/project-checks.md) |

Load only relevant reference sections. Optional specialist skills are `dataminer-automation-core`, `dataminer-automation-gqi-ad-hoc-data-source`, and `dataminer-dom-modeling`; they are not required for template-level work. Report any specialist contract you cannot verify.

## Build Workflow

1. Use the supplied brief; ask only about unresolved target, scope, or source selection. Do not repeat an intake interview.
2. Before editing, apply the project selection, package installation prerequisite, and SDK/template gates in `references/project-checks.md` to verify that the brief identifies a specific existing DataMiner Intelligence project in the intended solution. If the target is missing, conflicts with repository evidence, or leaves multiple plausible destinations, report what is unresolved and stop; never default to the current directory or first match. For every artifact, perform the schema documentation lookup in `references/project-checks.md#establish-the-artifact-contract` before filling in frontmatter, even when a template or existing example is available.
3. Follow the requested artifact's authoring section. Verify tool contracts from source and reuse existing artifacts. Before attaching tools or delegated agents to a read-only Agent, inspect their backing implementations for direct and indirect writes; exclude capabilities that can write or whose side effects cannot be verified. Attach only approved capabilities when requested.
4. Run the contract and build checks in `references/project-checks.md`. For read-only Agents, test a representative write request and verify that no state-changing capability is invoked and the response does not imply a change occurred. Report artifacts, excluded tools, checks, and unresolved limitations. A build is not runtime proof.

## Artifact Types

Use official item templates and the [template-first contract checks](references/project-checks.md#establish-the-artifact-contract). Examples below are illustrative, not schema definitions.

| Artifact | Project folder | Template | Authoring focus |
|----------|----------------|----------|-----------------|
| Agent | `Agents` | dataminer-intelligence-agent-file | Mission, decisions, supported tasks, tools, boundaries, permissions, and escalation. |
| Skill | `Skills` | dataminer-intelligence-skill-file | Reusable domain knowledge or procedures, applicability, prerequisites, and expected result. |
| Script | `Scripts` | dataminer-intelligence-script-file | Purpose, invocation, inputs/outputs, runtime contract, permissions, and failure behavior. Inspect the generated contract; do not assume every Intelligence Script is a DataMiner Automation script. |
| AdHoc Data Source | `AdHoc` | dataminer-intelligence-data-source-file | Data contract, columns and types, keys, query behavior, paging/lifecycle, and runtime validation. The separate `dataminer-automation-gqi-ad-hoc-data-source` skill is optional for deeper GQI implementation. |
| DOM | `Dom` | dataminer-intelligence-dom-file | Model identity, fields and relationships, stable IDs, and non-destructive lifecycle. The separate `dataminer-dom-modeling` skill is optional for deeper DOM design and provisioning constraints. |

## Create An Artifact

Pass the [project and template checks](references/project-checks.md) first. From the directory containing the target `.csproj`, replace `my-item` with the artifact name and run only the command for the requested type:

```powershell
dotnet new dataminer-intelligence-agent-file --name my-item --output Agents
dotnet new dataminer-intelligence-skill-file --name my-item --output Skills
dotnet new dataminer-intelligence-script-file --name my-item --output Scripts
dotnet new dataminer-intelligence-data-source-file --name my-item --output AdHoc
dotnet new dataminer-intelligence-dom-file --name my-item --output Dom
```

Inspect the generated files before filling in their metadata. Preserve an agent's template-generated `id` GUID; never substitute an example's ID. For an update, edit the existing artifact without changing its ID or regenerating over it unless a new identity is explicitly requested.

Use the field names in the reference for the artifact's schema version. Examples in this skill use schema 1.x spelling: schema 2.0 uses kebab-case frontmatter such as `script-name`, `input-arguments`, and `data-source` instead of `scriptName`, `inputArguments`, and `dataSource`. This does not rename the fields inside the serialized GQI reference or the backing script's argument names.

## Shared Rules

- Reuse suitable existing artifacts; author only requested artifacts and necessary references. A request to create a tool for an agent to use does not by itself authorize editing an existing Agent or attaching the tool. Leave existing Agents unchanged unless attachment is approved; if an attachment is requested but the consumer is ambiguous, ask which Agent to update. Capability gaps do not authorize new backing scripts, sources, or models.
- Verify technical claims from source and report missing evidence. Make side effects, permissions, confirmations, and escalation explicit.

## Attach Capabilities To An Agent

Add requested, approved references to the target Agent's frontmatter:

- `tools`: Intelligence tool artifact IDs, not backing script or source names.
- `skills`: Intelligence skill identifiers, not Copilot skill names.
- `agents`: Delegated agents' existing non-empty `id` GUIDs, not names. Requires schema 1.1 or later with SDK/runtime support; check the version-specific reference and resolve any necessary schema change with the caller rather than silently upgrading.

```yaml
tools:
- my-script-tool
- my-adhoc-tool
skills:
- incident-reporting
agents:
- 182bf397-78fa-415b-bfe9-47886727f16b
```

The example GUID is illustrative; use the intended target's preserved ID. Merge without removing unrelated entries or adding duplicates. Attach only when requested; ask if the consuming Agent or referenced target is ambiguous. Do not invent references for missing or blocked capabilities.

Before building, use an available YAML parser to compare requested references, target artifact identities, and each relevant list. Each requested reference must resolve to one intended target and appear once. Empty or unparsable lists cannot pass when references are expected. Report missing entries, duplicates, and unresolved targets; mark external targets unverified when unavailable locally. No regex-only checks or SDK assembly inspection; if no parser is available, mark the structured check unverified. A build does not prove attachments are correct.

For delegation, reject self-references and check reachable `agents` links for cycles using available artifacts. Report incomplete graph checks; do not claim runtime availability, reserved-agent eligibility, or service-side validation from local checks alone.

## Script Tool From An Automation Script

Classify each script from its own `DMSScript` XML, entry point, and reachable helpers or called scripts. A shared IAS dependency, unrelated UI call, or filename does not establish interactivity.

| Classification | Evidence and action |
|----------------|---------------------|
| Interactive | The script declares `Always`, or a supported invocation can reach operator UI or require operator input (including `engine.ShowUI(...)` and IAS Toolkit dialog/controller flows). Do not wrap it, even if the UI is conditional or the XML says `Never`. |
| Verified non-interactive | The resolved entry point and relevant call paths run without operator interaction. `Optional`, `Auto`, or a missing setting is not a rejection by itself; verify the code. Proceed with authoring. |
| Unverified | The definition, linked code, or a relevant call path cannot be resolved. Do not wrap it yet. Report what evidence is missing rather than calling it interactive. |

For a batch, record each candidate's classification and source evidence. Continue with approved eligible scripts; report blocked scripts individually. Do not remove or bypass backing UI.

1. Match XML parameter IDs and names to C# reads and downstream use, including linked or inline code. For `inputArguments[].name` (schema 1.x) or `input-arguments[].name` (schema 2.0), preserve the Automation script parameter's declared `ScriptParameter/Description` exactly, including spaces and capitalization; do not substitute C# variable names or friendly aliases unless a verified binding contract supports them. Record input format/type, meaning, requiredness, defaults, accepted values, and validation. Keep dummies, memory, and environment settings separate; report declaration mismatches.
2. Trace outputs, errors, and side effects. Describe purpose, when to use the tool, input values to supply, and authorization or confirmation requirements.
3. Fill the Script template with supported fields and verified identity/bindings. Use a YAML parser to reconcile the complete input name list against the XML declarations, including duplicates and omissions; report any verified supported exclusions and their invocation impact. If this check cannot be performed, report it as unverified. A schema-valid artifact or successful build does not prove that the names bind to the script. `dataminer-automation-core` is optional interpretive guidance, not a substitute for source reads.

## AdHoc Data Source Tool From GQI Code

1. Inventory concrete implementations and registration identities, excluding helpers, abstract classes, and test doubles. A project may contain multiple sources. "All sources" is a selection; otherwise ask if selection is ambiguous. Report blocked sources separately.
2. Inventory every declared consumer argument, including optional, defaulted, and conditional arguments in `GetInputArguments` and helpers. Trace initialization and reads for identity, type, meaning, requiredness, defaults, and accepted values; unused arguments still count.
3. Inspect column definitions and row construction. Describe row grain, keys, filtering, paging/limits, and dynamic or configuration-dependent schemas. For paged results, explain how to obtain a complete result and how to recognize incomplete retrieval; sample rows are not a guaranteed contract.
4. Fill the Data Source template and reconcile arguments in both directions: no omissions, invented bindings, or duplicates. Report verified template limitations or supported exclusions and their invocation impact. Verify columns against source and the [column type guidance](#dom-tool-columns). `dataminer-automation-gqi-ad-hoc-data-source` is optional lifecycle guidance, not permission to create a backing source.

## DOM Tool Columns

Resolve the DOM module, definition, fields, and relationships from the selected source. Conceptual model approval or an existing artifact's name alone does not establish a runtime module, definition ID, or relationship target. If a required binding is missing or only a template placeholder, do not invent it or report the tool as complete; identify the missing evidence and mark the tool blocked or draft. Common schema 1.0 `columns[].type` values for DOM and AdHoc tools include `string`, `int32`, `int64`, `double`, `number`, `boolean`, `datetime`, `timeSpan`, `domInstanceId`, `domDefinitionId`. This is a short illustrative list, not the complete or version-independent contract. Use the [version-specific schema documentation](references/project-checks.md#establish-the-artifact-contract) for all supported values and constraints.

Choose a type appropriate to each source field. A DOM field's implementation type is not itself proof of a valid Intelligence `columns[].type` value. If a suitable type cannot be verified, report the missing contract rather than guessing or silently omitting a requested column.
