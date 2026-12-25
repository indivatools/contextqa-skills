---
name: cqa-practice-git
description: How to use git in this repo - update from the base branch before starting and before pushing, small commits, clear pull requests, no force-push. Use before starting a change, committing, pushing or opening a pull request here.
---

# Git in this repo

Base branch: `{{base_branch}}`. The repo's own rules (`AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`) win over this file.

## Before you start
- `git status`. Changes that are not yours → stop and ask. Never stash, reset or delete them.
- `git fetch origin`, then start a new branch from `origin/{{base_branch}}`. Never work on the base branch.

## While you work
- One topic per branch. Something else to fix → a separate branch, or a note.
- Commit small steps that each make sense alone. Add files by name, not with `git add -A`.
- Follow the repo's commit style: {{commit_style}}.
- Commit hooks run: {{git_hooks}}. A hook fails → fix the cause. Never `--no-verify`.

## Before you push
- `git fetch origin`. Behind the base branch → `git merge origin/{{base_branch}}` and run the checks again.
- In a conflict keep both intents. Not sure what the other side wanted → ask.
- Read your own diff once: `git diff origin/{{base_branch}}...HEAD`. No debug prints, no stray files, no secrets.
- Never force-push a branch other people can see, and never push to `{{base_branch}}`.

## The pull request
- Use the repo's template: {{pr_template}}.
- Say what changed, why, and how it was checked. Say what was not checked.
- Small enough to review in one sitting. Bigger → split it.
- A person reviews and merges.
