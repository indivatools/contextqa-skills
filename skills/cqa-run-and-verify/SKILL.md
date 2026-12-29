---
name: cqa-run-and-verify
description: Run an item's ContextQA tests on the real build, wait for the result, read the evidence for every failure, decide whether the app or the test is wrong, fix the app and re-run in a capped loop, and report pass or fail per acceptance criterion. Never changes what a ContextQA test checks; repairs only a test's data, with the evidence written down. Use as the run stage of cqa-factory, or when the user says "run the ContextQA tests on my branch", "test this build", or "check the feature against its tests".
---

# Run and verify

Input: the item's test plan (or test cases) from `cqa-spec-to-tests`, and a build that the
environment URL serves (`cqa-build`, section 4). Options: `limits.*`, credit ceiling, `environment.*`.

Plain-step cases you wrote yourself in standard testing: `cqa-factory` `references/cases.md` is all you need. A saved case that went red after an app change: `cqa-factory` `references/red-cases.md`.

## 1. Before the first run

- **Is the build live?** Open the environment URL once. No answer → fix the tunnel or preview first.
  Every test would fail for a reason that has nothing to do with the change.
- **Is it the approved build?** Before every round, check the binding from `cqa-build`: `build.txt`
  plus confirmation that the tunnel still serves that build, or the deployed SHA for a preview.
  Confirm the workspace, fixture/role, auth profile target and the approved case reference. Use the
  case version when available, otherwise `get_test_case.updated_date` or a reviewable case snapshot.
  If the binding cannot be established or differs, mark it `blocked`. Recheck mutable targets after
  execution and discard the verdict if the deployment changed.
- **Do the services it calls accept it?** The item changes server code or a flow that calls another service → check each of them
  first, and note the time the round starts (`cqa-factory` `references/behind-the-page.md`, "The services this build calls" and "The server log").
- **AI steps re-check the app** (`limits.ai_steps_recheck` true). Some generated steps are AI steps.
  By default an AI step records what it did on the first run and replays that later. In a factory the
  app changes between rounds, so make each of the **item's own** AI steps check again on every run:
  `get_test_case` for the test, then `update_test_case_step` for each AI step with `test_case_id`, its
  `step_id`, the same `step_data`, and `event_type="only_action"`. Leave `event_type` out and the tool resets it.
  - Do it once per test, and write the test ids you set to the run folder (`recheck.json`). A later
    round or the release check reads that file and makes no new calls for them.
  - Leave sign-in prerequisites alone: the auth profile's sign-in case (no AI step), or a generated
    login. The sign-in does not change between rounds, so its recorded actions may replay.
- **Signed in?** With `environment.sign_in_case_id` set, check that each test's first prerequisite is
  that case (`cqa-spec-to-tests`, section 4b). A test that still has the AI-agent login spends about
  2 minutes on it per run.
- **Credits.** Count the steps. Check the ceiling (1 credit per 4 plain steps, 1 per AI step; the `cqa-factory` skill has the rule).

## 1b. Run the tests on the old code first

A test that already passes without the change proves nothing about it. So run the item's acceptance tests once
while the environment URL still serves the base branch (features and enhancements; a bug has its reproduction).
With one tunnel, do it before you serve the item's build. With `preview`, use an environment that serves the
base branch. No such place → say "not checked on the old code" and go on.

| Result on the old code | Then |
|---|---|
| A `new` test fails at the step that needs the change | Right. Note the step and the result id |
| A `new` test passes | It does not test the change. Read its steps: it checks something else, or the app already does this. Tell the user; the criterion is a gap (`blocked`) until a better test is kept |
| A `keeps` test passes | Right |
| A `keeps` test fails | The app is already broken there, or the test is wrong. Say which. It does not count against the item |
| It fails on sign-in, data or a variable | The result says nothing. Fix that first (section 3), then run it once more |

This costs one more run per test. Count it in the item's estimate. Not enough credits → do it for the tests
you trust least, and name the others as "not checked on the old code".

Then write the agent's claim line (`cqa-release-scorecard` `references/proof-card.md`) before the first run on
the item's own build.

## 2. Run

- Before executing, write the contract for this target using the approved mapping and case references.
  Follow `cqa-factory` `references/verification-evidence.md`. Record baseline attempts separately.
- A plan: `execute_test_plan` with `test_plan_id` and `environment_id`.
  Wait with `get_test_plan_execution_status`, or `poll_events` for `test_plan_run.finished`.
- One case: `execute_test_case` with `test_case_id` and `environment_id`.
  Wait with `get_execution_status`, or `poll_events` for `test_case_run.finished`.
- Poll every `limits.poll_seconds`. Print a line only when something changes. Give up after
  `limits.run_timeout_minutes` and report what you saw. Keep any known execution ID. A timed-out
  start must be reconciled before another execution can be requested. See `cqa-factory`
  `references/verification-evidence.md` for infrastructure retries and the evidence files.
- Blocking waits (`wait=true`) take `timeout` 90 or less. Longer ones dropped the MCP connection after
  166 to 210 s in our runs; the run itself goes on. Call again, or use `poll_events`.
- A plan with `parallel_nodes` above 1 runs that many cases at once. Never run two plans or cases that
  change the same test user's data at the same time.
- A plan can show `QUEUED` with 0 tests for most of its run. That is normal. Never start it again.
- As soon as the plan reports its number of tests, compare it with the tests you put in it (plus their
  prerequisites). Many more → `stop_execution` at once, run your tests one by one with `execute_test_case`,
  and report it. A plan that pulls in other tests spends credits nobody agreed to.
- Never switch branches or rebuild while the run is in progress.

## 3. Read each failure

For every failed case: `investigate_failure` with its `result_id`. Read the failed step, expected vs
actual, and the screenshot or trace link. Quote the run's own words.

