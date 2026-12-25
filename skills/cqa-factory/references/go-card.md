# Look first, then one "go"

Before anything is built, run or paid for, look at the real thing and show one card. The user says one word, or changes a
line. This replaces separate questions about criteria, tests, address and cost.

## 1. Look (2 or 3 minutes, no credits, nothing changed)

Do these together, in as few messages as you can:

| Look at | To find |
|---|---|
| The request, its ticket, comments, pictures and links | What the person sees now, what they want to see, **where** (page, account, kind of data) |
| The code of that place, and everything that calls it | What will change, and what else could change with it |
| `.contextqa/reuse.json` `guards`, and `search_test_steps` for the page's path or a field's name | Tests that already cover this place: run them, don't write them again |
| The running app: open the page once | The exact words on the screen, and that the starting data is there |
| The address the tests will open | Which build it serves now, and that the app's own services answer (`behind-the-page.md`, section 1) |

A name in the request that you cannot find in the code or on the page → that is your question. Never fill it in.
The report is about a place, an account or a kind of data you do not have here → say so on the card. Seeing something
similar somewhere else is not seeing the bug.

## 2. The card

One line above it, always: "I'm using the ContextQA factory. I looked first; nothing is changed or spent yet."
Then one card per request, **25 lines at most, questions included**, in the user's words. No file paths, no setting, service or
tool names, no ids except links. Nothing after the card except the last line: no second explanation of the same thing.

```
<ID or short name>: <what they asked, in one line>                                    <bug | feature>, <small | medium | large>

What I understood   <now: what happens> → <after: what will happen>
What I found        <the cause or the place, in one plain sentence> · <n> existing tests cover it
I will change       <one or two lines a non-developer can follow>
I will check
  1. <do this> → <see this>
  2. ...
  Still works: <the other screens or flows that share this code>
  Older tests that run too: <names> | none yet
Where               <address>, showing <which build>, signed in as <user>
Data                <what the tests change, and that it is put back> | nothing is changed
I can't check       <what, and why> | nothing
Risk                <the one thing most likely to go wrong, and who would notice>
Cost                about <n> credits (your limit: <n> per item) · about <minutes, only from this repo's earlier items>
At the end          one page with results and run links in this repo's run folder (never committed)
I need to set up    <each change to a ContextQA environment or setting, secrets masked>     (only when there is one)
Questions           <only one whose answer changes the result>                              (only when there is one)

Say **go**, or tell me what to change.
```

- Every check is an action and what the user then sees. "Verify the topic" is not a check. "Change the text to a bill, save,
  reload → the topic says Money" is.
- **What the user should see comes from the request, not from your fix.** Write the checks before you decide how to fix it.
  The fix hides or removes something the user could see → that goes on the card in plain words, as a question.
- Too long → keep "I will check" whole and shorten the rest. Setup lines: one line for the address and one for the sign-in is enough.
- A name only a developer of this repo knows → say what it does: "the part that works out the topic", not its name in the code.
- **Risk is never "none".** Something else uses the changed code, old data stays wrong, a public address is opened, or a setting
  may differ on another machine: name the biggest one. A risk you mention anywhere on the card belongs on this line too.
- A second fault you found on the way → one question, two lines: what the user sees, and what fixing it could break.
- No earlier item in this repo → leave the minutes out. Never guess them.
- The repo's rules want an OK before a commit, a long test run or a new package → put it on the card ("commit on branch X"), so the "go" covers it.
- Cost: count the steps ([credits.md](credits.md)). Everything on the card is in it: old build, new build, older tests. The factory may open a PR
  and `steps.pr_impact` is on → add "+ 10 credits and the tests it picks, when the pull request opens".
- The environment is `preview` → there is no build to test before a push. Put it under "I need to set up": "push the branch <name>, so that its
  preview gets built". This "go" then covers that push, and nothing else: no PR.

## 3. What "go" covers

| `approvals` | |
|---|---|
| `spec` or `tests` is `ask` | Show the card and wait for the user |
| both `auto` | Show the card and go on without waiting |

"Go" is a yes to **what the card shows**: the checks, the tests, the address, the data, the cost and the lines under "I need to set
up". It is not a yes to a push the card doesn't name, a PR or a ticket update: those keep their own approval. Something on the card turns out different (another
address, more credits, a check that cannot be done, a bigger change) → stop and show only what changed.
An explicit user instruction can approve the changed line it describes. If a broader target, authority,
write, data use or cost is still unclear, show only the changed scope and wait for approval before that action.

A risky item (`cqa-factory`, section 5) gets a card too, with the reason a person must decide. It does not wait for a "go"; it stops.

## 4. Several requests: one card, then leave

Look at all of them first. Then one card with a table, and the checks under each:

| # | Request | What will change | Checks | Credits | Needs you? |
|---|---|---|---|---|---|

- Order: independent items first. Name the ones that touch the same place; they run one after the other.
- Put **every** question of every item on this card, so nothing has to wait for an answer later.
- Say it plainly: "Say go and you can leave. I'll do 1, 2 and 4 now, 3 needs your answer. When I'm done there is one page to read."
- After the "go", an item that gets stuck is `needs human` and the others go on.

## 5. No options file yet

Don't send the user away to set things up. `cqa-factory-setup`, "Quick start", finds the settings. Add them to the card under "I
need to set up", one short line each with its reason. "Go" also accepts them; then write the file.
