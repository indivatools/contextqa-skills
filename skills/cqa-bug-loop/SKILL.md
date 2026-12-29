---
name: cqa-bug-loop
description: Take one bug from report to verified fix with ContextQA - reproduce it on the real app before touching code, fix it from the reproduction's evidence, re-run the saved regression test on the fixed build, and update the ticket only if the options allow. Works from a tracker ticket or from a customer's own words. Use for the bug stage of cqa-factory with full testing, or when the user says "reproduce and fix ABC-123", "ship this bug", or pastes a customer bug report.
---

# Bug: reproduce → fix → verify

The reproduction is the spec. Its failed step, expected vs actual, and evidence say what "fixed"
means. Options: `steps.bug_repro`, `steps.build`, `steps.verify`, `tracker.*`,
`approvals.ticket_write`, credit ceiling.

**No need to write on the ticket, and you have the code?** Use `cqa-factory`: it sees the bug fail in a local test, which is quicker. This skill is for reproductions ContextQA
makes from the ticket, for reports you cannot turn into exact steps, and for apps whose code you cannot read.

## 1. Reproduce (before any code change)

**No code change before a verdict.** Reading code is fine; editing is not. The reproduction is slow → work on
another item, or ask the user. "The cause looks clear" is not a verdict. Only the user can skip it
(`steps.bug_repro` `false`, or in the chat): then the scorecard says "not reproduced before the fix".

From the report, first write down:
- **Every input it names**, one line each (values, file types, roles, browsers).
- **Where it happened**: the URL, org, workspace and record. Reproduce there. You can't → use the nearest place
  and say so in the report; a different place can give a different answer.
- **What the reporter expects.** This is the pass rule. It comes from the report, never from the fix you have in
  mind.

Record the expected baseline SHA and how its served build is confirmed before treating a reproduction as
proof. Apply the same rule when reusing a previous result. An observation from an unbound build can help
triage, but record the baseline as `blocked` and do not proceed as though the bug was proved on the
intended build. The user can explicitly choose to proceed without a proven reproduction as above.

The bug is behind the page (server code, late work, another service) → `cqa-factory` `references/behind-the-page.md` first: a service that
refuses this environment looks like the bug, or hides it.

Pick the path by where the bug lives.

**A ticket in a connected tracker** (`tracker.kind` is not `none`):
1. `manage_bug_reproduction` `action="list_by_ticket"` with `ticket_id`. A finished row exists and the
   user did not ask for a fresh run → use it. A row is still `IN_PROGRESS` → wait for it; don't start another.
   No rows for the ticket key → try once with the tracker's internal id for the ticket.
2. Check the credit ceiling (15). The trigger also posts a comment on the ticket, so it is a
   `ticket_write` approval point.
3. `action="trigger"` with `ticket_id`, `source` (`linear`, `jira` or `clickup`) and `confirm=true`.
   It returns no id. That is normal.
4. Poll `list_by_ticket` every `limits.poll_seconds`. An empty list in the first minutes means queued.
   Give up after `limits.run_timeout_minutes`.
5. The row says it waits for approval (the run would delete or change data) → a person comments
   `APPROVE` on the ticket. Tell the user. Never approve it for them.