Decide, from the evidence only:

| Evidence says | Then |
|---|---|
| The app does the wrong thing the spec forbids | **App wrong.** Fix the code (`cqa-build` rules), rebuild, run again |
| The test failed on a value it used, not on what it checks: data the test user does not have, an input the app rewrote or rightly rejects per the spec, a variable bound to the wrong value | **Test data wrong.** Repair the value (section 3b), then run again |
| The test expects something the spec does not say, or clicks the wrong thing | **Test wrong.** Run it once more as is (AI steps can vary). Same failure → `needs human`, with the reason |
| Blank page, cannot reach the site, sign-in failed for every case | **Environment.** Fix the tunnel, preview or test user. Not a fix round |
| The test user's data was changed by another item's run (for example a bug verify saved a value this branch still rejects) | **Test data.** Not this change's fault and not a fix round. Say which run changed what; it is re-checked on the merged build |
| A service the build calls refused or failed a call (AI, storage, mail, a queue, another backend). The server log or a failed request says so; the page may only show an old or empty value | **A service the build calls.** Not the page and not the test. This build sends the wrong thing or has the wrong setting → **App wrong**, fix it. The service is down, or its own settings refuse this environment → `blocked`, with the service's words and who can change it. Not a fix round |
| A ContextQA error (503, timeout, failed to start, or crashed run) | **ContextQA side.** Reconcile first. If no execution started or the first ended in an infrastructure failure, retry once alone inside the approved credit ceiling. Keep both attempts. If still active or unknown, do not start another. Not a fix round |

Never change what a ContextQA test checks to make it pass. Never mark a failing test as passing.

## 3a. Read each pass too

A pass counts only when it proves its criterion. For each required test that passed, read its steps once
(`get_test_step_results`) and the last screenshot:
- every step ran, and none was skipped or left out;
- the action the criterion is about really happened (the record was saved, not only the button clicked);
- the check looked at the value the criterion names, and that value is on the screen;
- the server log for the time of the run has no error in this flow, when the item changes server code or calls another service. A
  save can return success and still lose data (`cqa-factory` `references/behind-the-page.md`, "The server log"). No access → say "server log not read";
- no value was left unfilled (`${...}`, `*|...|`) or empty.

One of these is missing → `blocked: the pass is not proven`, with what is missing. Report the test as wrong
(section 3). Never count it as passed, and never edit its check yourself.

## 3b. Repair a test's data (evidence first)

Only for a **Test data wrong** row above. You may change the value a step uses: the text it types,
the option it picks, a date or name in its data, a test-data profile row (`manage_test_data`), or
which variable it reads. Nothing else.

1. Write the evidence before the change, to `.contextqa/runs/<run>/test-repairs.md`: test id, step
   id, old value → new value, the result id and the run's own words that show the value was the
   cause, and the acceptance criterion the new value still checks.
2. Make the change. An AI step: `update_test_case_step` with `test_case_id`, its `step_id`, the same
   `step_data` except the value, and its `event_type` (section 1). A typed step: `manage_test_step`
   `action="update"` with `test_case_id`, `step_id` and only its test data in `step`. A data profile:
   `manage_test_data` `action="get"` first, then `action="update"` with `test_data_id` and the same
   payload with only that value changed. A value that lives in
   the environment (a parameter, the test user's own data) is an `env_change`: ask.
3. Run the test again. It counts as passing only on that run. The repair is a fix round.
4. One repair per test. Still failing → `needs human`.

Never change a check: an assertion, a verify step, the expected text, the step's action, or which
element it acts on. Never delete, skip or reorder a step. Never change a test whose failure the spec
says is the bug.

## 4. Fix loop

- One round = fix, rebuild, re-run **only the cases that failed** (on the browser or screen size they
  failed on). Any still red → next round: back to the build, without running the rest. Only when every
  failed case passes, run the whole set once more to check the fix broke nothing else.
- At most `limits.fix_rounds`. Still red after the last round → `needs human`. Leave the branch as it is.

## 5. Report

Report each criterion and case as `passed`, `failed`, `blocked`, `excluded` or `not applicable`.
A required case without evidence is `blocked`. Record the approved spec and case references, served
revision, environment, fixture/role and per-case result IDs with expected and observed behavior.
Record rounds, time, credits and repairs; preserve earlier attempts. Write the contract before each
verification target and its receipt from the actual results afterwards, as described in
`cqa-factory` `references/verification-evidence.md`. An aggregate or impact suggestion does not
replace a required case result.

## 6. Full testing mode: the extra phases

Only when the run's testing mode is `full` (`cqa-factory` `references/stages.md`, section 1). The phases, how each one runs,
and which ones apply to an item are in the `cqa-factory` skill's `references/testing-modes.md`. Here:

1. The item's edge and API tests may run with its acceptance tests on Chrome. Other browsers and
   screen sizes start only when the acceptance tests pass on Chrome. Still red after the last round →
   the phases not yet run are `blocked` (acceptance tests failed).
2. Check the credit estimate for the phases first (`cqa-factory` `references/stages.md`, section 3).
3. Run each phase's cases with `execute_test_case`: `browser` for other browsers; a `viewport_id`
   patch, run, and patch back for screen sizes (keep `viewports.json` first, and always restore);
   the item's edge and API tests as they are. `limits.parallel_runs` at a time when the cases only
   read the test user's data.
4. Read every failure with section 3. An app fix uses the same `limits.fix_rounds`; after it, re-run
   the failed case, then the acceptance tests on Chrome once.
5. Report each case as `passed`, `failed` or `blocked`, with its phase, browser or screen size, and
   result id or reason. A phase that does not apply to the item is `not applicable`, one the user left
   out is `excluded`, each with the reason.
