---
name: cqa-build
description: Build one factory item - make the smallest code change that meets its spec on a new branch, run the repo's own checks, make the build reachable at the ContextQA environment URL, get a second-agent review, and push or open a PR only if the options allow. Use as the build stage of cqa-factory, or when the user says "build ABC-200 for the factory" or "implement this spec so ContextQA can test it".
---

# Build stage

Input: `specs/<ID>.md` (or a reproduced bug from `cqa-bug-loop`). Options from
`.contextqa/factory.json`: `git.*`, `environment.*`, `approvals.push_and_pr`.

## 1. Branch

- Start from an up-to-date `git.base_branch`. Never build on the base branch itself.
- Name: `<git.branch_prefix><id>-<short-name>`, lower case.
- Uncommitted changes in the working tree that are not yours → stop and ask.

## 2. Change

- The smallest change that meets every acceptance criterion. No unrelated refactors.
- Follow the repo's own rules: read nearby code and any `AGENTS.md`, `CLAUDE.md` or `CONTRIBUTING.md`.
- For a bug: say which file and line causes it before you change it.

## 3. Check locally

- Run the repo's tests, linter and build. Add or update a unit test when the repo has tests.
- Don't change the data the ContextQA environment tests against: no requests that create, edit or
  delete records there. ContextQA's tests depend on that data.
- Never commit secrets, `.env` files, or local seed data the app rewrites at run time.

## 4. Make the build reachable

ContextQA tests what the environment URL serves. Check `environment.app_url_from`:

- `tunnel`: rebuild or restart the local app so the tunnel serves this branch. Open the URL once and
  check it answers before any test runs.
- `preview`: push the branch (only if `git.push` is true) and wait for its preview URL to answer. Point
  the run at that URL; changing the environment's URL is an `env_change` approval.
- `fixed`: the shared URL does not serve this branch. Say so. Skip `cqa-run-and-verify` for this item
  and rely on PR impact or the release check.

Capture the expected Git SHA and confirm what the preview actually serves using trusted deployment
metadata, an artifact-to-commit mapping, or an approved version endpoint. A responding URL or branch
name alone does not prove the revision. Carry that proof to verification with the environment and
fixture. If the served revision is missing, stale, or permits a concurrent overwrite during the run,
hold candidate verification until the binding is reliable.

Never switch branches or rebuild while a ContextQA run is in progress. It would test a different build.

## 5. Review

Ask a second agent to review the diff against the spec. In Claude Code, use the plugin's `cqa-reviewer`
subagent. In Codex, start a subagent with the same instructions. Without subagents, do the review
yourself in a separate pass. The reviewer answers one of:

- `APPROVE`.
- `CHANGES` with the exact problems → fix them; that counts as a fix round.
- `NEEDS HUMAN` if the diff touches sign-in, who may see or change existing data, money moving without
  confirmation, deleting data the user did not ask to delete, or secrets.

## 6. Commit, push, PR

- Commit on the branch. Message starts with the item id.
- `git.author` set → commit as that identity for this commit only:
  `git -c user.name="<name>" -c user.email="<email>" commit ...`. Never change the repo's git config.
- `git.push` false → stop here; the branch stays local.
- `git.push` true → `approvals.push_and_pr`, then `git push -u origin <branch>`.
- `git.open_pr` true → open a PR against `git.base_branch`. PR body: the request in one line, the
  criteria, what changed, how it was checked, and the ContextQA test ids.
- Never force-push. Never merge.
