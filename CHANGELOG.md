# Changelog

Notable changes to the ContextQA plugin: its skills, manifests and install
guides. The MCP server's tools are served from `https://mcp.contextqa.com/mcp`
and change on their own schedule; this file notes where the plugin's docs follow
them.

## 2.1.1 — 2026-12-14

### Added
- README section "What the MCP server's tools can do": what the bundled
  server's tools can create, change and delete, which runs spend credits, which
  tools send email or Slack messages, which change access to connected accounts,
  how credit checkout links work, and which tools accept test-account secrets.
- The same summary, in one sentence, in each `plugin.json` description.
- This changelog.

## 2.1.0 — 2026-12-08

### Added
- AI Software Factory skills, so the one-line setup installs the factory (#12).
- Sonar tutorial: connect a finding to the behaviour a fix must preserve (#11).

## 2.0.0 — 2026-12-03

### Added
- Install in Codex, Cursor and VS Code, and take a bug through to a verified
  fix (#8).
- Cursor and Factory distribution, with MCP installation guidance (#9).
- Public ContextAI MCP setup and voice evaluation guide (#4).
- Setup, prompts and a sample review for the AI Software Factory videos 1-4
  (#10).

### Changed
- The `contextqa` skill batches reads and writes instead of making one call per
  item (#3).

## Earlier — 2026-09-29

- Refreshed the published skills, added the master `contextqa` skill and the
  one-step install (#1).
- Tunnel docs lead with the purpose, not the mechanism (#2).
