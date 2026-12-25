---
name: cqa-run-and-verify
description: Run an item's ContextQA tests on the real build, wait for the result, read the evidence for every failure, decide whether the app or the test is wrong, fix the app and re-run in a capped loop, and report pass or fail per acceptance criterion. Never changes what a ContextQA test checks; repairs only a test's data, with the evidence written down. Use as the run stage of cqa-factory, or when the user says "run the ContextQA tests on my branch", "test this build", or "check the feature against its tests".
---

# Run and verify

Input: the item's test plan (or test cases) from `cqa-spec-to-tests`, and a build that the
environment URL serves (`cqa-build`, section 4). Options: `limits.*`, credit ceiling, `environment.*`.

## 1. Before the first run

- **Is the build live?** Open the environment URL once. No answer → fix the tunnel or preview first.
  Every test would fail for a reason that has nothing to do with the change.
- **Is it the approved build?** Before spending credits, compare the intended candidate or release
  SHA to the deployment record from `cqa-build`. Confirm the approved workspace, fixture/role and
  required case versions. If any required binding is unavailable or differs, record `blocked`.
  Recheck revision after runs that use a mutable URL. A changed deployment invalidates the verdict.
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
- **Credits.** Count the cases. Check the ceiling (one credit per web case; the `cqa-factory` skill has the rule).

## 2. Run

- A plan: `execute_test_plan` with `test_plan_id` and `environment_id`.
  Wait with `get_test_plan_execution_status`, or `poll_events` for `test_plan_run.finished`.
- One case: `execute_test_case` with `test_case_id` and `environment_id`.
  Wait with `get_execution_status`, or `poll_events` for `test_case_run.finished`.
- Poll every `limits.poll_seconds`. Print a line only when something changes. Give up after
  `limits.run_timeout_minutes` and report what you saw. Keep any known execution ID. A timed-out
  start must be reconciled before another execution can be requested.
- Blocking waits (`wait=true`) take `timeout` 90 or less. Longer ones dropped the MCP connection after
  166 to 210 s in our runs; the run itself goes on. Call again, or use `poll_events`.
- A plan with `parallel_nodes` above 1 runs that many cases at once. Never run two plans or cases that
  change the same test user's data at the same time.
- A plan can show `QUEUED` with 0 tests for most of its run. That is normal. Never start it again.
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
| A ContextQA error (503, timeout, failed to start) | **ContextQA side.** Reconcile the execution first. Retry a start only when there is evidence it did not take effect. Not a fix round |

Never change what a ContextQA test checks to make it pass. Never mark a failing test as passing.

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

- One round = fix, rebuild, re-run the failed cases (then the whole plan once at the end).
- At most `limits.fix_rounds`. Still red after the last round → `needs human`. Leave the branch as it is.

## 5. Report

Per required criterion and case, report `passed`, `failed`, `blocked`, `skipped` or `not run`.
Record spec and case versions, served revision, environment and fixture/role. For executed cases
include result ID, expected and actual behavior, and a sanitized evidence reference. Record rounds,
time, credits, and repairs. If a required case did not execute with evidence on the intended build,
the overall evidence is incomplete. An aggregate plan result or PR impact suggestion cannot replace
a required case result. Preserve the original result alongside any replay.
