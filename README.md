# Skyline Agent Marketplace

> [!IMPORTANT]
> The Skyline Agent Marketplace, including the DataMiner App Builder, is owned by Skyline Communications NV and its use is governed by the Skyline Agent Marketplace License in the LICENSE file. By installing or using it, you accept that license. You may not redistribute these files or use them to develop or offer a competing marketplace, App Builder, agent, or similar tool. "DataMiner" and "Skyline" are trademarks of Skyline Communications NV.



Skyline Communications' public marketplace for AI agents and reusable skills.

- **Version:** `0.6.0`
- **Marketplace name:** `skyline-agent-marketplace`
- **Repository:** `SkylineCommunications/agent-marketplace`
- **Marketplace source:** `https://github.com/SkylineCommunications/agent-marketplace.git`

> [!WARNING]
> The agents in this marketplace are experimental. Their distribution and output may change significantly or become unavailable. Users remain solely responsible for validating and testing generated work before use in production environments.

## Plugins

| Plugin | Agents | Skills |
| --- | --- | --- |
| [`dataminer-apps`](plugins/dataminer-apps) | `dataminer-apps` | `dataminer-apps-actions`<br>`dataminer-apps-api`<br>`dataminer-apps-api-legacy`<br>`dataminer-apps-automation`<br>`dataminer-apps-build`<br>`dataminer-apps-debug`<br>`dataminer-apps-design`<br>`dataminer-apps-design-legacy`<br>`dataminer-apps-discovery`<br>`dataminer-apps-ias`<br>`dataminer-apps-inspect`<br>`dataminer-apps-migrate`<br>`dataminer-apps-new`<br>`dataminer-apps-new-legacy`<br>`dataminer-apps-prepare`<br>`dataminer-apps-publish`<br>`dataminer-apps-query`<br>`dataminer-apps-query-legacy`<br>`dataminer-apps-testing`<br>`dataminer-apps-testing-legacy` |
| [`dataminer-automation`](plugins/dataminer-automation) | `dataminer-automation`<br>`dataminer-automation-scaffolder`<br>`dataminer-automation-author`<br>`dataminer-automation-reviewer`<br>`dataminer-automation-test-writer`<br>`dataminer-automation-investigator` | `dataminer-automation-core`<br>`dataminer-automation-agent`<br>`dataminer-automation-scripting`<br>`dataminer-automation-unit-testing`<br>`dataminer-automation-xml`<br>`dataminer-dis`<br>`dataminer-github-example-finder`<br>`dataminer-automation-gqi-ad-hoc-data-source`<br>`dataminer-automation-interactive`<br>`dataminer-logging`<br>`dataminer-manifest`<br>`dataminer-automation-node-recovery`<br>`dataminer-nugets`<br>`dataminer-sdk`<br>`dataminer-automation-srm`<br>`dataminer-automation-user-defined-api`<br>`dataminer-apps-api-legacy`<br>`dataminer-catalog-hygiene`<br>`dataminer-apps-discovery`<br>`dataminer-connector-dmprotocol-packaging`<br>`dataminer-apps-automation`<br>`dataminer-apps-query-legacy`<br>`dataminer-apps-ias`<br>`dataminer-idms`<br>`dataminer-qaops`<br>`dataminer-qaops-integration-testing`<br>`dataminer-qaops-simulators`<br>`dataminer-qaops-test-runs`<br>`project-type-identification`<br>`dataminer-apps-api`<br>`dataminer-apps-query` |
| [`dataminer-connector`](plugins/dataminer-connector) | `dataminer-connector` | `dataminer-connector-core`<br>`dataminer-connector-help`<br>`dataminer-connector-dcf`<br>`dataminer-dis`<br>`dataminer-docs-house-style`<br>`dataminer-github-example-finder`<br>`dataminer-connector-http-communication`<br>`dataminer-logging`<br>`dataminer-manifest`<br>`dataminer-nugets`<br>`dataminer-connector-agent`<br>`dataminer-connector-validator-prevention`<br>`dataminer-connector-protocol-xml`<br>`dataminer-connector-qaction`<br>`dataminer-connector-qaction-helper`<br>`dataminer-qaops`<br>`dataminer-qaops-integration-testing`<br>`dataminer-sdk`<br>`dataminer-connector-toon-simulation`<br>`dataminer-connector-script-solution`<br>`dataminer-connector-unit-testing`<br>`dataminer-connector-validation`<br>`dataminer-connector-validation-gates`<br>`dataminer-connector-xml-authoring`<br>`dataminer-catalog-hygiene`<br>`dataminer-connector-debugging`<br>`dataminer-connector-dmprotocol-packaging`<br>`dataminer-idms`<br>`dataminer-connector-polling-manager`<br>`dataminer-qaops-simulators`<br>`dataminer-qaops-test-runs`<br>`project-type-identification` |
| [`dataminer-intelligence`](plugins/dataminer-intelligence) | `dataminer-intelligence` | `dataminer-intelligence-core` |

