---
name: cqa-pr-impact-loop
description: For a pull request, have ContextQA find the existing tests the change could break, run them on the PR's own build, bring pass or fail per test and the failure evidence back here, and fix real failures in a capped loop. Treats "0 impacted" as "nothing to run", never as "safe". Use as the PR impact stage of cqa-factory, or when the user says "run impact on PR 45", "what does my PR break", or "test this PR with ContextQA".
---

# PR impact loop

ContextQA reads the PR's diff, picks the existing tests it puts at risk, runs them and reports per
test. The served `cqa-pr-impact` skill (`get_contextqa_skill(name="cqa-pr-impact")`) covers the
pipeline in depth (enrolment, review items, settings).
This skill is the factory stage. Options: `steps.pr_impact`, `limits.*`, credit ceiling,
`environment.*`.

## 1. Which PR and which repo

- PR number from the user, or from `gh pr view --json number,url,headRefName,headRefOid,baseRefName`.
- Repo from `git remote get-url origin` → `owner/name`.
- `manage_pr_impact` `action="list_repos"` → the entry with that name → `repo_id`. The list shows only the current workspace on newer servers.
  Not in it → look in the other workspaces before you say "not enrolled": `list_workspaces` (every page), then `list_repos` with each `workspace_version_id` (reading only; don't switch the workspace).
- **Enrolled in another workspace** (found there, or its `workspaceVersionId` is not the one of `get_current_workspace`) → the stored analysis looks only at that workspace's tests, so it says nothing
  about the factory's. Tell the user in one line: "This repository is enrolled in workspace <X>, and the factory's tests are in <Y>. The stored analysis can't see them." Then use section 2b, and don't
  `trigger` or `run` the stored one. Moving the repository to another workspace is the user's own choice in ContextQA: say that it exists, never do it.
- The entry names no workspace and you can't find out → section 2b, and say that you couldn't tell.
- Not listed anywhere, or not enabled → section 2b. Never enable a repository yourself: it starts a paid code analysis and some plans allow only one enabled repository.
- No PR yet (`git.open_pr` false) → this stage is `skipped`. Say so.

## 2. Analyse

1. Opening or pushing to the PR already starts an analysis through the webhook (row appears ~5-10 s later).
   `action="find_by_pr"` with `repo_id` and `pr_number`; on "No analysis" wait 15 s and retry, up to 2 min.
2. Still none after 2 min → `action="trigger"` once (202, often no id), then `find_by_pr` again → `analysis_id`.
   Never trigger first: a trigger on top of the webhook's analysis is a second charge. Check the
   approved scope and credit ceiling before a manual trigger. If a start is ambiguous, reconcile
   the stored analysis for this PR and head rather than starting another.
3. Poll `action="get_analysis"` every `limits.poll_seconds` until `lifecycle` is `COMPLETED`, `FAILED`,
   `TIMED_OUT` or `SKIPPED`. Stop on `lifecycle`, not `status`: a skipped analysis still says
   `status: COMPLETED`.
4. `SKIPPED` or `FAILED` → report the reason and stop.

## 2b. Fallback: repository not enrolled, or enrolled in another workspace

1. `analyze_impact` with the PR's title, a one-line description, and the diff (`git diff <base>...<branch>`).
   It answers in 16 s to 2 minutes, 0 credits. If it answers with a `job_id` instead, wait with `get_job`
   (where the server has it) or `poll_events` (`mcp_job.finished`).
2. It stores no analysis and has no `run` action. Before using `execute_test_case` per case
   (1 credit each), verify the served revision in section 4 and check scope and credit limits.
3. Before each run, check the case can run in the chosen environment: every `*|name|` in its steps
   and prerequisites is a parameter of that environment (`list_environment_variables`). A missing one
   fails in about 3 s and is still billed. List those cases as "cannot run here", don't run them.
4. Run the picked cases on the PR's own build (section 4, the first point). Report it as "ad-hoc impact (repository not enrolled)" or "ad-hoc impact (repository enrolled in another workspace)", never as the stored PR impact, and list the
   tests you know the change touches that it did not pick (for a bug: its own regression test).

## 3. Read the summary, not the raw payload

- Impacted tests, tests it suggests creating or updating, and its reasoning in one or two lines.
- `preflight: null` means not checked. It is not clean.
- Preflight findings such as a fixed URL in a step mean a green run proves nothing for that test. List them.
- 0 impacted tests means nothing to run. Say "nothing to run", never "safe".
- **0 tests searched is not 0 impacted.** `partialReasons` has `NO_CASES_SEARCHED`, or the text says "No existing test cases checked" → nothing was compared. Write "not checked: no tests were
  searched" with the likely reason (another workspace, a tag scope that matches nothing, an empty workspace), and use section 2b when this workspace does have tests.
- A capped or cut-short result (the analysis or the run covered only part of the change, a limit or
  page cap was hit, or the run stopped early) is **partial**. Say "partial: <n> of <m>" and what was
  left out. Never read it as "0 impacted" or as the full answer; the scorecard marks the impacted
  tests it did not run as `blocked`.
- Suggested new or updated tests are review items. Approving them changes the team's suite: that is a
  person's call. List them; don't approve them.

## 4. Run on the PR's own code

- The run tests what the chosen environment's URL serves. Use the environment that serves this PR's
  branch (a preview, or this machine's build through the tunnel). Match the deployed SHA with the
  PR's current head before starting or accepting a prior run. Reuse prior analysis only if it belongs
  to that head. When using a mutable shared target, recheck after execution. A missing or stale
  binding holds PR verification, including when a fixed site serves a different revision.
- Count the impacted cases and check the credit ceiling (the analysis itself was 10).
- `action="run"` with `analysis_id` and `environment_id`. Then poll `get_analysis` until the run block
  (`prImpact.postMergeRun`; the key has this name even before merge) is `COMPLETED`, or
  `FAILED_TO_START` (an infrastructure problem: report it, it is not a red build).
- Results: `passed`, `failed`, and `caseResults[]` with `name`, `result`, `testCaseId`, `testCaseResultId`.
  `COMPLETED` with 0 passed and 0 failed means nothing ran.

The impacted list is a prediction. The item's own tests, and the regression test of a bug this PR fixes, always
count, also when the analysis leaves them out. They have not run on this commit → run them too
(`cqa-run-and-verify`). Before you pass on a suggested new test, search the existing ones
(`get_test_cases`): it may already be there.

## 5. Failures

For each failed case: `investigate_failure` with its `testCaseResultId`. Then decide:

- Caused by this PR → fix the code, run the repo's checks, push to the same branch (if `git.push`), go back to step 2.
- The PR changed the behaviour on purpose and the test is now out of date → say so, list it as a
  suggested update. Don't change what the test checks.
- The test failed on its data (a value it typed or picked, a variable) → `cqa-run-and-verify`, section 3b.
- Environment or ContextQA side → see `cqa-run-and-verify` section 3.

At most `limits.fix_rounds`. Still red → `needs human` with the evidence.

## 6. Done

Summarize impacted cases that actually ran on this PR’s verified revision. Report required direct
acceptance checks separately. Impact analysis, zero cases, and an incomplete or stale result do not
clear the merge criteria. A person reviews the evidence and merges under existing repository policy.

## Notes

- In Codex, `manage_pr_impact` is marked as a tool that changes data, so Codex may ask before each
  call, including the polls. Poll less often there (every 2 to 3 minutes).
- PR impact settings are org-wide. Never change them from this skill.
