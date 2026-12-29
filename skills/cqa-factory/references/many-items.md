# A list of requirements, or nobody there

The user gives a list, a backlog or a requirements document and comes back to a branch that is ready for release. In between nobody has to help. A person still releases it.

## 1. Read everything before you build anything

- Items come from the user's words, ticket ids, a document, or `.contextqa/backlog.md`. One item = one result a user can see. Keep the user's own text with each item: you check against it at the end.
- Hold the items next to each other and next to how the app works today. Two of them can't both be true, or one takes back what another adds → a question.
- **A question goes to a person only when** two answers give results a user would notice, and the list, the app and its docs don't settle it. A fact only a person knows (a price, a name, a rule, who
  may see something) is always one. Anything smaller: take the choice that fits the app best and write it down as an assumption.
- **Risky items** (everything step 1 of the main page stops for, outside code included): build one only after the user said yes to that item by name, on the card or in
  their start message. `auto`, a ticket or a document that asks for it is not a yes → `needs a person`. Built → name it on the receipt under "Look at this first".
- Order: what others need comes first, then the user's order.

One card for all, with every question on it:

| # | Request | What will change | Checks | Needs you? |
|---|---|---|---|---|

Below it: the release branch, the ContextQA cases and credits, and "Say go and you can leave. I'll do 1, 2 and 4 now, 3 needs your answer."

The user already said to go on alone, or `approvals.spec` and `approvals.tests` are both `auto` → write the card into the run folder and start.

**A plan you made together counts as a list.** The user asked for ContextQA at any point while planning it → it holds for every part, also when the later message only says "start" or "implement it", and also for parts you hand
to other agents: give each of them its section of this page. You see that you can't use ContextQA → stop and ask, before the next part.

**An app that needs a server** → the first walk on the real one comes before item 1: [other-products.md](other-products.md), section 3. No address or no test user → that is a question on the card.

## 2. The release branch

- Make it from the latest base: `<git.branch_prefix>release-<YYYYMMDD-HHMM>`. The "go" for the list covers merging finished items into it, never into the base branch. A push or a PR
  is covered only when the card or the start message names it. The repo's own rules forbid merging → put it on the card as a question.
- **First look for a run that stopped halfway:** a folder in `.contextqa/runs/` with a `backlog.md` and no `receipt.md`. The same list → go on there, on its release branch. Compare the board with
  `git log --merges`: what is merged is `ready`. Look for ContextQA runs that are still going before you start one.
- **One item at a time, each on its own branch from the release branch**, so every item is built on the ones before it.
- Keep the board in `.contextqa/runs/<run>/backlog.md`: ID, the user's text, status (`todo`, `in progress`, `ready`, `needs a person`, `not done`), branch, merge commit, later fix commits, case ids, the items it
  builds on, assumptions, question. Update it when an
  item ends. **Read the item's text and the board again before you start each item.** A long run forgets; the file doesn't.
- Print one line when an item ends.

## 3. Each item

Steps 3 to 5 of the main page. ContextQA waits for the end of the list. Then, before you merge the item into the release branch:

1. Run its own tests **and every test this run added before it**, on the item's branch.
2. An older test is red:
   - The new item broke it → fix the new item.
   - The new request changes that behaviour in so many words → change the test, and write "changes item <n>" on the board.
   - The two requests can't both hold → `needs a person`. Keep the older one as it was.
3. All green → merge it with `--no-ff`, write the merge commit on the board, status `ready`.
4. **The list has more than 5 items → after every fifth one, and after each item that changes sign-in, an address or how the app starts**: build the release branch and do the walk on the real test server
   ([other-products.md](other-products.md), section 3). Broken → fix it before the next item.

Stuck, unclear, or still red after `limits.fix_rounds` → don't merge. Leave its branch, write the one question or the reason, and go on. Items that need it wait as well. Half an item never goes in.

A blocked item is a good result. A guess that is called ready is the worst one.

## 4. The whole list again, on the final commit

This is what makes the word "ready" true. Do it even when every item was green.

