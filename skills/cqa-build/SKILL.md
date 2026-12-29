---
name: cqa-build
description: Build one factory item - make the smallest code change that meets its spec on a new branch, run the repo's own checks, make the build reachable at the ContextQA environment URL, get a second-agent review, and push or open a PR only if the options allow. Use as the build stage of cqa-factory with full testing, or when the user says "build ABC-200 for the factory" or "implement this spec so ContextQA can test it".
---

# Build stage

One normal item in standard testing → `cqa-factory` has everything on its own page. This skill is for the stage path and for building without the rest of the factory.

Input: `specs/<ID>.md` (or a reproduced bug from `cqa-bug-loop`). No spec file yet → write the criteria first
(`cqa-spec-to-tests`, section 2). Outside a factory run, make a run folder like the factory's
(`.contextqa/runs/<YYYYMMDD-HHMM>/`). Commit neither the spec nor the run folder unless the repo already keeps
them. Options from
`.contextqa/factory.json`: `git.*`, `project.*`, `quality.*`, `practices.*`, `environment.*`,
`approvals.push_and_pr`.

## 1. Branch

- `git fetch origin`, then start from the latest `origin/<git.base_branch>` (`git.sync_with_base` `off`, or a repo with no
  remote → from the local one). Never build on the base branch itself.
- Name: `<git.branch_prefix><id>-<short-name>`, lower case. The repo's own branch rule wins, for example `fix/`
  for a bug.
- Uncommitted changes in the working tree that are not yours → stop and ask.

## 1a. The repo's own tools

- **Version.** Read what the repo asks for (`cqa-factory-setup`, section 2a) and run every install, build
  and test command on that version. It is not installed, or the files disagree → ask; unattended →
  `needs human`. Never use "latest", and never change the repo's version files to fit the machine.
