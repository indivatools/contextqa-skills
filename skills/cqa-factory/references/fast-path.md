# The fast path (standard testing)

One loop for one item: look → one "go" → test on the old build while you code → review → serve the new build → test → proof.
Read this file, [go-card.md](go-card.md) and [plain-steps.md](plain-steps.md), and no other stage skill, unless a line here names one. The
approval points, credit ceiling and stop rules of `cqa-factory` still apply.

Three things make it fast. Keep to them:
- **Plain steps, not AI steps.** You have the code, so you know the fields, buttons and texts. A plain step takes
  about 2 seconds. The same check took 26 to 39 s with plain steps and 210 to 295 s with an AI step in our runs.
- **Nothing waits in line.** ContextQA runs while you read, code, build and check. Runs that don't change the same
  data go at the same time.
- **Few, long turns.** Every message makes the model read the whole session again. Put independent calls in one
  message, use one long wait instead of many short ones, and never print a long tool answer you don't need.

## 1. Size the item

| Size | When | ContextQA tests | Second-agent review |
|---|---|---|---|
| small | One defect or small change, one screen, up to 4 criteria | 1 case with all criteria in one flow (2 if they need different starting data) | Only when the changed code is used by other screens |
| medium | One new feature, or a change seen on 2 or 3 screens | 2 or 3 cases | Yes |
| large | Several screens, or server and page together, or more than 8 criteria | 3 to `limits.max_tests_per_item` cases | Yes |

Server code, or a flow that calls another service (AI, storage, mail, a queue) → also read
[behind-the-page.md](behind-the-page.md) now: its four checks belong to sections 3, 6, 7 and 9 here.

Changes to who may see or change data, to stored data, or to code many screens share go one size up. The user can
name a size in the prompt. Write the size and the reason in one line.

## 2. Reuse before you create

Read `.contextqa/reuse.json` first. It is this repo's memory: environment id, sign-in, action ids that differ, known
cases per screen, locators that worked. Missing or incomplete → look once, all in one message, then write it:

- `list_environments` with `name`: the id, and that the variables you need exist (base URL, test user, password).
  A password is missing here but exists in another environment of the workspace →
  `manage_environment` `action="copy_variables"` copies it without showing it (an `env_change`: ask). Nowhere → a person enters it once.
- **Sign-in**, first that fits:
  1. `environment.sign_in_case_id` is set → that case is the first prerequisite.
  2. A case `Sign in: <environment name>` exists (`get_test_cases`) → use it.
  3. Neither → create that case once with plain steps (open the page, user, password, button, one text only a
     signed-in user sees), using the environment's variables. Never an AI login.
- **Cases on the same screen**: `search_test_steps` for the page's path or a field's name. A case already checks a
  criterion → run it, don't write it again. One that sets up what you need → copy its locators.
- Look at the app **once** before you write steps: open the page in a local browser if there is one, else read the
  page's code. Note the exact texts and one locator per element. Guessing a message ("Saved successfully" when the app
  says "Saved.") costs a whole run.

## 3. Criteria and the card

Look, write the criteria, show the card ([go-card.md](go-card.md)). Its checks are the criteria in the user's words. Size and existing cases
(sections 1 and 2) are part of the look.

**After the "go", before the first edit: the branch.** `git fetch origin`, then a new branch from the latest `origin/<git.base_branch>`
(`git.sync_with_base` `off`, or no remote → from the local one). Name: the repo's own rule, else `<git.branch_prefix><id>-<short-name>`, lower
case. Never build on the base branch. Uncommitted changes that are not yours → stop and ask.

Then write `specs/<ID>.md` in under a page:
- `AC-1` to `AC-n`: who does what, where, and what they then see. Every "done when" of the request is covered.
- **What else uses this.** Search the code for every caller of what you will change. Each other screen or flow
  that can behave differently gets one `keeps` line ("the old filter still works"). Most defects that get past an agent are here.
- **The second case.** For each criterion: the other state (off as well as on, empty, two items, an existing record as well as
  a new one), after a reload, and as the other kind of user, where the request makes it matter.
- Not in scope, and questions. Risky item → `cqa-factory`, section 5.

A line you cannot check on a screen → say how you check it instead (a unit test), or that it is not checked.

## 4. A bug

1. Write the case from the card: the report's steps, then what the user should see **in the report's own terms**, then every
   other criterion that can go in the same flow. A check that describes your fix ("the panel is hidden") instead of what the
   report asks for proves only that you made your fix.
2. Start it on the **old build** (`execute_test_case`, no wait). Keep the baseline deployment immutable
   while the test runs. Edit in a separate worktree or while serving a fixed artifact. With a watch-mode
   server or an unpinned deployment, wait for the baseline result before making edits.
3. Read the result. It must fail **at the step where the report's symptom shows**. Then serve the fix.

| Old build | Then |
|---|---|
| Fails at the symptom | Right. Keep the result id: this is the "before" |
| Fails earlier | Your test is wrong (a locator, a text, the sign-in). Fix that step, run again |
| Passes | The bug is not reproduced. Compare the test with the report. Still passing → stop: "not reproduced". Don't ship the fix |

4. Serve the new build, run the same case, unchanged. Passes with every step run → fixed.

A ticket in a connected tracker, where ContextQA's own reproduction must be written on the ticket → use `cqa-bug-loop`.

## 5. A feature

1. Build first; the new texts and locators come from your own code. Write the cases from the **criteria**, not from the diff,
   while the app builds.
