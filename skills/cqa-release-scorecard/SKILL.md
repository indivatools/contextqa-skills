---
name: cqa-release-scorecard
description: Finish a factory run - re-run every finished item's ContextQA tests once on the base branch or release environment, then write a scorecard per item (spec, tests, runs, PR impact, regression, rounds, time, credits, status) with evidence links and an honest list of what was not covered. Use as the last stage of cqa-factory, or when the user says "release check", "scorecard", "are we ready to release", or "summarise the factory run".
---

# Release check and scorecard

A person decides to release. This skill gives them the evidence. Options: `steps.scorecard`,
`environment.*`, credit ceiling.

## 1. Release check

The release check runs on merged code, and a person merges. So it is a **separate invocation**:
the user runs this skill after merging, naming the factory run (`.contextqa/runs/<run>/`). Called at
the end of a factory run with nothing merged → write the scorecard with "Release check: not run yet
(waiting for the merge)" and stop here.

1. Which build: the base branch after the merges, or the release environment the user names.
   With `tunnel`, check out `git.base_branch` and rebuild in an appropriate worktree. Check the
   served deployment revision against the intended release SHA before executing. Missing, stale or
   changed deployment evidence holds the release verdict. Keep candidate and release results separate.
2. Count the cases: every test of every `done` item, plus each fixed bug's regression test.
   Check the credit ceiling. Not enough left → run the bug regression tests first, then features in
   backlog order, and list what did not run.
3. Run them once (`cqa-run-and-verify`, section 2). No fix loop here: a failure on the base branch is
   reported, not fixed.
   - AI steps the factory run already set to re-check need no new call (the run folder's `recheck.json` lists them).
   - Put the bug regression tests in the same run as the feature tests, so they run side by side:
     start them together (the plan, then each `execute_test_case`) when `limits.parallel_runs` allows,
     instead of one after the other.

## 2. Scorecard

Write `.contextqa/runs/<run>/scorecard.md` and print it. Build it from system data, not from what
the session said along the way:
- Test results: read them again now (`get_test_case_results` or `get_test_plan_execution_status`
  per result or execution id). Count passed and failed from those answers.
- Credits used: this run's `usage` rows (`cqa-factory`, section 4, step 7). Credits left:
  `get_credit_usage` `action="balance"`, read now. Cost per run: those rows divided by the runs they
  cover. Not the owner → "estimate" from the ledger, and "unknown" for credits left.
- Every number carries its source (result id, ledger rows, balance read at <time>). A number you
  cannot trace to one is written "unknown", never filled in from memory.

One row per item:

| Column | From |
|---|---|
| Item, type, title | the board |
| Spec | number of criteria; vague lines flagged |
| Tests | kept / generated; criteria with no test |
| Run on the build | passed / failed / not run, per criterion |
| Bug | failed before the fix for the reported reason (step and input it created)? passed after? |
| PR impact | impacted count, passed / failed, or "nothing to run" or "skipped" |
| Release check | passed / failed / blocked / skipped / not run, with served release SHA and result IDs |
| Rounds | fix rounds used; test data repairs (from `test-repairs.md`), each with its evidence |
| Time | start to end of the item |
| Credits | estimate from the ledger; real figure from this run's own `usage` rows if the owner could read it (never the org-wide `summary`) |
| Status | done / needs human / skipped, with the reason |
| Evidence | ContextQA result links |

Under the table, answer these for the run as a whole, one line each, from the rows above:
1. Was each spec testable?
2. Did each criterion get a test?
3. Did the tests pass on the real build?
4. Was PR impact run, and what did it find?
5. Did every fixed bug fail before the fix, for the reported reason, and pass after it?
6. What still needs a person?

## 3. What this run does not cover

Always add this section. Name what was not checked, for example:
- stages turned off in `steps`, or skipped (no PR, no tracker, fixed URL);
- kinds of testing the run did not do (performance, security, accessibility, other browsers, mobile)
  unless tests for them ran;
- items stopped by the credit ceiling or the round limit;
- results that are estimates (credits for non-owners);
- tests whose data the run repaired (they passed on repaired data).

## Rules

- Report only what the runs say. A test that did not run is "not run", never "passed".
- For each required criterion, link the case version and expected/observed result on the served build.
  An unexecuted criterion, missing receipt or stale result leaves release evidence incomplete.
  Where the repository requires build, security or other CI checks, list their revision-bound results
  separately. Keep reviewer authorization separate from any automated evidence verdict.
- Never merge, tag, deploy or release. Those are a person's steps.
