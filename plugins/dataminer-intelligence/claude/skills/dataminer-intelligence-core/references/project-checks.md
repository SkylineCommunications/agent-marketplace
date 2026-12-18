# DataMiner Intelligence Project Checks

## Identify The Target Project

An Intelligence `.csproj` uses `Skyline.DataMiner.Sdk.Intelligence` and `<DataMinerType>Intelligence</DataMinerType>`. Verify conditional configuration if needed; a folder name or `global.json` pin alone is not enough.

- **Explicit target:** Verify and use it; report mismatches rather than switching silently.
- **One match:** Use it without extra confirmation.
- **Multiple matches:** Recommend by consuming Agent, existing tools, and package wiring; ask for confirmation before editing.
- **No matches:** Ask for a target or approval to scaffold an Intelligence project in the existing solution. Do not write to an Automation project.

## Project And SDK Preflight

Once the target is resolved, identify the `global.json` that applies when building it. Use the [official project template guide](https://github.com/SkylineCommunications/Skyline.DataMiner.VisualStudioTemplates/blob/main/working/templates/intelligence-project/GettingStarted.md) for project setup.

- Both DataMiner SDKs must resolve to `2.7.1` or higher through `msbuild-sdks` or explicit project SDK declarations, not the .NET `sdk.version` setting.
- Accept lower-numbered development builds only with authoritative metadata or user confirmation of a compatible base, not DLL versions.
- Stop for missing, old, or unverified pins. Identify the blocker; do not change pins without approval.

## Package Installation Prerequisite

Determine whether the selected Intelligence project is included in a DataMiner
package project in the target solution. Inspect the package project's
`PackageContent/ProjectReferences.xml`, including wildcard includes and excludes,
and applicable default inclusion rules. If inclusion cannot be determined, report
it as unverified rather than assuming there is no package.

For each package project that includes the Intelligence project, verify that its
effective `Skyline.DataMiner.Core.AppPackageInstaller` dependency is **4.4.0 or
higher**. An older version can cause installation to fail at deployment time. Check
the applicable `PackageReference`, central package version or MSBuild property,
and relevant conditions or overrides; a range, floating version, or unresolved
expression is not proof of the actual version. Use the resolved version for the
intended configuration when available without an unapproved restore. Compare
versions using NuGet semantics: a prerelease of `4.4.0` is lower than `4.4.0`.
Do not confuse this dependency with the package project's own `Version`, the
DataMiner SDK versions, or `MinimumRequiredDmVersion`.

If the dependency is missing, below the minimum, or cannot be verified, report
the package and observed version or missing evidence. Do not claim that packaging
is ready for deployment or deploy it. Ask for approval before adding or upgrading
the dependency, then recheck the effective version and build. A compatible version
and successful build do not prove installation or runtime behavior.

## Template Availability

Check the requested [template](../SKILL.md#artifact-types) with `dotnet new list <short-name>`. If missing, ask before `dotnet new install Skyline.DataMiner.VisualStudioTemplates`, using configured NuGet sources. Recheck after installation; stop if unavailable or approval is declined. Do not handcraft a substitute.

## Investigation Scope

- Search only approved projects, source folders, definitions, and reachable helpers. Exclude `bin/`, `obj/`, `.vs/`, restored packages, and caches. No unrestricted repository or drive scans.
- Once the owner or source is found, investigate only concrete gaps or diagnostics; do not repeat broad discovery.

## Establish The Artifact Contract

- Before filling in frontmatter for any new or updated artifact, fetch the [schema versions index](https://aka.dataminer.services/dataminer-intelligence-schema-versions-index), then make a separate request to the linked reference for the artifact's schema version. For a legacy artifact without a declared version, use 1.0; for a new artifact without one, select a compatible version as described below. This lookup is required even if a template, local example, or another skill seems sufficient. The index lists available versions; it is not the field reference. Reuse fetched pages within the task, fetching another version only when needed. Do not assume the latest documented version is supported by the installed SDK.
- Follow HTTP redirects for both requests. If the tool returns only a destination URL, fetch that URL. Index, redirect, and version-page requests are one lookup chain, not retries. Stop on redirect loops.
- Inspect the matching artifact type's field definitions, allowed values, and constraints in the version-specific reference. For DOM and AdHoc column types, see the [authoring guidance](../SKILL.md#dom-tool-columns).
- If the link resolves to the docs homepage, unrelated content, or an inaccessible page, or the matching version reference is unavailable, state that schema documentation is unavailable and continue with the template-first checks below. Do not retry, guess documentation URLs, or search the site for a replacement. The schema 1.0 examples in the authoring guidance, an explicit supported type in the generated template, or independently verified SDK validation can support a type choice when applicable; placeholders, unverified neighboring examples, and source-language type names cannot. If a necessary type cannot be verified for the target schema, report the gap rather than guessing.
- Use generated frontmatter, template comments, and verified neighboring conventions. Put descriptions in Markdown rather than inventing metadata. Pause a tool whose required binding cannot be verified.
- Declare `schema-version` explicitly on new artifacts using a quoted `major.minor` value. Preserve a template's version when compatible; if it is absent, select a documented version supported by the installed SDK and target Assistant. Schema 2.0 is recommended for new artifacts when supported. For existing artifacts, preserve their version; an omitted legacy version is interpreted as 1.0, not the latest schema. Do not silently migrate or infer a schema version from package versions.
- Use documentation and templates for authoring; the installed SDK's validator remains the compatibility check. Do not search assets, nuspecs, NuGet caches, SDK repositories, or binaries for the artifact contract, including reflection and decompilation.
- Build the first completed artifact of each type before repeating its structure, then build the final set. Verify that SDK artifact validation actually ran; a successful build alone does not establish that it validated the artifact. Repair concrete validation diagnostics and rerun; do not suppress validation or upgrade pins to force success.

## Build And Runtime Evidence

Report each artifact as complete, draft, or blocked, identifying missing required bindings and any validation failures. Report SDK artifact validation, build results, package inclusion and AppPackageInstaller version or uncertainty when applicable, and the separate [capability-reference check](../SKILL.md#attach-capabilities-to-an-agent). If validation execution cannot be established, say so; a successful build does not convert an unvalidated or blocked artifact into a completed one.

Run invocation and acceptance checks only in an authorized environment, including failure and boundary cases where applicable. Report untested runtime behavior; a build does not prove invocation works.
