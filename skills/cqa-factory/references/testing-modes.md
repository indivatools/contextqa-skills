# Testing modes: standard and full

The factory has two testing modes. The user picks one at setup (`testing.mode` in
`.contextqa/factory.json`) and can change it for one run in the prompt.

| Mode | What it tests | Cost |
|---|---|---|
| `standard` (default) | The ticket's acceptance criteria: up to `limits.max_tests_per_item` tests per item, on Chrome. Bugs: seen failing in a local test before the fix. PR impact when it is on. | About 4 credits for each case of 10 to 12 steps with a sign-in |
| `full` | Everything in `standard`, then the extra phases below, on the same build | More credits per item (see "Credits") |

A file with no `testing` key is `standard`. An older file still works. In standard testing the agent tests on its own machine and
writes a few plain-step cases at the end (`cqa-factory`). To get generated tests, ask for them, or use full testing.

## Phases in full mode

Each phase uses something the ContextQA MCP server can really do. A phase that ContextQA cannot run
is never imitated with another tool, an AI step or a guess: it is reported as not covered, with the
reason.

| Phase id | Name in the scorecard | How it runs | Applies to |
|---|---|---|---|
| `wrong_input` | Wrong input and edge cases | The spec gets extra criteria for wrong input and edge cases (`AC-E1`, `AC-E2`, ...). The same ContextQA generation that writes the acceptance tests writes tests for them. Up to `limits.max_tests_per_item` more tests | Features and enhancements with an input the user types, picks or uploads |
| `browsers` | Other browsers | Each acceptance test runs again on every other browser the org offers: `get_available_devices` `device_type="browser"`, then `execute_test_case` with `browser` = each `device_key` except Chrome and Chromium (for example `firefox`, `webkit` (Safari), `edge`) | Features and enhancements |
| `screen_sizes` | Phone and tablet screen sizes | Each acceptance test runs again at one phone size and one tablet size: `get_available_devices` `device_type="viewport"`, the first `MOBILE` preset and the first `TABLET` preset. Set it on the test with `manage_test_case` `action="patch"`, `id`, `viewport_id`; run it; then set the test's own `viewport_id` back (section "Screen sizes") | Features and enhancements with a screen |
| `api` | API checks | Up to `limits.max_tests_per_item` API tests (`create_test_case` `test_type="API_TESTCASE"`), one per API criterion (`AC-A1`, ...), run with `execute_test_case` | Items that add or change an HTTP endpoint the environment's URL serves. An item with no page of its own gets them in standard mode too, bugs included ([behind-the-page.md](behind-the-page.md), "An API, or a change with no page of its own") |

Fewer browsers or presets come back for some orgs (some plans offer Chrome only). The factory uses
only what `get_available_devices` lists for this org, read at the start of the run.

### What full mode does not cover

ContextQA's MCP server has no tool that starts these checks, so the factory cannot run them. They are
always listed under "What this run does not cover" in the scorecard, with the reason, and never shown
as passed:

| Check | Why it is not covered |
|---|---|
| Accessibility (WCAG) | No MCP tool starts an accessibility check |
| Page speed and performance | No MCP tool starts a page speed or performance check |
| Load (many users at once) | No MCP tool starts a load test |
| Security (OWASP Top 10, scans) | No MCP tool starts a security scan |
| Real phones and tablets, native mobile apps | The factory builds and tests a web app. `screen_sizes` checks phone and tablet sizes in a desktop browser, not on a real device |
| Third-party services on their own | Covered only as far as a test of this app uses them |
| Bugs, in the extra phases | The full-mode phases run on features and enhancements. A bug's required tests are its reproduction before the fix and its verify after it |

**The database is covered, in both modes**, when the change touches stored data and a test database can be read: on this machine, or in a ContextQA case when the environment has a database
connection ([behind-the-page.md](behind-the-page.md), "Database"). Not possible → the receipt and the scorecard say "database not checked" with the reason.

These are fixed facts about the MCP server, not settings. If a later MCP release adds a tool for one
of them, a new phase is added here; until then, do not offer them as phases.

## Choosing the mode

- **Setup** (`cqa-factory-setup`, section 3, group E) asks once: standard or full, and in full mode, all
  phases or only some. It writes `testing.mode` and `testing.phases`.
- **One run**: the user says it in the prompt. "Run the ContextQA factory on ABC-12 with full
  testing", "... with standard testing", or "... with full testing, other browsers and API only". The
  prompt wins over the file for that run only; the file is not changed.
- `testing.phases`: a list of phase ids, or `null` for all four. Read only in full mode.
- An unknown mode or phase name, in the file or the prompt → stop and ask. Never guess which one was meant.
- No other key or switch turns a phase on or off.

Write the mode and phase list in force to the run's `backlog.md` header and to the ledger's first line
(`{"time": ..., "testing": {"mode": "full", "phases": [...], "from": "prompt" | "file"}}`).

## Required tests and the recommendation

The scorecard opens with one line: **Recommendation: GO** or **Recommendation: NO-GO**.

### One status per test and per phase

Every required test, every phase and every item in the scorecard has exactly one of these, with its
evidence (a run link) or its reason:

