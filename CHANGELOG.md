# Changelog

Notable changes to the ContextQA plugin: its skills, manifests and install
guides. The MCP server's tools are served from `https://mcp.contextqa.com/mcp`
and change on their own schedule; this file notes where the plugin's docs follow
them.

## 2.4.1 - 2026-12-30

### Fixed
- README "What the MCP server's tools can do" no longer says more than the
  tools guarantee. It said no tool accepts a password, API token or TOTP key:
  password-type fields and secret-named variables are refused, but step text and
  the headers and body of an API step are saved as written. It also names what
  has no delete, what exports leave unredacted, what the credit cap covers, and
  that the agent's own settings decide whether it asks before a destructive tool.
- Skills: the same correction in `contextqa`, `cqa-environments` and
  `cqa-bug-hunter`, and `contextqa` no longer asks for three calls at the start
  of every session.

## 2.4.0 - 2026-12-29

### Changed
- **ContextQA starts only when you ask for it.** Before, a repo with `.contextqa/factory.json` started the factory for every bug or feature. Now that needs the new `start` setting on `always`. To keep the old
  behaviour, say "always use ContextQA in this repo".
  **You pasted our note into `AGENTS.md` or `CLAUDE.md` before?** Its old line still starts the factory for every bug or feature. Replace the note with the new `assets/AGENTS.md.snippet`, or say "change when
  ContextQA starts" and the setup offers it.
- The receipt has one more line, for the areas that were checked.
- **A script from outside always waits for your yes.** Before, the agent could read an install script itself and then run it when the request said "go on without asking". Now it says what the script does and asks.
- The Sonar result of a pull request is no longer the first time you see a finding: see "Sonar before the commit".

### Added
- **When ContextQA starts** (`start`): only when asked (default), suggest it where it helps, ask for each task, ask once per session, or always. Each person can have their own value in `~/.contextqa/start.json`;
  a repo can have one for everyone. In Claude Code a small hook reads it at the start of a session and prints nothing while it is on the default.
- **Areas you control** (`coverage`): screens, APIs, database, services, logs and late work. Each is `auto` (checked when the change touches it), `required`, `advise` or `off`. What you say for one run wins.
- **The saved row, not only the page.** For a change that stores data, every saved field is compared in the test database, read-only. In a ContextQA case too, when the environment has a database connection. Never on a
  production database.
- **Sonar before the commit**: Sonar's open rules run on the changed JavaScript and TypeScript files, and only new findings count. "Could not check" is never a pass.
- **Merged is not live**: the release check waits until the environment serves the merged build (`release`), and shows when each item went live.
- **Choices while building** (`approvals.design_decisions`): let the agent decide between two sound designs, with a record of what it chose and why.
- **Browser extensions**: a ready recipe to test one with ContextQA (load the build, use it on a real page, open its panel), and a one-minute trial before the first change, so you know early whether ContextQA can open your product.
- **A walk on the real server** for an app that needs one: before the first change, after every fifth item of a list, and at the end. Tests with a pretend server alone are never `DONE`.

### Fixed
- **ContextQA no longer drops out of a long plan.** Asked for once, it holds until the plan is done. When it can't be used, the agent asks before it builds. A list's receipt names the cases of each item, or why there are none.
- PR impact: a repository enrolled in another workspace is noticed, and the analysis is done for the workspace the factory tests in. "No tests were searched" is reported as not checked, not as "0 impacted".
- A bug report that names several inputs: each one is tried, and what the app saved is compared with what the report says. The app changed it → "input not held", not "reproduced".
- A bug fix report starts with the times: verdict, cause named, first code change, verified.
- With Sonar on, the agent reads its rules before it writes code.
- The scorecard says whether credits were read from ContextQA or estimated, and never mixes the two.

## 2.3.0 - 2026-12-28

### Changed
- **The factory's normal path is now one short page.** The agent reads `cqa-factory` and, at the end, `references/cases.md`: about 2,500 words together. Everything
  else is opened only when a named situation comes up. `fast-path.md`, `go-card.md` and `guards.md` are gone; what was needed from them is on the two pages.
- While building, the agent works with local browser tests in the repo, written once. ContextQA runs once, on the finished commit, with a few cases worth keeping.
- "Try to break it": before the review the agent tries situations nobody asked about, picked by the type of change.
- The second-agent review is for medium and large items, once. The reviewer now also tries its suspicions in the running app. Fixes are checked by tests, not by a second review.
- Saved cases are written to live longer: one outcome per case, no control names in custom code, one name and one locator per control, checks on outcomes and not on wording.
- A red case is judged first ("changed on purpose" or "app bug") and repaired second. A repair may change how a control is found, never what is checked.
- A tunnel gets one quick check and one restart. After that the ContextQA step is reported as blocked.
- The receipt has 8 lines. The proof page (`evidence.proof_page`) and the contract and receipt files (`evidence.files`) are options, off by default. Full testing and the
  release check still write the files. A result still counts only for the commit it ran on, and a candidate receipt is still not a release approval.

### Added
- **A list of requirements, without a person in between.** The factory reads the whole list first, asks all its questions on one card, builds the items one on top of the other and merges finished ones into
  its own release branch. Before each merge the tests of all earlier items run again. At the end it checks every requirement once more on the final commit, with a second agent that knows only the user's texts. What it
  can't decide or finish is left out with its question. Risky items (sign-in, access, money, deleting, secrets) need a yes by name. A run that stopped halfway goes on where it was. A person still merges and releases.
- **Say it in one sentence.** The factory starts from plain words ("fix this with ContextQA: ..."), a ticket or a screenshot, with no command and no
  setup file first. The settings it needs are found in the repo and put on the same card as the request.
- **Look first, then one "go".** Before anything is built, run or paid for, the agent looks at the code, the existing tests, the running app and the
  address, and shows one card: what it understood, each check as "do this, see this", where, on which build, with which data, the risk and the cost.
  One "go" covers what the card shows. A backlog gets one card too, so you can say "go" and leave.
- **A proof page**, as an option: one page linking the before and after results, the checks that ran and the gaps. Recording export
  is opt-in. A script decides "Done" from the run results; a failed step, a run of another build, or a bug that was never seen makes it "Not proven".
- **Secure Factory quickstart.** A read-only setup doctor and an offline example show how evidence from a stale build puts verification on hold.
  Full testing, controlled releases and the release check write a reviewed contract before execution and a receipt from actual results afterwards,
  with separate candidate and release evidence.
- **Tests that guard the next change.** Tests of finished items are remembered with the files they protect. The next item runs the ones it could
  break, and reports it when something that worked stopped working.

### Fixed
- A push, a PR or a public tunnel to the app counts as approved only when the card named it, or its option is on and its approval is `auto`.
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
- ContextQA cases use plain test steps written from the app's code instead of AI steps. In our own measurement the same check took 34 to 39 s instead of 295 s.
- Work matches the item: a small fix gets one ContextQA case and no second review; a large feature gets several cases and a review.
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