2. Old build: only for a check that could pass without your change (`keeps` lines, "nothing happens" checks). Start those
   before you serve the new build, while you code. A step that needs a button which does not exist yet proves nothing on the old
   build: skip it and write "new on this build".
3. Local checks and the review (section 8), then serve the build and start all cases together.

## 6. Write a case

`manage_test_case` `action="create"` (`name` = `<ID> <what it checks>`, `environment_id`), then in one message:
`manage_test_step` `action="bulk_create"` with all steps, `manage_test_case` `action="set_prerequisites"` with the sign-in case, and
`action="patch"` with `disable_auto_wait_steps=true` (the sign-in case too). Several cases → each kind of call in one message.
- Steps: the format in [plain-steps.md](plain-steps.md). Addresses start with the environment's URL variable, never a literal
  address: a tunnel's address changes.
- 8 to 25 steps. After an action that saves: check the message, open the page again, check the stored value.
- Each case makes the data it changes, with its own name, or starts by putting it into a known state, so it can run
  twice and next to the others. Two cases that change the same record or setting run one after the other.
- A check no plain action covers (how something looks, a drag, a canvas) → one AI check step for that only, or check it locally
  and say so.
- `steps.tests` generation (`cqa-spec-to-tests`, about 20 credits, 3 to 5 minutes, AI steps) only when the user asks for it or you
  have no access to the app's code.

## 7. Run and wait

- Before each baseline, candidate or guard run, match the build to the expected SHA. A `tunnel`
  needs the commit in `build.txt` and confirmation the tunnel still serves that process or artifact.
  A `preview` needs deployed revision evidence. Confirm the approved workspace, fixture and role,
  and compare the case version, `updated_date` or reviewed snapshot. Hold required checks when the
  binding is missing or stale. Recheck mutable targets after execution.
- Before candidate execution, write the approved contract from the selected checks as described in
  [Verification evidence](verification-evidence.md#write-the-contract-and-receipt).

- Start every case that can run now, in one message, without waiting. Do other work. Then one
  `get_execution_status` with `wait=true`, `timeout=90` for each, in one message.
- `SUCCESS` and `passed_steps` = `total_steps` = the steps you wrote → passed. Don't read its steps again.
  Fewer steps than you wrote, or a step marked as healed → read that step before you count it.
- Failed → `investigate_failure` once, and decide:

| The evidence says | Then |
|---|---|
| The app does the wrong thing | Fix the code. One fix round |
| A locator or text in **your step** does not match what the app rightly shows | Correct that step, and write old value → new value and why in the receipt. Never change what is checked to fit the app |
| Data left from an earlier run | Put the data back or make the case create its own |
| A service the build calls refused or failed (the server log or a failed request says so) | Not the page's fault and not the test's. This build sends or is set up wrong → fix it, one fix round. The service itself or its settings → `blocked`, tell the user with its own words |
| The browser or ContextQA stopped (no result, crashed, 503) | Reconcile first. Retry once alone within scope and budget if no execution started or the first ended in an infrastructure failure. Keep both attempts. An active or unknown execution blocks a retry. See [Infrastructure retries](verification-evidence.md#infrastructure-retries) |

- Server code changed, or a service is called → read the server log for the time of the run, **after a pass too**
  ([behind-the-page.md](behind-the-page.md), section 2). An error in the changed flow means the pass is not proven.
- After a fix, run the failed cases, then the ones that share the changed code. Not everything again.
- **A pass belongs to the build it ran on.** App code changed after it → that pass is void for the cases that reach the changed code: run
  them again on the final commit. The proof page refuses a run of another commit.
- Then the guards ([guards.md](guards.md), section 3).
- At most `limits.fix_rounds`.

## 8. Local checks and review

Follow the repo's rules and `quality` (`cqa-build`, sections 1a and 3, only if you have not read them for this repo in this session).
**Before the new build is served**: commit on the branch, because the reviewer reads only what is committed. Then together: lint, types, the unit
tests of the changed area, and the review (section 1) by `cqa-reviewer` with the spec and the branch name. In our builds the review found most of the real mistakes. Found
after the runs, each one costs a second round; found before, none. Fix them first. While it reads, finish the cases and check the address.
The full unit suite once, after the last fix. Commit the fixes before the final runs, so each run has a commit it belongs to. Then `cqa-build` section 6 for a push or a PR if the options allow it.

## 9. The receipt

Write the candidate contract before execution and the receipt from actual run results as described in
[Verification evidence](verification-evidence.md). Use those same results in the proof page and scorecard.
Ten lines the user can check, in the run folder as `scorecard.md`. Then the proof page ([proof-page.md](proof-page.md)), and in the
chat only the first line, the link to the page and what is not checked.

```
<ID> <title>: DONE | NOT DONE | NEEDS A PERSON
Before: <the symptom, with the run link>            (bug)
After:  <n> of <n> criteria pass for <served SHA>, <run links>
ContextQA caught: <each real problem it found that local checks had not> | nothing
Not checked: <criteria or places without a test> | nothing
Server log: clean | <the error> | not read (<why>)   (server code or another service only)
Kept for next time: <n> test cases (<ids>), run again with no AI: about <seconds> s and <credits> credits
Time <min> min (waiting for ContextQA <min>), credits <real or estimate>, fix rounds <n>
```

"ContextQA caught" is honest: a mistake in your own test is not a catch. Nothing caught is a fine answer.
Take the minutes from the clock (the run folder's name is the start), not from memory.
Save new locators, case ids, the sign-in, and the kept tests as guards to `.contextqa/reuse.json` for the next item.
