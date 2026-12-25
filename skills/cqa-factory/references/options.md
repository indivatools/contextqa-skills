# Factory options: `.contextqa/factory.json`

One file per repo. `cqa-factory-setup` writes it after asking the user. Every factory skill reads
it. It holds no secrets: no passwords, tokens or keys. Commit it to share it with the team, or keep
it local by adding it to `.git/info/exclude`.

A full example is in [../assets/factory.example.json](../assets/factory.example.json).

## Keys

| Key | Values | Default | What it does |
|---|---|---|---|
| `version` | `1` | `1` | Format version |
| `mcp_server` | server name | `contextqa` | The ContextQA MCP server to use. Never mix servers |
| `workspace` | workspace name | asked | Confirmed at setup. The factory stops if the current workspace differs |
| `environment.name` | ContextQA environment name | asked | Where ContextQA runs the tests |
| `environment.app_url_from` | `tunnel`, `preview`, `fixed` | asked | How that environment reaches the code under test (see below) |
| `environment.preview_url` | URL pattern with `{branch}` or `{pr}` | none | Only for `preview`: where each branch is deployed |
| `environment.auth_profile_id` | auth profile id, or `null` | found at setup | Tests start signed in by restoring this profile's saved session (about 10 s) instead of an AI-agent login (2 to 2.5 min per case). See below |
| `environment.sign_in_case_id` | test case id, or `null` | found at setup | The profile's sign-in case ("Sign in to <host>", tag `auth-agent`). It becomes the first prerequisite of every kept test |
| `environment.services` | list of `{"name": "...", "check": "..."}` | `[]` (read from the code per item) | Other services the app calls. `check` is a free, read-only command or URL that shows the service accepts this app's calls. See [behind-the-page.md](behind-the-page.md) |
| `environment.logs` | a file path or a read-only command, or `null` | `null` (the output of the server the agent started) | Where the factory reads the server's log for the time of a run. No tokens in it |
| `tracker.kind` | `linear`, `jira`, `clickup`, `none` | asked | Where tickets live |
| `tracker.revalidation_status` | a ticket status | from ContextQA settings | The status that makes ContextQA re-check a fixed bug |
| `git.base_branch` | branch | the repo default | Branches start here; PRs target it |
| `git.branch_prefix` | text | `factory/` | Prefix for new branches |
| `git.push` | `true`, `false` | `false` | May the agent push branches |
| `git.open_pr` | `true`, `false` | `false` | May the agent open PRs (needs `git.push`) |
| `git.sync_with_base` | `start`, `start_and_push`, `off` | `start` | `start`: a new branch starts from the latest base branch. `start_and_push`: also merge the base branch into the item's branch before its final ContextQA run and its first push. `off`: work from the local base branch as it is. Setup recommends `start_and_push` |
| `git.author` | `null`, or `{"name": "...", "email": "..."}` | `null` | Who the factory's commits are by. `null` = the repo's own git identity. A neutral name and email (for example a bot or `noreply` address) are passed per commit; the repo's git config is not changed |
| `project.path` | folder in the repo | `.` | The app the factory works on, in a repo with several |
| `project.runtimes` | for example `{"node": {"version": "20", "source": ".nvmrc"}}`, or `null` | `null` (read the repo each time) | The runtime versions chosen at setup and where each comes from. `source` `"user"` = the user chose it because the files did not settle it |
| `project.package_manager`, `project.install` | text, or `null` | `null` (read the repo) | Package manager and the locked install command |
| `quality.lint`, `quality.format`, `quality.typecheck`, `quality.unit_tests`, `quality.sonar`, `quality.secrets` | `required`, `advise`, `off` | see "Checks" below | `required`: the item is not done until it passes. `advise`: run and report only. `off`: don't run |
| `quality.commands` | for example `{"lint": "npm run lint"}` | `{}` (read the repo) | The command for a check, when the repo's own choice is not clear |
| `practices.installed` | list of `git`, `code-style`, `tests`, `sonar`, `security`, `coding` | `[]` | Practice skills copied into the repo |
| `practices.folder` | folder in the repo | `null` | Where they are, for example `.claude/skills` |
| `steps.spec` | `true`, `false` | `true` | Write acceptance criteria from the request |
| `steps.tests` | `true`, `false` | `true` | Make ContextQA tests for the item: plain steps written from the code (standard), or generated from the spec (full, or on request) |
| `steps.build` | `true`, `false` | `true` | Let the agent write the change |
| `steps.run` | `true`, `false` | `true` | Run the item's tests on the build |
| `steps.bug_repro` | `true`, `false` | `true` | See the bug fail in ContextQA on the old build before the fix is served |
| `steps.verify` | `true`, `false` | `true` | Re-check fixed bugs |
| `steps.pr_impact` | `true`, `false` | `true` if a repo is enrolled | Run the tests the PR could break |
| `steps.scorecard` | `true`, `false` | `true` | Final regression and scorecard |
| `approvals.spec` | `ask`, `auto` | `ask` | Show the acceptance criteria before tests are made |
| `approvals.tests` | `ask`, `auto` | `ask` | Show the tests to keep before they run |
| `approvals.push_and_pr` | `ask`, `auto` | `ask` | Before a push or a PR |
| `approvals.ticket_write` | `ask`, `auto` | `ask` | Before a ticket status move or comment |
| `approvals.env_change` | `ask` | `ask` | Before changing a ContextQA environment or setting. Always `ask` |
| `credits.ceiling_per_session` | number | `100` | Hard stop for the whole run. Checked after each item's risk check, so a risky item is still reported as `needs human` |
| `credits.ceiling_per_item` | number | `40` | One item stops at this |
| `credits.ask_above` | number | `20` | Ask before any single call estimated above this. `0` = ask before every billable call |
| `limits.fix_rounds` | 1 to 5 | `3` | Fix-and-rerun rounds per item |
| `limits.max_tests_per_item` | number | `4` | ContextQA tests per item at most. A small item gets 1 or 2 |
| `limits.poll_seconds` | 30 to 300 | `60` | Time between status checks. A blocking wait (`wait=true`) uses `timeout` 90 or less: longer waits drop the MCP connection |
| `limits.run_timeout_minutes` | number | `30` | Give up waiting on one run after this |
| `limits.parallel_runs` | `1` or more | `1` | How many of a plan's cases run at once: the plan's `parallel_nodes`. More than 1 is safe when the cases only read the shared test user's data, or each case has its own user. The org's licence caps it |
| `limits.ai_steps_recheck` | `true`, `false` | `true` | Make the item's own AI steps check the app again on every run (see `cqa-run-and-verify`). Sign-in prerequisites are never re-checked: the app's sign-in does not change between rounds |
| `testing.mode` | `standard`, `full` | `standard` | `standard`: the ticket's acceptance criteria only, on Chrome. `full`: also the phases in `testing.phases`. No `testing` key = `standard`. A run can override it in the prompt ("with full testing"). See [testing-modes.md](testing-modes.md) |
| `testing.phases` | list of `wrong_input`, `browsers`, `screen_sizes`, `api`; or `null` | `null` (all four) | The extra phases in `full` mode. Ignored in `standard` |

