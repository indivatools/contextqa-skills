---
name: cqa-practice-security
description: Everyday security for changes in this repo - secrets, new dependencies, input checks and access rules. Use when a change touches user input, sign-in, permissions, dependencies, configuration, logs or calls to other services.
---

# Safe changes in this repo

Secret scan: {{secret_scan}}. The repo's own rules win over this file.

## Secrets
- Never put a password, token or key in code, tests, logs, commits or a pull request. Read it from the
  environment or the secret store.
- You find one in the repo → tell a person. It must be replaced; deleting the line is not enough.

## New dependencies
- First ask: can the repo do this with what it has?
- Check the exact name, who publishes it, when it was last updated, and its known problems.
- A package that runs a script on install needs a person's OK. So does `curl ... | sh`.
- Install with the lockfile, and commit the lockfile change: `{{install_command}}`.

## Input and access
- Check input on the server. A check in the browser is a help for the user, not protection.
- Never remove or loosen a server check to make something work.
- Each new endpoint checks who is calling and what they may see. Not sure → refuse.
- Build database queries with parameters, never by joining text.
- Escape what users typed before you show it.
- Logs and error messages hold no personal data and no secrets.

Changes to sign-in, permissions, payments or deleting data → ask a person before you build.
