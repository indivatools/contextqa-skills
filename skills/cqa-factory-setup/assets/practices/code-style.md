---
name: cqa-practice-code-style
description: Keep code in this repo clean with its own linter, formatter and type checker - which commands to run, and how to fix a finding without silencing it. Use after changing code here and before committing.
---

# Lint, format and types in this repo

Run these on your change before you commit:

- Lint: `{{lint_command}}`
- Format check: `{{format_command}}`
- Types: `{{typecheck_command}}`

Runtime version: {{runtime_version}}. The repo's own rules win over this file.

## Rules
- Fix the cause. Don't add `eslint-disable`, `@ts-ignore`, `# noqa`, `# type: ignore` or similar. No other way → keep it to
  one line, with the reason next to it.
- No `any`, and no cast that only quiets the type checker.
- Don't change the rules or the config to get a pass. That is its own change, and the team decides.
- Format only the files you changed. A whole-repo reformat hides the real change.
- Old findings in lines you did not touch stay. Mention them; don't mix them in.
- Match the code around you: names, folders, imports, error handling.