| Status | Means | Evidence |
|---|---|---|
| `passed` | It ran on the build under test and passed | Run link |
| `failed` | It ran on the build under test and one of its own steps failed | Run link and the failed step |
| `blocked` | It should have run and could not: an environment gap (sign-in failed for every case, the app did not answer, no test data), something the platform cannot do here (a browser the plan does not offer), the credit ceiling, the round limit, a run timeout, a ContextQA error that stayed after the retry, or acceptance tests still red so the later phases never started | The reason, and the run link if one exists |
| `excluded` | Left out by a choice: standard mode, a phase the user did not pick or dropped for this run, a step turned off in `steps` | The choice and where it was made (file or prompt) |
| `not applicable` | Does not apply to this item: `api` on an item that changes no HTTP endpoint, `wrong_input` on an item with no input, the extra phases on a bug | One line from the spec |

A run that stops in a sign-in prerequisite, before the test's own steps start, is `blocked` (reason:
sign-in), not `failed`: it says nothing about the item. Name the prerequisite and its failed step, and
what would fix it (for example a sign-in step that does not work at phone width).

`blocked` is never counted as passed. The scorecard lists blocked tests in their own list, apart from
the failed ones, so a reader sees at once whether the product failed or the run could not check it.

### Which tests are required

- standard: every check of the item's card (local test or ContextQA case) and every ContextQA case saved for it; for a bug, the test that
  failed before the fix, for the reported reason, and passed after it; the impacted tests of the PR impact stage when it is on.
- full: a ContextQA test for every acceptance criterion, a bug's reproduction and its verify in ContextQA, the impacted tests, plus every test of every phase in force for an item it applies to.

In both modes, each check set to `required` in `quality` (lint, types, unit tests, Sonar and so on) counts
like a required test: it passed on the item's last commit, or it is `failed` or `blocked`. A problem that was
already on the base branch does not make it `failed`. `advise` checks are shown and never change the line. A
file with no `quality` group has no required checks here. An area set to `required` in `coverage` counts the same way for every item that touches it.

For a bug whose report names several inputs, each input is part of the verify. One that was not tried is
`blocked`, with the reason.

`excluded` and `not applicable` tests are not required. The checks no MCP tool can run (accessibility
and the rest, "What full mode does not cover") are never required: they are listed as not covered
and never change the line.

### The rule

