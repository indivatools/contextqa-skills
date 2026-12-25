---
name: cqa-practice-coding
description: Everyday coding habits for this repo - understand before changing, keep the change small, reuse what exists, handle errors and slow calls. Use when writing or changing code here.
---

# Coding in this repo

The repo's own rules win over this file.

## Before you write
- Read the code around the change and find who else uses it.
- Search for something that already does it. Reuse or extend it before you add a new one.
- The request is unclear, or there are two fair ways → ask. Don't guess.

## The change
- The smallest change that does the whole job. No unrelated clean-up in the same change.
- Names say what the thing is. Short functions with one job.
- A comment says why, not what. Delete dead code; git remembers it.
- No new setting, flag or library unless the task needs it.
- Changing something others call (an API, an event, a stored format)? Keep the old form working, or change
  every caller together.

## When things go wrong
- Every call to another service has a time limit. Retry only what is safe to do twice.
- Don't swallow errors. Say what failed and what the user can do.
- No network or database call for each item in a loop. Ask for them together.
- Show the loading, empty and error states, not only the good one.

## Before you say it's done
- Run it and look at the result yourself.
- Run the checks: `{{lint_command}}`, `{{typecheck_command}}`, `{{unit_test_command}}`.
- Say what you did not check.
