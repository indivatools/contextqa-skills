# Connect ContextQA to coding agents

Endpoint: `https://mcp.contextqa.com/mcp`. Transport: Streamable HTTP. Authentication: OAuth with your own ContextQA account. Never put account passwords in repository configuration.

## Devin

Open Customize → MCPs → New MCP. Name it ContextQA, select HTTP, enter the endpoint above and choose OAuth. Save, then Connect and Test tools. Organization-wide setup requires the corresponding admin permission. Public marketplace submission is tracked at https://github.com/CognitionAI/devin-marketplace/pull/238. A personal installation does not make a plugin publicly listed.

## Cursor

Install [ContextQA from the Cursor Marketplace](https://cursor.com/marketplace/cursor/contextqa) or use `/add-plugin contextqa`. Complete ContextQA sign-in and confirm the selected workspace before using the tools.

This repository includes `.cursor-plugin/plugin.json`, twenty-three skills and the hosted MCP declaration in `.mcp.json`. For direct MCP setup, add the following to `.cursor/mcp.json`, preserving any existing servers:

```json
{"mcpServers":{"contextqa":{"url":"https://mcp.contextqa.com/mcp"}}}
```

For a hands-on exercise before sign-in, run the [local CI release-gate lab](https://github.com/indivatools/contextqa-ci/blob/190f9f0fc886b03c82a4deb76d36ebe401abba25/docs/devrel/README.md). It simulates a staging pass, regression, empty run, and timeout without connecting to your account.

## Grok

The [published connector instructions](https://github.com/cursor/plugins/tree/main/third_party/contextqa) document installation from **Settings → Plugins** in Grok Bot. The [Grok Build catalog submission](https://github.com/xai-org/plugin-marketplace/pull/2868) is tracked separately.

## ContextAI

Use the [ContextAI package](../plugins/contextai/README.md) to evaluate conversations with an AI agent. The ContextQA package covers application behavior across browser, mobile, and API tests. When a release changes both an application and its agent, run both checks against staging and review the two results together.

[Read the AI agent evaluation guide](https://contextqa.com/whitepapers/context-ai-comprehensive-ai-agent-testing-evaluation-toolkit/?utm_source=github&utm_medium=developer_docs&utm_campaign=contextqa_devrel_2026q4&utm_content=skills_agent_evaluation).

## Factory / Droid

Factory supports vendor-owned catalogs and does not accept outside submissions to its first-party catalog. ContextQA is available from this public repository:

```sh
droid plugin marketplace add https://github.com/indivatools/contextqa-skills
droid plugin install contextqa@contextqa-skills --scope user
droid plugin list --scope user
```

Factory CLI 1.14.0 successfully installed and enabled the existing Claude-compatible package at commit `6526335be0b9`. OAuth is required before using the tools. This branch also provides native Factory manifests. For an MCP-only installation:

```sh
droid mcp add contextqa https://mcp.contextqa.com/mcp --type http
droid mcp auth
droid mcp list
```

The authentication command may also prompt for other configured servers. Use `/mcp` to select ContextQA interactively instead.

## Verify before running tests

Ask: “Confirm my ContextQA account and workspace, then list five test cases without running or changing anything.” Verify the returned identity and workspace. For an authorized run, retain the returned session ID, poll execution status, and report the actual verdict. Never equate completed status with a passing test.

## Registry publishing

`server.json` describes the hosted server for the official MCP Registry. Publication requires authentication that can prove control of the `indivatools` GitHub namespace. A checked-in descriptor is not proof of registry publication.

## References

- https://docs.devin.ai/work-with-devin/mcp
- https://cursor.com/docs/plugins
- https://docs.factory.com/harness/mcp
- https://github.com/modelcontextprotocol/registry

## 8090 Software Factory

Its documented MCP catalog is under Settings → Connections → MCP Servers. A public third-party submission route has not been verified. Do not confuse connecting an account with inclusion in that catalog.

## Cline

See `llms-install.md` for the remote MCP configuration. Cline marketplace submission requires a successful Cline-specific installation test; this has not yet been completed.
