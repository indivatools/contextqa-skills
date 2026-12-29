# The proof card

For full testing and the scorecard. A standard item already has its receipt (`receipt.md`): use that as its card.

One small card per item. It says what the coding agent claimed, what the real run showed, and what nobody
checked. It goes in three places: the chat when the item ends, the item's pull request, and the scorecard.

## Before the first ContextQA run of an item

Write one line to `checks.md` in the run folder, and never change it afterwards:

`Agent's claim before the first run: ready <yes|no> | checked with: <unit tests, lint, opened the page, nothing> | commit <sha> | <time>`

`ready` is `yes` when you would hand the item over now. Be honest: this line is the only proof of what a run added.

## The card

Feature or enhancement:

```
**Checked by ContextQA in a real browser** - <item>, commit <short sha>
- Before the change: <n> of <m> tests failed, as they should
- Agent's claim: ready <yes|no>, checked with <...>
- First run on the change: <n> passed, <n> failed (<the failed step in the run's own words>) [run]
- After the fix: the same test passed [run]
- Not checked: <...>
- Cost: <n> runs, <n> minutes, <n> credits (<estimate|real>)
```

Bug: the first line becomes `Before the fix: failed at "<step>", as reported [run]`.

Rules:
- At most 9 lines. Leave out a line that does not apply. `Not checked` always stays.
- Every result is read from the run now (`get_test_case_results`, `get_test_step_results`) and has its link. Never
  write one from memory.
- One card per item, and one comment or section per pull request: update it, don't add another.
- No praise, no advertising, no "hours saved", no count of runs as a headline.
- A pull request on a public repo: no run links, no internal URLs, no customer data, unless the user says so.

## When may it say "found"

Add the line `**Found by the run:** <what was wrong, in the user's words>` only when all four are true:
1. the claim line said `ready yes`;
2. a run then failed on that commit, and the reason was the app (not data, sign-in, the test or ContextQA);
3. the app's code was changed because of it;
4. the same test, with the same checks, then passed.

Else, when everything passed: `Confirmed. Nothing new found.` That is a good result; say it plainly.

Always add what went wrong on the ContextQA side, when it happened: a failure that was not the app's fault, a
blocked test, a run that had to be repeated. A card that hides these is not proof.

## On the scorecard

Under the table: all cards, then one line for the run: `Found by runs: <n>. Confirmed: <n> items. False alarms: <n>.
Blocked tests: <n>.` Zero is written as 0. Never say or suggest what the agent would have missed without
ContextQA: nobody measured that in this run.
