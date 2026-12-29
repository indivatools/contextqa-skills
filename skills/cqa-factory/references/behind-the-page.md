# Behind the page: areas to check, database, services, logs, late work, APIs

Read this when the change touches more than a screen, when an area in `coverage` is not `auto`, or when the user says what to check or
skip. A page can say "Saved" while the wrong value was stored, a service refused the call, or a job failed later.

## 1. The areas, and who decides

Six areas: `screens`, `apis`, `database`, `services`, `logs`, `late_work`. Each has one value, in `coverage` in `factory.json`:

| Value | The change touches the area | It can't be checked here |
|---|---|---|
| `auto` (default) | Check it. A problem your change caused → fix it | "not checked: why". The item can still be `DONE` |
| `required` | Same | The item is `NEEDS A PERSON`, with the one thing that is missing |
| `advise` | Check and report. Fix what your change broke; leave the rest and name it | "not checked: why" |
| `off` | Don't check. The receipt says "off (your setting)" | - |

- An area the change does not touch: "not touched". It never holds the item, also when it is `required`. `required` counts for the areas a change touches.
- **What the user says for this run wins over the file, and the file wins over `auto`.** "Also check the database" → `required` for this run. "Skip the logs",
  "only the screens" → `off` for this run. "From now on" or "always" → also write it to `factory.json`, and say so.
- `off`, and this change touches it → say it on the card ("Not checked: database, your setting"), so the user can still change it.
- Decide "touches" from the code: what the change reads, writes, calls or starts. Not from the words of the request.
- `auto` spends no extra credits. The check runs on this machine, in the repo's own test tools, next to the tests you write anyway. A ContextQA case gets
  a step for it only where the area is what must keep working.

One line on the card and one in the receipt, only with areas that are touched or not `auto`:

```
Areas:  screens ok, api ok, database ok (3 saved fields read back), services not touched, log clean, late work not checked: no worker here
```

## 2. Database

For a change that saves, changes, moves or deletes stored data. The page shows what the app thinks; the row shows what was kept.

**Which database.** Only one you can tell is for testing: the user named it (`environment.database`), or its server is this repo's own container or a process started for this repo.
**A local address is not proof**: `127.0.0.1` can be a tunnel or a proxy to a shared or production database. Look at what listens on the port. Can't tell → don't connect: "not checked: could
not tell that this is a test database". **Never a production database, even when asked.**

`environment.database` is set → use only that one, and check that the running app writes to the same one. Not set → the address in the setting the app itself uses, after the check above.
Pass the password through the environment (`PGPASSWORD`, `MYSQL_PWD`), filled from the app's settings without showing it. Never in a command line, where other programs can read it, and
never in a file, a case or the chat.

**Only read.** Open the connection so that it can't write:

| Database | Read-only |
|---|---|
| PostgreSQL | `PGOPTIONS='-c default_transaction_read_only=on' psql ...` |
| MySQL, MariaDB | first `SET SESSION TRANSACTION READ ONLY;` in the same session |
| SQLite | `sqlite3 -readonly <file>` |
| MongoDB | `find` and `countDocuments` only |
| Another one | its read-only user or mode; none → through the app's own data layer in a test, reading only |

Then prove it before the first query: PostgreSQL `SHOW transaction_read_only;` says `on`, MySQL `SELECT @@session.transaction_read_only;` says `1`. A connection pooler can drop the setting. Anything
else → don't go on.

No client on this machine → a test in the repo that reads through the app's own data layer. That needs no new package.

**What to compare.** Before the save, write down the row you expect: every field, also the ones the page does not show. Then:

- Every saved field has the value that was entered, with the right type, unit, time zone and no cut-off text. Not one field: all of them.
- Exactly one row was written. Two fast clicks still make one.
- The other rows are unchanged: same count, and the neighbours keep their values.
- A refused or failed save leaves nothing behind, also in related tables.
- Delete and rename leave nothing that points to a record that is gone.
- A migration: run it on a throwaway local database you made for this, with old rows in it, then read those rows. Never on the test database or its server. Then the app opens an old record.

A wrong row with a right page is a bug in the change. Add a test that reads the value back, then fix it.

**In a ContextQA case.** Only when the environment has a verified database connection (`manage_environment`, `db_config_list`) and ContextQA's cloud can reach
it. A database on this machine is not reachable: do the check here and write "database checked locally, not in ContextQA". The step is
in [plain-steps.md](plain-steps.md), "A value in the database". A new connection is an `env_change`: ask, and the user types the password on the page
from `get_secret_entry_link` (`kind="database_password"`). Never ask for it in the chat.

## 3. The services this build calls

Before you test, list each service the changed flow calls: from `environment.services`, else from the code and the
app's settings. For each one, find out if it **accepts what this build will send**, not only that it is up:

- the address this build is set to use is the right one for this environment;
- the credentials are there (check that the variable is set; never print it);
- it takes this build's own data. A service can refuse a file link, a callback address or a caller whose host is not on its
  allowed list. A tunnel or preview address is often the one that is missing.

Use the cheapest real call: the `check` in `environment.services`, a health route, or one read-only request from the app. A check that
costs money, sends a message or changes data → ask first.
Refused or down → don't start the runs that need it. Fix the setting if it is this build's own; anything else
goes to the user with the service's own words. Not possible to check → say so in the receipt, and read the log with extra care.

## 4. The server log, after a pass too

Note the time before a test run starts, local or ContextQA. When it ends, read the server's log **from that time only**, whatever the result:
`environment.logs`, else the output of the server you started. Look for errors, warnings about refused calls, failed background
work and stack traces.

| The log shows | Then |
|---|---|
| Nothing new | Write "server log: clean" |
| An error in the changed flow, and the test passed | The pass is not proven. The user was told it worked while something was lost. Find what was lost, add a check that shows it, fix it |
| A service refused or failed a call | "The services this build calls" above, and the table in `cqa-run-and-verify`, section 3: "a service the build calls" |
| The same error on the old build, in a flow you did not change | Not this item. Name it in one line |

No access to the log → "server log: not read (why)". Never write "clean" for a log you did not read.
Quote only the line that matters, without tokens, personal data or signed links.

## 5. Work that finishes after the save

A job, a queue, a webhook or an AI call can change the record after the page says it is saved.

- In the criteria, write the **final** state, and the longest time it may take ("within 30 s the names are the new ones").
  The request gives no time → measure it once on the running app, and write the limit you chose.
- In the test, check a value that only the finished work can produce. A value that is already there right after the save proves
  nothing.
- The page updates by itself → a check that waits, if the work ends within its 5 s. Slower, or no update → `think` for the limit, open the
  page again, then check. Put this in its own case, so the others don't wait.
- Check **every** field the late work writes, not one of them.
- Also check what the user sees when the late work fails, if the request or the code says something about it.

## 6. An API, or a change with no page of its own

**The change touches an endpoint** (area `apis`) → in the repo's own tests, call it once the right way, once with a wrong value, and once as someone who
may not (when it checks that). Compare the status and every field the caller uses, then read the record back. Other callers of the
endpoint still get what they got before.

**No page of its own.** First choice: a screen that shows the result, in this app or in the app that uses this backend. No such screen, or the request is
about the endpoint itself → API tests, in standard testing too, for bugs as well as features. Write them as in
[testing-modes.md](testing-modes.md), "API checks": one per criterion (1 credit each), with the status **and** the fields that matter.
Read the record back with a second request: a `201` only says the save was accepted.
A bug's API test runs on the old build first, like any other.
The environment's URL does not serve this backend → a unit or integration test on this machine, and "not tested with ContextQA" in the
receipt.