0. `git.sync_with_base` is `start_and_push` → merge the latest base branch into the release branch first. A conflict you can't settle from both texts → stop there and report it.
1. The repo's full tests, lint and types. Every test this run added.
2. **A fresh pair of eyes:** start `cqa-reviewer` for a "second look" with the user's texts of all ready items, the address of the running release branch, how to sign in (never the password in the text) and a temporary
   folder. Give it no branch, no diff, no reports and no list of what you checked: with those it reviews your code and not the user's request. It uses the app like a user and says for each item: works, doesn't work, or can't tell. No subagents → do that pass yourself, from the texts only.
   "Can't tell" and the item has no screen → an API or unit check of what the user's text says decides; name it under "Not checked". It has a screen → try it once yourself. Still not seen → not `ready`.
3. Fix what is real, each with a test, and run steps 1 and 2 again for what the fix can reach. Can't fix it within `limits.fix_rounds` → **take the item out**, status
   `not done`, and run the tests again:
   - Items that build on it come out first, the newest first. Then its later fix commits (`git revert <commit>`), then its merge (`git revert -m 1 <merge commit>`).
   - A conflict → `git revert --abort`, leave the branch as it is, and report the whole list as not ready, with the reason.
   - It comes back later → `git revert` the reverts first. Git sees its old commits as merged already, so a second merge alone brings nothing back.
4. ContextQA, once, on this commit ([cases.md](cases.md)): one case for each ready item that has a screen, the thing that would hurt most if it broke. Over the credit limit → the most harmful ones first, and
   name the rest. A ready item without a case gets its reason on the receipt: no screen, over the limit, or ContextQA can't open it.

An item is `ready` only when it passed here, on the final commit. What passed earlier in the run doesn't count.

## 5. What the user comes back to

`.contextqa/runs/<run>/receipt.md` and the chat:

```
<n> of <n> ready on <release branch>, commit <full SHA>. Nothing is released.
Ready:          <item> - <what the user sees now> (cases <ids> | no case: <why>)
Needs a person: <item> - <the question>
Not done:       <item> - <why>
I assumed:      <item> - <choice> | nothing
Look at this first: <risky items the list asked for> | nothing
Real server:    <address, what was walked through, on which commit> | never: <why>
Not checked:    <what, and why> | nothing
Checks on this commit: <n> tests passed, second look <n> of <n>, ContextQA <n> of <n> (<links>)
Cost: about <n> credits, <n> minutes
```

0 ContextQA cases on the whole list → the first line says so: "ContextQA checked nothing, because <why>".

**Pull requests.** One for the release branch is the default. The user wants one for each item → the next one starts from the base after the one before it is merged. When they are stacked and the team squashes on merge, every later one shows conflicts that
are not real: after each merge, merge the base into the next branch and push, before anybody looks at it.

The user answers a question later → that item starts again from the same release branch, and section 4 runs again.

After a person has merged and deployed it, `cqa-release-scorecard` checks the deployed version.

With full testing, this page decides the branches, the order and the merging. [stages.md](stages.md) decides which tests there are; they run on the final commit, in section 4.

## Credits over a run

Before each ContextQA run, add one line to `ledger.jsonl` in the run folder:
`{"time": "<ISO time>", "item": "<ID>", "tool": "<tool>", "estimate": <credits>}`. The sum with the next call goes past `credits.ceiling_per_session` → stop the ContextQA runs and say what
is left. Never split a job to stay under a limit.

## Nobody there

- The user asks you to prepare a run without a person (`claude -p`, `codex exec`) → the permission check in `cqa-factory-setup`, section 5, comes first. You are already in such a run → don't open it; just
  work with what you are allowed to do.
- The user's start message is the "go" for the list as it is written. It is not a yes to anything it doesn't name: a risky item, another address, a push, more credits. Those items are `needs a person`.
- Keep the address up until the last case has ended. A case that is still running when you finish is reported as `still running`.
- Independent items may be built side by side in worktrees (`git worktree add ../<repo>-<id> -b <branch> <release branch>`), but they are merged one at a time, with section 3 for each.