**GO** only when every required test is `passed`, on the build actually under test (section "The build
under test"), every criterion has a test, and no item stopped.

**NO-GO** when any required test is `failed` or `blocked`, a criterion has no test (a gap), or the
build under test could not be confirmed.

A run where nothing failed but some required tests were blocked (for example only environment gaps)
is **NO-GO**, because there is no evidence for those tests, and no evidence is not a pass. The line
then says so in plain words, so it is not read as a product failure: "NO-GO: no test failed; 3
required tests were blocked (sign-in to the test environment failed). Fix the environment and run them
again."

A test that passed only on repaired data (`cqa-run-and-verify`, section 3b) counts as passed, and the
scorecard names it. A PR impact result that ContextQA capped or cut short (not every impacted test
analysed or run) is "partial", never "0 impacted" or "safe": the impacted tests it did not run are
`blocked`.

Never give a percentage or a score. The line always ends with: "A person still reviews, decides and
merges." The factory never merges, whatever the line says.

### The build under test

A result counts only if it came from the build the item is about. A run on the wrong build looks like
a regression, or hides one. Before the first run of each round (`cqa-run-and-verify`, section 1):
- the environment URL serves the intended build: with `tunnel`, the commit recorded in `build.txt`
  matches the expected revision and the tunnel still serves that process or artifact; with `preview`,
  the deployment status or approved version endpoint must report the expected commit;
- with `environment.auth_profile_id` set, the auth profile's app URL has the same host as the
  environment URL (`manage_auth_profiles` `action="list"`).

A mismatch, or a commit that cannot be read, stops the item's runs with a clear message ("the preview
serves abc1234, the branch is at def5678; wait for the deploy or point the environment at the right
URL"). Nothing is run on an unconfirmed build: its tests are `blocked`, and the line is NO-GO.

### A phase that cannot run

A phase in force that cannot run is `blocked`, so it makes the run **NO-GO**. The user asked for it,
so a result without it is not the result they asked for.

To keep that from surprising anyone, the factory checks each phase before it spends credits, at the
start of the run:
- `browsers`: `get_available_devices` lists no browser other than Chrome or Chromium.
- `screen_sizes`: no `MOBILE` or no `TABLET` viewport preset.
- `api`: no API test can reach the endpoint (for example it is not served on the environment's URL).

If one fails, tell the user which phase, why, and ask: "drop it for this run" or "keep it (the result
will be NO-GO)". Dropped → `excluded` for this run, with the reason. An unattended run, or no answer,
keeps it in force: the run goes on, the phase is `blocked`, and the recommendation is NO-GO.

A phase that **does not apply** to an item is `not applicable` and never makes NO-GO. Decide it from
the spec's own criteria, never from keywords in the ticket.

## How each phase runs

All phases run on the item's build. The edge and API tests are new tests on Chrome, so they may run
in the same round as the acceptance tests. Other browsers and screen sizes repeat the acceptance tests,
so they start only after those pass on Chrome. If the acceptance tests are still red after the last
fix round, the item is `needs human` and the phases not yet run are `blocked` (acceptance tests failed).

Failures are read the same way as any other (`cqa-run-and-verify`, section 3): app wrong, test data
wrong, test wrong, environment, ContextQA side. An app fix in a phase uses the same
`limits.fix_rounds`; after the fix, re-run the failed case and then the acceptance tests on Chrome once.

Run phase cases `limits.parallel_runs` at a time when they only read the test user's data.

### Wrong input and edge cases

1. In the spec (`cqa-spec-to-tests`, section 2), add `AC-E1` ... : for each input in the acceptance
   criteria, what the app must do with an empty value, a value that is too long, the wrong format, and
   the boundary values. Only what the request, the existing code (its validation rules) or the user
   says. An expected result nobody stated is a question, not a criterion.
2. They are shown at the `spec` approval point with the other criteria.
3. They go into the same `requirements_text`, after the acceptance criteria, with one line: "Also
   write one test for each AC-E criterion, named 'Edge: <criterion>'." No second generation call.
4. Keep up to `limits.max_tests_per_item` of them, one per criterion, in the same suite.

### Other browsers

For each acceptance test and each browser: `execute_test_case` with `test_case_id`, `environment_id`
and `browser`. About 2 credits per case per browser (see "Credits"). A failure that happens only on one browser is still
a failure; read its evidence like any other.

### Screen sizes

1. Read each acceptance test's own `viewportId` and `status` (`get_test_case`) and write them to the
   run folder (`viewports.json`: test id → its own values, `null` if none) **before** any change.
2. Run one test first at each size. Its sign-in fails there → stop that size, and mark its other tests
   `blocked` (sign-in at this size). Then for the phone preset, and the tablet preset: `manage_test_case` `action="patch"`, `id`,
   `viewport_id` = the preset id; `execute_test_case`; wait for the result.
3. After the last run of that test (or if the run stops for any reason), set the test back to its
   values in `viewports.json`: `viewport_id` = its own value, or `null_fields=["viewportId"]` when it was
   `null` (`null_fields` takes the server's field name, `viewportId`; `viewport_id` there is ignored
   without an error), and its own `status` if the patch changed it. Check both with `get_test_case`. A
   test left at a phone size is a bug in the run: say so.

### API checks

1. In the spec, add `AC-A1` ... for each HTTP endpoint the item adds or changes: method, path, input,
   and the status and response fields expected. From the request and the code only.
2. Read the endpoint's fields and answers in the code, or in the app's OpenAPI (Swagger) file. Write
   one API test per criterion with `create_test_case`, `test_type="API_TESTCASE"`, `environment_id`,
   and `api_steps` built from the criterion: the URL from the environment's URL parameter
   (`*|base_url|/api/...`), `expected_status`, and `validation_body` for each expected field. A
   protected endpoint signs in first in the same test, with the environment's user name and password
   parameters (`*|...|` tokens), never a literal value.
3. These tests are shown at the `tests` approval point like the generated ones. This is the one place
   the factory writes a ContextQA test itself; it still never changes what a test checks afterwards.

## Credits

Full mode runs each acceptance test once on the old code: about `2 × n` credits for an item with `n` tests
(`cqa-run-and-verify`, section 1b). Count it in the item's estimate.

Before the first billable call of an item in full mode, print the estimate for the item, by phase
(the table in [credits.md](credits.md)). With `n` acceptance tests, `e` edge tests, `b` other
browsers and `a` API tests:

Budget **2 credits per run** for the extra phases. The unit (`run_steps.web`) counts the steps a run
executes, the sign-in prerequisite included: in our 18 Dec run, a generated test with a sign-in
prerequisite was billed 2 per run on every browser and screen size, and 1 only on some first Chrome
runs.

| Phase | Extra credits for one item |
|---|---|
| `wrong_input` | `2 × e` (the generation is the same call) |
| `browsers` | `2 × n × b` |
| `screen_sizes` | `2 × n × 2` |
| `api` | `a` (API tests have no browser sign-in) |

Example: 4 acceptance tests, 3 edge tests, 3 other browsers, 2 API tests = 6 + 24 + 16 + 2 = 48 more
credits than standard, before any fix round or re-run. Measured on 18 Dec: one item with 3
acceptance, 4 edge and 1 API test, 3 other browsers and 2 sizes cost 71 credits in all (20 of them the
generation), against 24 for one test in standard mode.

If the item's estimate goes past `credits.ceiling_per_item`, or the run's past
`credits.ceiling_per_session`, ask before the item starts, in two or three lines: what it would cost,
the ceiling, and the choices (raise the ceiling for this run, drop phases for this item, or stop the
item). This is the same ask as any other approval point, and it is asked even when every approval is
`auto`. An unattended run with no answer does not go past the ceiling: the phases that do not fit are
`blocked` (credit ceiling), and the recommendation is NO-GO.