- **Install** from the lockfile (`project.install`). Never delete or rebuild a lockfile to make it pass.
- **Rules.** Read `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, the repo's own skills, and each practice skill in
  `practices.installed`. Two that disagree → the repo's own rules win. A rule that a person must
  OK something first (a commit, a long test run) → ask once, at the start.
- **Starting point.** Run the `required` checks once before the change and note what already fails.

## 2. Change

- The smallest change that meets every acceptance criterion. No unrelated refactors.
- Read nearby code and follow it.
- A choice between two sound designs → `approvals.design_decisions`: `ask` → one question with your recommendation; `auto` → take that one and write "Decided: <this> over <that>, because
  <why>" in the run folder and the PR body. Limits: `cqa-factory` `references/options.md`, "Choices while building".
- For a bug: no code change until the reproduction has a verdict (`cqa-bug-loop`, section 1). Then say
  which file and line causes it, and only then change it.
- Never remove or loosen a check the server does on its input or on who is calling, to make something work.
  The item seems to need it → `needs human` (`cqa-factory` `references/stages.md`, section 4).
- A new dependency: only when the repo has nothing for the job. A package that runs a script on install, or a
  script from the internet, needs a person's OK first.

## 3. Check locally

- **Get up to date** (`git.sync_with_base` `start_and_push`): commit your change on the branch, `git fetch
  origin`, and merge `origin/<git.base_branch>` into the branch when it is behind. Do this before the item's final ContextQA
  run, so the tested build is the one you push. Never rebase or force-push a pushed branch.
- **Run the checks** in `quality`: `required` ones must pass, `advise` ones are reported, `off` ones are
  skipped. No `quality` group → the repo's tests, linter and build. Only new problems count against the
  item; the ones from the starting point do not. A check that rewrites files runs only on files you changed.
- **Sonar's rules, before the commit** (`quality.sonar` not `off`): run `sonar-local.cjs` on the changed files (`cqa-factory-setup`, `references/project-checks.md`, "Sonar"). Fix what is
  new. `could not check` is not a pass.
- **The areas the change touches** (`coverage`): APIs, database, services, logs, late work. How, and what each value means: `cqa-factory` `references/behind-the-page.md`. Write one line
  per area to `checks.md`.
- Fix the cause. Never silence a finding, change a check's rules, skip a commit hook (`--no-verify`) or
  loosen a test to get a pass.
- Add or update a unit test when the repo has tests. `quality.unit_tests` `required` → one for each criterion
  that changes code, and see it fail without the change.
- Write each check's command, result and commit to `checks.md` in the run folder, for the scorecard.
- A `required` check that fails, hangs or crashes for no clear reason: run the failing part once alone, then the
  whole check once more. Passes → `passed`, and note what was not stable. Else it is `failed`, or `blocked`
  when it never finishes. Never decide "it is only flaky" without the second full run.
- After each fix round, run them again.
- Don't change the data the ContextQA environment tests against: no requests that create, edit or
  delete records there. ContextQA's tests depend on that data.
- Never commit secrets, `.env` files, or local seed data the app rewrites at run time.

## 4. Make the build reachable

ContextQA tests what the environment URL serves. Check `environment.app_url_from`:

- `tunnel`: rebuild or restart the local app so the tunnel serves this branch. Open the URL once and
  check it answers before any test runs.
- `preview`: push the branch (only if the user's "go" was for a card that names this push, or `git.push` is true and `approvals.push_and_pr` is `auto`) and wait for its preview URL to answer. Point
  the run at that URL; changing the environment's URL is an `env_change` approval.
- `fixed`: the shared URL does not serve this branch. Say so. Skip `cqa-run-and-verify` for this item
  and rely on PR impact or the release check.

**Live marker.** While the old build is still served, choose how the release check will see the new one, and write it to the run folder (`live.json`): the address that answers with
the commit, when the app has one; else an address and a short text that only the new build gives. Open it on the old build first: the text must not be there. An address that merely answers `200`
proves nothing: many apps answer that for every path.

Write the commit you built from (`git rev-parse HEAD`) to the run folder (`build.txt`, one line per
item: item, branch, commit, time). `cqa-run-and-verify` checks it before every round.

For a `tunnel`, the commit in `build.txt` plus confirming the tunnel still points to the process or
artifact built from that commit is sufficient; local builds do not need deployment metadata. Keep the
process and artifact stable for the run. For a `preview`, confirm the served SHA using trusted
deployment metadata, an artifact-to-commit mapping, or an approved version endpoint. A responding URL
or branch name alone does not prove the revision. Pass the binding, environment and fixture to
verification. Hold candidate verification if you cannot establish the binding.

Never switch branches or rebuild while a ContextQA run is in progress. It would test a different build.

## 5. Review

**Medium and large items, once** (sizes: `cqa-factory`, section 0), before the new build is served and tested: a mistake found here costs no second test round.
Commit on the branch first (section 6, the first two points): the reviewer reads only what is committed. Fixes get their own commit.
The fixes are checked by tests, not by a second review. Before the review, try to break the change yourself (`cqa-factory`, section 4).
Ask a second agent to review the diff against the spec. In Claude Code, use the plugin's `cqa-reviewer`
subagent. In Codex, start a subagent with the same instructions. Without subagents, do the review
yourself in a separate pass. The reviewer answers one of:

- `APPROVE`.
- `CHANGES` with the exact problems → fix them; that counts as a fix round.
- `NEEDS HUMAN` if the diff touches sign-in, who may see or change existing data, money moving without
  confirmation, deleting data the user did not ask to delete, secrets, a server check removed or loosened,
  or unreviewed code from outside that runs on install.

## 6. Commit, push, PR

- Commit on the branch, in the repo's own commit style (its commitlint config, or the last commits). The
  message names the item id.
- `git.author` set → commit as that identity for this commit only:
  `git -c user.name="<name>" -c user.email="<email>" commit ...`. Never change the repo's git config.
- `git.push` false → stop here; the branch stays local.
- `git.push` true → `approvals.push_and_pr`, then `git push -u origin <branch>`.
- `git.open_pr` true → open a PR against `git.base_branch`, on the repo's PR template when it has one. PR
  body: the request in one line, the criteria, what changed, how it was checked, and the item's proof card
  (`cqa-release-scorecard` `references/proof-card.md`). The runs come after the PR (with `preview`) → add the
  card when they are done.
- The base branch moved after the item's last run → say in the PR how many commits. Merge it again only on a
  conflict; then the checks and the item's ContextQA tests run again, inside the credit ceiling.
- **Sonar on the PR** (`quality.sonar` not `off`): the real result, with coverage and duplication, needs the PR. PR open → wait for its check, read it
  (`gh pr checks <number>`), and fix the new issues as a fix round. No PR and it is `required` → ask: "Sonar can
  only check this in a pull request. Open one?" Never open one for it by yourself. No answer, or no result to
  read → `blocked`. No PR and it is `advise` → "pull request result not read: no pull request", next to the result of the local rules.
- Never force-push. Never merge.
