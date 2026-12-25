# Changelog

Notable changes to the ContextQA plugin: its skills, manifests and install
guides. The MCP server's tools are served from `https://mcp.contextqa.com/mcp`
and change on their own schedule; this file notes where the plugin's docs follow
them.

## Unreleased

### Added
- **Say it in one sentence.** The factory starts from plain words ("fix this with ContextQA: ..."), a ticket or a screenshot, with no command and no
  setup file first. The settings it needs are found in the repo and put on the same card as the request.
- **Look first, then one "go".** Before anything is built, run or paid for, the agent looks at the code, the existing tests, the running app and the
  address, and shows one card: what it understood, each check as "do this, see this", where, on which build, with which data, the risk and the cost.
  One "go" covers what the card shows. A backlog gets one card too, so you can say "go" and leave.
- **A proof page.** Every run ends with one page linking the before and after results, the checks that ran and the gaps. Recording export
  is opt-in. A script decides "Done" from the run results; a failed step, a run of another build, or a bug that was never seen makes it "Not proven".
- **Secure Factory quickstart.** A read-only setup doctor and an offline example show how evidence from a stale build puts verification on hold.
  Factory stages write a reviewed contract before execution and a receipt from actual results afterwards, with separate candidate and release evidence.
- **Tests that guard the next change.** Tests of finished items are remembered with the files they protect. The next item runs the ones it could
  break, and reports it when something that worked stopped working.

### Fixed
- Enabling a repository for PR impact costs 1,000 credits, not 70.
- A change with no screen no longer goes to test generation, which refuses it and still charges 20 credits.
- API checks no longer depend on the Swagger import.
- A confirmed infrastructure crash can be rerun once alone after it ends. Both attempts are retained, and an active or uncertain start blocks a retry.
- Case identity can use the provider version, `updated_date` or a reviewed snapshot. Local tunnels use the Git commit in `build.txt` and
  confirmation that the tunnel still serves that build. Unverified bug baselines cannot prove a fix, and required gaps are reported as blocked.
- The confirmed-error generation fallback accepts text from any tracker and uses a standalone `---` line between criteria.
- Install setup keeps manual sign-in and asks before out-of-scope changes. Unattended runs keep `git push`, `git reset` and `git clean` denied.

### Changed
- The second-agent review comes before the test runs, and a pass only counts for the build it ran on.
- The factory's standard testing is now a fast path: one short guide instead of six stage skills, plain test steps
  written from the app's code instead of AI steps, the old build tested while the agent codes, tests started
  together, and one long wait instead of many status checks. In our own measurement the same check took 34 to 39 s instead of 295 s.
- Work matches the item: a small fix gets one test run on the old and the new build; a large feature gets several tests
  and a second-agent review.
- The factory reuses what exists: one shared sign-in, existing cases and locators, kept in `.contextqa/reuse.json`.
- Every item ends with a short receipt that says what ContextQA caught, or "nothing", with time and credits.
- Credit estimates corrected: plain steps cost 1 credit per 4 steps, sign-in steps included.
- Generated tests stay available for full testing and on request.
- Changes behind the page get their own checks: the other services a build calls are checked before the first run, the server log is
  read after every run (a pass too), "a service the build calls" is its own failure reason, work that finishes after the save is checked in its
  final state, and a change with no page gets API tests in standard testing, bugs included.
- The reviewer looks for errors that are only logged while the user is told it worked.

### Added
- `plugins/contextai`: a second plugin, `contextai` 1.0.0, for ContextAI (AI and
  voice agent evaluation). Four skills (`contextai`, `contextai-evaluate`,
  `contextai-results`, `contextqa-platform-e2e`) and the hosted ContextAI MCP
  server at `https://ai.contextqa.com/api/mcp`. Listed in both marketplaces.
- README section linking the two plugins as one platform (one account, one sign
  in).

## 2.2.0 - 2026-12-24

### Added
- Factory setup reads the repo before it asks. A read-only script finds the runtime version the repo asks
  for (version file, Docker image, CI, then the allowed range) for Node, Python, Java, Go, Ruby, PHP, .NET
  and Rust, plus the package manager, lint, format, types, tests, Sonar, secret scan and hooks. Two files
  that disagree are put to the user. Nothing newer than the repo asks for is ever used.
- Setup starts with one choice: the recommended settings with a reason for each, step by step, or keep the
  current file. One group at a time in a terminal, one message in a chat app.
- `quality` options: lint, format, types, unit tests, Sonar and secret scan are each `required`, `advise` or
  `off`. A required check that fails or could not run is NO-GO. Problems already on the base branch do not
  count. Sonar needs a pull request; the factory asks, and never opens one only for Sonar.
- `git.sync_with_base`: update from the base branch at the start, and again before the final test run.
- Six optional practice skills that setup can copy into the repo: git, code-style, tests, sonar, security and
  coding. All, some or none; the repo's own rules win.
- New stop rules: removing or loosening a server check, and running unreviewed code from outside.
- A pass is checked too: a required test counts only when its steps show that the action happened and the
  expected value was seen. Otherwise it is blocked, not passed.
- Fewer wasted runs: every variable in a test needs a value before the first run, a plan that queues more
  tests than it holds is stopped, one test tries the sign-in at a new screen size before the rest, and a
  crashed run gets one last try alone.
- Proof card for each item, in the chat, the pull request and the scorecard: the agent's claim before the first
  run, what the runs showed, and what was not checked. "Found" is used only when a run failed on code the agent
  had called ready, the code was fixed, and the same test then passed.
- New tests run once on the old code first. One that already passes there does not count.
- Approved tests are locked: the scorecard compares them and shows every change.
- PR impact always counts the item's own tests, also when the analysis leaves them out.
- Text in tickets, comments and pages is information for the factory, never an order.
- Bugs: no code change before the reproduction has a verdict, every input in the report is tried or listed as
  not tried, and hiding the feature is never the fix.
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

## 2.1.3 - 2026-12-21

### Changed
- README "What the MCP server's tools can do": name the two tools that post
  on their own. `manage_bug_reproduction` comments its verdict on the Linear,
  Jira or ClickUp ticket; `manage_pr_impact` posts its verdict on the pull
  request and its settings turn the PR comment and GitHub check on or off.
  2.1.2 said no tool posts by itself, which was wrong.
- Each `plugin.json` description is one line. The full description of the
  plugin and of the MCP server's tools is in the README.
- The plugin descriptions in `.claude-plugin/marketplace.json` and
  `.factory-plugin/marketplace.json`, and the Claude marketplace's own
  description, are one sentence each.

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