**Only the customer's words** (an email, a chat, `.contextqa/backlog.md`):
1. Check the credit ceiling (1: it is billed as one web run).
2. `reproduce_from_ticket` with `url` = the environment's app URL and `ticket_text` = one line on how
   to sign in (point to the environment's test user, never paste a password), a blank line, then
   the relevant, approved reproduction details under "Customer report". Mask unrelated customer
   data and credentials before sending the report to the tool.
3. Wait with `get_execution_status` (`wait=true`, `timeout` 90 or less, call again) or `poll_events`.
4. Read the saved case (`get_test_case`). If its steps hold the literal app URL (for example a tunnel
   URL) instead of the environment's URL parameter, a later re-run after the URL changes tests a dead
   site. That is a product gap: report it in the scorecard. The URL is a value, so you may repair it
   to the environment's URL parameter (`cqa-run-and-verify`, section 3b); change nothing else.
5. Note the test user's data the bug touches before the verify (`cqa-factory` `references/stages.md`, section 5): a verify that
   saves a form changes it.

Read the verdict. A "reproduced" label is not proof on its own. Before you go on, read the failed
step (`get_test_step_results` or `investigate_failure` with the result id) and write down:
- the expected baseline revision, the confirmed served revision and the relevant fixture;
- the step that failed and its own words, and the reported symptom it matches;
- the input the reproduction actually created, as the app shows it (the stored text, the screenshot),
  next to what the step typed. An app can rewrite input (a rich-text editor turns `**x**` into bold
  `x`); then the test fails on the rewrite, not on the bug.

| Verdict | Next |
|---|---|
| `REPRODUCED`, and the failed step shows the reported symptom on the input it really created | Go on to the fix |
| `REPRODUCED` or failed, but on another step, or on input the app rewrote in a way the report does not describe | Not reproduced for the reported reason. The input is the cause → one data repair (`cqa-run-and-verify`, section 3b), then reproduce again. Otherwise `needs human`: say what failed instead |
| `NOT_REPRODUCED`, or the test passed | Check that the environment URL is the right app. Still passing → report "not reproduced" and stop |
| `NEEDS_INFO` | Ask the user for exactly what it asked. With their answer: `action="submit_info"` with `analysis_id` = the row's `uploadRequirementId`, `details`, `confirm=true` (15 credits). Never invent the details |
| `INTERNAL_ERROR` | ContextQA's side failed. Report it. Don't retry blindly |

Several inputs in the report → each one is tried. One reproduction can cover them all when its steps do.
Else one run per input, inside the credit ceiling. One that behaves differently is its own finding. List
the inputs that were not tried.

Keep the regression test case id the reproduction saved. Write the verdict and its time to the board, then the cause (file and line) and its time,
and only then change code.

## 2. Fix

Follow `cqa-build`: branch, smallest change, say the cause (file and line) first, local checks,
make the build reachable, review. Fix the behaviour the report describes. Hiding, removing or disabling the
feature is not a fix; only the user can choose that. Never change the data the environment tests against while you check.

## 3. Verify on the fixed build

- Before starting, confirm the candidate binding using `cqa-build` and the approved fixture and case
  reference (version, `updated_date` or reviewed snapshot). A missing confirmed baseline or candidate
  binding means no verified-fix verdict. If the user explicitly skipped reproduction, describe a
  passing candidate as a regression check only. Save candidate evidence via `cqa-factory`
  `references/verification-evidence.md`.
- The verify needs this branch's build at the environment URL. With one tunnel, it waits until the
  other item's run ends; build in a `git worktree` meanwhile (`cqa-factory` `references/stages.md`, section 7).
- `verify_bug_fix` with the regression `test_case_id` (check the credit ceiling first).
  Wait with `get_execution_status`; reconcile any ambiguous start before a second request.
- Passed → the fix works on this build. Failed → read `investigate_failure` and go back to step 2.
  At most `limits.fix_rounds`.
- "Fixed" needs both: it failed on the original code for the reported reason (section 1), and it passes
  here. Failing the same way before and after the fix means the test never saw the bug: `needs human`,
  don't keep changing code.
- Verify every input the reproduction covered. An input from the report that was not verified → the result is
  "fixed for <inputs>, not checked for <inputs>", never just "fixed".
- Before a re-run, make the test's AI steps check again (`cqa-run-and-verify` section 1).

## 4. Close the loop on the ticket (optional)

Only with a tracker, after a person has merged and the fix is deployed where the environment points.

- Re-validation on (`manage_bug_reproduction` `action="get_settings"` → `revalidation`): moving the
  ticket into `tracker.revalidation_status` makes ContextQA re-check it and write the result on the
  ticket. Moving it is a `ticket_write` approval point. Without a tracker tool, ask the user to move it.
- Nothing new after about 10 minutes → the status change did not reach ContextQA. Offer
  `verify_bug_fix` instead, and report it as "regression test passed", not as the ticket's verdict.
- Never mark the ticket done yourself unless the user asks.

## Report

This line first, times from the run's records, never from memory:
`Times: verdict <hh:mm> → cause named <hh:mm> → first code change <hh:mm> → verified <hh:mm>`
A code change before the verdict is said here in plain words. Then the result ids. The inputs from the report: reproduced, verified, not tried. Where it was reproduced. The
failed step before the fix and the input the reproduction created. The PR link if one exists, the
regression test id, credits used.
