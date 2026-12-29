---
name: cqa-release-scorecard
description: Finish a factory run - re-run every finished item's ContextQA tests once on the base branch or release environment, then write a scorecard that opens with a GO / NO-GO recommendation and has one row per item (spec, tests, runs, full-mode phases, PR impact, regression, rounds, time, credits, status) with evidence links and an honest list of what was not covered. Use as the last stage of cqa-factory, or when the user says "release check", "scorecard", "are we ready to release", or "summarise the factory run".
---

# Release check and scorecard

A person decides to release. This skill gives them the evidence and a recommendation. Options:
`steps.scorecard`, `environment.*`, `testing.*`, `release.*`, credit ceiling.

## 1. Release check

The release check runs on merged code, and a person merges. So it is a **separate invocation**:
the user runs this skill after merging, naming the factory run (`.contextqa/runs/<run>/`). Called at
the end of a factory run with nothing merged → write the scorecard with "Release check: not run yet
(waiting for the merge)" and stop here.

1. Which build: the base branch after the merges, or the release environment the user names.
   With `tunnel`, check out `git.base_branch` and rebuild in an appropriate worktree. Check the
   served deployment revision against the intended release SHA before executing. Missing, stale or
   changed deployment evidence holds the release verdict. Keep candidate and release results separate.
   **Merged is not live.** Wait for it with `scripts/wait-live.cjs` (section 1a) before the first run.
2. A standard item's commit and case ids are in `receipt.md` in the run folder. Read it, and never change it: it is
   about the candidate, this check is about the release. Count the cases: every test of every `done` item (`ready` in a list run, with its case ids on the
   "Ready" lines and on the board in `backlog.md`), plus each fixed bug's regression test. In full
   mode, the phase cases too, each on the browser or screen size it ran on in the factory run.
   Check the credit ceiling. Not enough left → run the bug regression tests first, then features in
   backlog order, and list what did not run.
