# Changelog

Notable changes to the ContextQA plugin: its skills, manifests and install
guides. The MCP server's tools are served from `https://mcp.contextqa.com/mcp`
and change on their own schedule; this file notes where the plugin's docs follow
them.

## 2.2.0 - 2026-12-18

### Added
- AI Software Factory: two testing modes. `standard` (the default, unchanged)
  tests the ticket's acceptance criteria on Chrome. `full` also runs wrong-input
  and edge-case tests, the acceptance tests on the other browsers the org
  offers, at a phone and a tablet screen size, and API tests for items that
  change an API. Setup asks once (`testing.mode` and `testing.phases` in
  `.contextqa/factory.json`); a run can override it in the prompt ("with full
  testing"). Full mode shows its extra credits up front and asks before going
  past the credit ceiling. See `skills/cqa-factory/references/testing-modes.md`.
- The factory scorecard now opens with "Recommendation: GO" or "NO-GO". GO only
  when every required test passed on the confirmed build under test. Every test
  and phase gets one status (passed, failed, blocked, excluded, not applicable)
  with a run link or a reason; any failed or blocked required test is NO-GO,
  and blocked tests are listed apart from failed ones. A person still decides
  and merges.
- Before each round, the factory checks the environment serves the item's own
  build (and the auth profile's host matches); a mismatch stops the run instead
  of testing the wrong build.
- Fix rounds re-run only the failed cases first, and the whole set once at the
  end. A capped PR impact result is reported as partial, never as "0 impacted".
- The scorecard always lists what ContextQA's MCP server cannot run:
  accessibility, page speed, load, security, database contents and real devices.

## 2.1.2 - 2026-12-17

### Changed
- Follow the MCP server release of 2026-12-15 (cqa-mcp #361). `manage_credits`
  is now read-only `get_credit_usage`, with the spending cap in
  `manage_credit_budget`; no tool returns plans or checkout links.
  `post_run_comment` and `report_fix_to_ticket` are now `format_run_comment`
  and `format_fix_report`.
- No tool accepts a password, API token or TOTP key. Skills send the user to
  the portal through `get_secret_entry_link` instead.
- README and `plugin.json` descriptions updated to match.

## 2.1.1 - 2026-12-14

### Added
- README section "What the MCP server's tools can do": what the bundled
  server's tools can create, change and delete, which runs spend credits, which
  tools send email or Slack messages, which change access to connected accounts,
  how credit checkout links work, and which tools accept test-account secrets.
- The same summary, in one sentence, in each `plugin.json` description.
- This changelog.

## 2.1.0 - 2026-12-08

### Added
- AI Software Factory skills, so the one-line setup installs the factory (#12).
- Sonar tutorial: connect a finding to the behaviour a fix must preserve (#11).

## 2.0.0 - 2026-12-03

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

## Earlier - 2026-09-29

- Refreshed the published skills, added the master `contextqa` skill and the
  one-step install (#1).
- Tunnel docs lead with the purpose, not the mechanism (#2).
