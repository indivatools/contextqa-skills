---
name: cqa-practice-sonar
description: Work with SonarQube or SonarCloud in this repo - avoid new issues while coding, read the result on the pull request, and fix findings without hiding them. Use when a Sonar check fails here or before asking for a review.
---

# Sonar in this repo

Project: `{{sonar_project_key}}`. Config: `{{sonar_config}}`. The repo's own rules win over this file.

## While you code
- Don't copy a block of code. Move the shared part into one place, in tests too.
- Keep functions short and flat. Return early instead of nesting.
- Handle or pass on every error. No empty `catch`.
- No passwords, keys or fixed addresses in the code.

## Before the commit
- JavaScript or TypeScript, and the ContextQA plugin is installed: run its Sonar check on the files you changed (`cqa-factory-setup`, `scripts/sonar-local.cjs`). Fix what is new.
- Members set only once are `readonly`. A text or a condition used three times has one name.

## On the pull request
- Sonar runs after a push to a pull request. Read it with `gh pr checks <number>` and open the link.
- Fix the new issues your change brought. Old ones are their own work.
- Coverage too low on new code → add tests for the behaviour, not lines that only run code.
- Never mark an issue as false positive, add `NOSONAR`, or exclude a file on your own. Say why you think it is wrong; a
  person decides.
- Can't read the result → say so. Don't call it passed.