3. Run them once (`cqa-run-and-verify`, section 2). No fix loop here: a failure on the base branch is
   reported, not fixed.
   - **A case with a database step** does not run where the release environment is production: `blocked: database step, not run on production`. On another environment, first check that the step's
     `environmentId` and connection belong to the environment under test: another database gives a wrong answer.
   - AI steps the factory run already set to re-check need no new call (the run folder's `recheck.json` lists them).
   - Put the bug regression tests in the same run as the feature tests, so they run side by side:
     start them together (the plan, then each `execute_test_case`) when `limits.parallel_runs` allows,
     instead of one after the other.

## 1a. Is the merged build live?

Running the tests on the old build gives a wrong answer that looks right. So:

1. For each item write one entry to `<run folder>/live-items.json`: `item`, `url`, and `commit` or `text`.
   - `commit`: the **merge commit**, not the branch's. Teams that squash get a new one: `gh pr view <number> --json mergeCommit`. The full SHA. Best with `release.ready_probe` or an address that answers with
     the version of the running build and nothing else.
   - `release.ready_probe` is a command, not an address → the script can't use it: run it yourself, at the same interval and time limit. It must ask the **running environment**. Never git, the pull request or the
     pipeline: they say what was merged, not what is served.
   - `text`: from the item's `live.json` or the live marker in its run folder. None there → choose one now from the diff: a text or an answer that only the new build gives. Never "the page opens".
2. Start it in the background, and go on when it ends:
   `node <this skill's folder>/scripts/wait-live.cjs <run folder>/live-items.json --interval-minutes <release.ready_interval_minutes> --timeout-minutes <release.ready_timeout_minutes>`.
   It only looks, never signs in, and prints when each item went live. `release.start_when_live` `ask` → tell the user when it is live and wait for the "go"; `auto` → start, within the credit limits.
3. Not live in time → "merged build not live on <environment> after <time>: <what it serves>". No tests are run, and every required test is `blocked`.
   A sign-in in front of the address, or a text that only shows after a click → open it in the browser with the test user instead, and say that you looked by hand.
4. Items that went live at different times get their own time in the scorecard. A deployment that changes during the run → look again after it; another build → the results are void.

## 2. Scorecard

Write `.contextqa/runs/<run>/scorecard.md` and print it. Build it from system data, not from what
the session said along the way:
- Test results: read them again now (`get_test_case_results` or `get_test_plan_execution_status`
  per result or execution id). Count passed and failed from those answers.
- Credits used: this run's `usage` rows (`cqa-factory` `references/stages.md`, section 3). Credits left:
  `get_credit_usage` `action="balance"`, read now. Cost per run: those rows divided by the runs they
  cover. Not the owner → "estimate" from the ledger, and "unknown" for credits left.
- Every number carries its source (result id, ledger rows, balance read at <time>). A number you
  cannot trace to one is written "unknown", never filled in from memory.

### Did the tests stay the same?

Read each test again (`get_test_case`) and compare it with `tests-approved.json`, step by step. Also look at the
repo's own tests in the item's diff: a test deleted, skipped or made weaker.

| Difference | Then |
|---|---|
| None | "Tests unchanged since they were approved" |
| A data repair listed in `test-repairs.md`, or the re-check setting on AI steps | Name it. The test counts |
| The run saved what an AI step did, and the step's instruction is the same | Name it. The test counts |
| Anything else: a check changed, a step gone, a repo test made weaker | The test is `blocked: changed after approval`, and the change is shown. A person can approve it |

No `tests-approved.json` (standard testing, or an older run) → "not compared", but still look at the diff.

### The proof cards

One card per item, from [references/proof-card.md](references/proof-card.md): what the agent claimed, what the
runs showed before and after, and what was not checked. Put them under the table.

### The recommendation line

The first line of the scorecard, before the table:

- `**Recommendation: GO.** Every required test passed on <the branch builds | the merged build>
  (<passed> of <required>). A person still reviews, decides and merges.`
- `**Recommendation: NO-GO.** <how many required tests failed and how many were blocked, then each
  one with its item, criterion and phase>. A person still reviews, decides and merges.` When none
  failed and some were blocked, say it plainly: "No test failed; <n> required tests were blocked
  (<reason>)."

The second line names the testing mode in force and where it came from (file or prompt), and the
phases, for example `Testing: full (from the prompt): wrong input, other browsers, screen sizes, API.`

Which tests are required, the five statuses, and when the answer is NO-GO: the `cqa-factory` skill's
`references/testing-modes.md`, "Required tests and the recommendation". In short: every test, phase
and item gets one status, `passed`, `failed`, `blocked`, `excluded` or `not applicable`, with a run
link or a reason. GO only when every required test is `passed` on the confirmed build under test,
every criterion has a test and no item stopped. Any required test `failed` or `blocked` (environment
gap, credit ceiling, round limit, a full-mode phase that could not run, an unconfirmed build) →
NO-GO. The same for a check set to `required` in `quality`. `excluded`, `not applicable` and `advise` do not
count.

Count from the results read now, not from the session. No percentage, no score. Before the merge the
line is about the branch builds; after the release check, about the merged build (a release-check
failure makes it NO-GO).

One row per item:

| Column | From |
|---|---|
| Item, type, title | the board, or the item's receipt |
| Spec | number of criteria; vague lines flagged |
| Tests | kept / generated; criteria with no test; how many failed on the old code, as they should; unchanged since approval, or what changed |
| Run on the build | the build's commit; per criterion: passed / failed / blocked, with run link or reason |
| Full-mode phases | per phase: passed / failed / blocked / excluded / not applicable, with browser or screen size and run link or reason. Standard mode: `excluded (standard mode)` |
| Checks | per check in `quality`: passed / failed / blocked / excluded, with the command and commit (from `checks.md`), or the PR link for Sonar. New problems only; name the old ones on the base branch in one line. `advise` results are shown and do not count |
| Bug | failed before the fix for the reported reason (step and input it created)? passed after? Which inputs from the report were not tried. The times: verdict, cause named, first code change. A code change before the verdict is said in plain words |
| Areas | screens, APIs, database, services, logs, late work: ok / not touched / not checked (why) / off (setting) |
| Decisions | choices the agent made by itself (`approvals.design_decisions` `auto`): "<this> over <that>, because <why>", or none |
| PR impact | impacted count, passed / failed / blocked; "nothing to run"; "not checked" when no tests were searched; "excluded" when off. A capped or cut-short result is "partial (<n> of <m> analysed or run)", never "0 impacted" or "safe" |
| Release check | passed / failed / blocked, or "not run yet" before the merge, with served release SHA, when it went live, and result IDs |
| Rounds | fix rounds used; test data repairs (from `test-repairs.md`), each with its evidence |
| Time | start to end of the item |
| Credits | "<n>, read from ContextQA": the sum of this run's own `usage` rows (never the org-wide `summary`). They can't be read → "about <n>, estimate" from the ledger. Never mix the two in one number |
| Status | done / needs human / skipped, with the reason |
| Recommendation | GO or NO-GO for this item, with the reason |
| Evidence | ContextQA result links |

Under the table, list the **blocked** required tests on their own (test, phase, reason), apart from
the failed ones. Then answer these for the run as a whole, one line each, from the rows above:
1. Was each spec testable?
2. Did each criterion get a test?
3. Did the tests pass on the real build?
4. Was PR impact run, and what did it find?
5. Did every fixed bug fail before the fix, for the reported reason, and pass after it?
6. What still needs a person?

## 3. What this run does not cover

Always add this section. Name what was not checked, for example:
- stages turned off in `steps`, or skipped (no PR, no tracker, fixed URL);
- in standard mode: the full-mode phases (wrong input and edge cases, other browsers, phone and
  tablet screen sizes, API checks), and that a run "with full testing" adds them;
- in full mode: phases dropped for this run, or not applicable to an item, each with the reason;
- always, because ContextQA's MCP server cannot run them: accessibility, page speed and performance,
  load, security (OWASP Top 10), real phones and native mobile apps (the list and
  reasons are in `references/testing-modes.md` of the `cqa-factory` skill);
- checks the repo does not have, or set to `off` or `advise`;
- areas that were touched and not checked (database, services, logs, late work), each with the reason, and the ones the user switched off;
- inputs from a bug report that were not tried, and a bug reproduced in another place than reported;
- items stopped by the credit ceiling or the round limit;
- results that are estimates (credits for non-owners);
- tests whose data the run repaired (they passed on repaired data).

## Rules

- Report only what the runs say. A test that did not run is `blocked` (required) or `excluded` /
  `not applicable` (not required), never `passed`.
- Never merge, tag, deploy or release. Those are a person's steps, whatever the recommendation says.
- Never write GO when a required test is unknown, missing or blocked.
- Before replay, write a separate release contract and afterwards a release receipt, as described in
  `cqa-factory` `references/verification-evidence.md`. Leave candidate files intact.
- For each required criterion, link the case reference and expected/observed result on the served build.
  An unexecuted criterion, missing receipt or stale result leaves release evidence incomplete.
  Where the repository requires build, security or other CI checks, list their revision-bound results
  separately. Keep reviewer authorization separate from any automated evidence verdict.