Each plugin is independently installable. The **Agents** and **Skills** columns are generated from the publication manifest and show the complete plugin closure published in this marketplace.

## Install and manage plugins

Use the official client documentation for the current installation, marketplace, trust, update, and uninstall instructions. Client commands and UI flows can change independently of this repository.

The marketplace source is:

```text
https://github.com/SkylineCommunications/agent-marketplace.git
```

The marketplace registration name is `skyline-agent-marketplace`. Installable plugin names are listed in the table above.

### Official installation references

| Client | Official installation and management reference |
| --- | --- |
| GitHub Copilot CLI | [Finding and installing plugins](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/plugins-finding-installing) |
| VS Code with GitHub Copilot | [Agent plugins](https://code.visualstudio.com/learn/agents/3-agent-plugins) |
| Claude Code | [Discover and install plugins](https://code.claude.com/docs/en/discover-plugins) |
| Cursor | [Customize Cursor](https://cursor.com/docs/customize-cursor) and [plugins reference](https://cursor.com/docs/reference/plugins) |
| OpenAI Codex | [Package and manage plugins](https://developers.openai.com/plugins/build/plugins) |

## Find installed plugins in Windows Explorer

The locations below are client-managed. A client may use a cache, a user-level directory, a project directory, or an IDE-managed location. Use the linked official documentation and the client UI as the source of truth if a path differs.

| Client | Windows Explorer location or management note | Official reference |
| --- | --- | --- |
| GitHub Copilot CLI | `%USERPROFILE%\.copilot\installed-plugins\` | [Copilot CLI configuration directory](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-config-dir-reference) |
| VS Code with GitHub Copilot | Plugins installed through Copilot CLI are shared from `%USERPROFILE%\.copilot\installed-plugins\`; direct VS Code plugin locations are managed by the IDE | [Agent plugins](https://code.visualstudio.com/learn/agents/3-agent-plugins) |
| Claude Code | User configuration and plugins: `%USERPROFILE%\.claude\`; project plugins: `<project>\.claude\` | [Explore the `.claude` directory](https://code.claude.com/docs/en/claude-directory) |
| Cursor | No single fixed Windows Explorer location is promised by the official docs; use Cursor **Customize** to manage user, workspace, and team plugins | [Customize Cursor](https://cursor.com/docs/customize-cursor) |
| OpenAI Codex | Personal marketplace catalog: `%USERPROFILE%\.agents\plugins\marketplace.json`; personal plugin source examples: `%USERPROFILE%\.codex\plugins\` | [Codex plugins](https://developers.openai.com/plugins/build/plugins) |

## Package format and repository layout

This repository uses the [Agent Plugins 1.0](https://agent-plugins.org/) format. The root marketplace catalogs route each supported client to its plugin package:

```text
.github/plugin/marketplace.json       GitHub Copilot and VS Code
.claude-plugin/marketplace.json       Claude Code
.cursor-plugin/marketplace.json       Cursor
.agents/plugins/marketplace.json      OpenAI Codex
plugins/<plugin>/<client>/            Client-specific plugin package
```

Review `plugin.json`, skills, agents, hooks, and MCP configuration before installing a plugin. Plugins may contain executable scripts or integrations that run with client permissions.

## Official references

- [Agent Plugins specification](https://agent-plugins.org/)
- [GitHub Copilot plugins](https://docs.github.com/en/copilot/concepts/agents/about-plugins)
- [VS Code Agent Plugins](https://code.visualstudio.com/learn/agents/3-agent-plugins)
- [Claude Code plugins](https://code.claude.com/docs/en/discover-plugins)
- [Cursor plugins](https://cursor.com/docs/reference/plugins)
- [OpenAI Codex plugins](https://developers.openai.com/plugins/build/plugins)
