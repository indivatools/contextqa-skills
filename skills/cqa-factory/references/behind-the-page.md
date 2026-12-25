# Behind the page: services, logs, late work, APIs

Read this when the item changes server code, or a flow that calls another service (AI, storage, mail, a queue, another
backend). A page can say "Saved" while the work behind it failed. These four checks find that.

## 1. The services this build calls

Before the first run, list each service the changed flow calls: from `environment.services`, else from the code and the
app's settings. For each one, find out if it **accepts what this build will send**, not only that it is up:

- the address this build is set to use is the right one for this environment;
- the credentials are there (check that the variable is set; never print it);
- it takes this build's own data. A service can refuse a file link, a callback address or a caller whose host is not on its
  allowed list. A tunnel or preview address is often the one that is missing.

Use the cheapest real call: the `check` in `environment.services`, a health route, or one read-only request from the app. A check that
costs money, sends a message or changes data → ask first.
Refused or down → don't start the runs that need it. Fix the setting if it is this build's own; anything else
goes to the user with the service's own words. Not possible to check → say so in the receipt, and read the log with extra care.

## 2. The server log, after a pass too

Note the time before each round starts. When the round ends, read the server's log **from that time only**, whatever the result:
`environment.logs`, else the output of the server you started. Look for errors, warnings about refused calls, failed background
work and stack traces.

| The log shows | Then |
|---|---|
| Nothing new | Write "server log: clean" |
| An error in the changed flow, and the test passed | The pass is not proven. The user was told it worked while something was lost. Find what was lost, add a check that shows it, fix it |
| A service refused or failed a call | Section 1 and the table in `cqa-run-and-verify`, section 3: "a service the build calls" |
| The same error on the old build, in a flow you did not change | Not this item. Name it in one line |

No access to the log → "server log: not read (why)". Never write "clean" for a log you did not read.
Quote only the line that matters, without tokens, personal data or signed links.

## 3. Work that finishes after the save

A job, a queue, a webhook or an AI call can change the record after the page says it is saved.

- In the criteria, write the **final** state, and the longest time it may take ("within 30 s the names are the new ones").
  The request gives no time → measure it once on the running app, and write the limit you chose.
- In the test, check a value that only the finished work can produce. A value that is already there right after the save proves
  nothing.
- The page updates by itself → a check that waits, if the work ends within its 5 s. Slower, or no update → `think` for the limit, open the
  page again, then check. Put this in its own case, so the others don't wait.
- Check **every** field the late work writes, not one of them.
- Also check what the user sees when the late work fails, if the request or the code says something about it.

## 4. A change with no page of its own

First choice: a screen that shows the result, in this app or in the app that uses this backend. No such screen, or the request is
about the endpoint itself → API tests, in standard testing too, for bugs as well as features. Write them as in
[testing-modes.md](testing-modes.md), "API checks": one per criterion (1 credit each), with the status **and** the fields that matter.
Read the record back with a second request: a `201` only says the save was accepted.
A bug's API test runs on the old build first, like any other.
The environment's URL does not serve this backend → a unit or integration test on this machine, and "not tested with ContextQA" in the
receipt.