Each group (`environment`, `git`, `project`, `quality`, `practices`, `steps`, `testing`, `approvals`, `credits`, `limits`) is its own
object, so later options go into their group without renaming anything. A key that is missing takes
its default: a file written before `testing` existed runs in `standard` mode. A value that is not in the
table → stop and ask; never guess which one was meant.

Fixed rules the file cannot change: a person merges, whatever the scorecard's recommendation says; a person approves destructive test actions;
nothing is pushed to the base branch.

## The repo's version: `project.runtimes`

The repo's files win. `cqa-build` reads them again for each item (the script in `cqa-factory-setup`). The files now
name another version than `project.runtimes` → use the files and say so in one line, unless `source` is
`"user"`: then ask. Rules and commands: the `cqa-factory-setup` skill's `references/project-checks.md`.

## Checks: `quality`

- **No `quality` group** (an older file): the repo's tests, linter and build run before the item is done, as
  before, and they are not a row in the recommendation.
- **A `quality` group with a key missing**: that check is `advise` when the repo has it, else `off`.
- `required` on a check the repo does not have → it is `blocked`, with the reason. Offer to change the option.
- `unit_tests: required` also means one unit test for each acceptance criterion that changes code.
- A failure that is already on the base branch does not count against the item. A new one does.
- `sonar` reads the result on the item's pull request. No pull request → ask when it is
  `required`, report "not run" when it is `advise`. The factory never pushes or opens one only for Sonar. No answer, or the result can't be read → `blocked`, never "passed".
- How they count for GO and NO-GO: [testing-modes.md](testing-modes.md), "Which tests are required".

## `environment.app_url_from`

ContextQA's browsers run in the cloud. They test whatever the environment's URL serves.

| Value | Meaning | Good for |
|---|---|---|
| `tunnel` | The app runs on this machine and a tunnel publishes it. The agent builds, and the tunnel serves that build | Solo work, demos, the first try |
| `preview` | Each branch or PR deploys to its own URL (`environment.preview_url`) | Teams with preview deploys |
| `fixed` | One shared URL, such as staging | Release checks only. It does not serve your branch, so the build stage cannot be tested there |

With `fixed`, the factory warns before every run that the tests check what is deployed there, not your branch.

With `tunnel`, one URL serves one build at a time. While one item's tests run, build the next item in a
`git worktree` and serve it only after the run ends (`cqa-factory`, section 2).

## Signing in: `environment.auth_profile_id`

No profile on the fast path → one shared case of 5 plain steps, `Sign in: <environment>`, is the first prerequisite
(about 12 s, 1 to 2 credits a run, and it works when the address changes). Generated tests otherwise get an AI-agent login prerequisite that types the user name and password on
every run: 120 to 155 s per case in our runs. An auth profile (`manage_auth_profiles`) signs in once,
stores the session, and its sign-in case restores it: about 10 s (9.7 s in our runs).

- The profile's app URL must be the environment's URL. With `tunnel`, the URL changes when the tunnel
  restarts: update the profile's `app_url` and `login_url` and call `run_sign_in` again (about 30 s, no
  credits). That is an `env_change`.
- `run_sign_in` needs a person for SSO, MFA or a captcha. Then keep `null` and the generated login.
- `null` means: keep whatever login the generation wrote.
