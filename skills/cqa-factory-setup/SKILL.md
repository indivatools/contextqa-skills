---
name: cqa-factory-setup
description: Connect this repo to ContextQA for the software factory and record the customer's choices - which steps run, where to stop for approval, the credit ceiling, the testing mode (standard or full) and which environment the tests use - in .contextqa/factory.json. Checks the account, workspace, environment, tracker, repo enrolment and credits first, read-only. Use when the user says "set up the factory", "connect ContextQA", "change my factory options", "lower my credit limit", or when cqa-factory finds no options file.
---

# Factory setup: connect, check, choose

Read-only until the user has answered. Change nothing in ContextQA without the user's OK.
At the end, write `.contextqa/factory.json` (keys and defaults: the `cqa-factory` skill,
`references/options.md`).

## 1. Is the ContextQA MCP server connected?

Tools from the ContextQA server end in names like `get_current_user`. Each agent adds its own prefix.

- No such tools → the server is not connected. Tell the user the one step for their agent, then stop:
  - Claude Code: run `/mcp`, choose **contextqa**, sign in.
  - Codex: run `codex mcp login contextqa` in a terminal, then start a new session.
  - Another agent: add `https://mcp.contextqa.com/mcp` as an HTTP MCP server and sign in.
- A server that answers "needs authentication" is not connected.
- More than one ContextQA server connected → list each with its org (`get_current_user` on each).
  The user picks one. Write its name to `mcp_server`.

## 2. Checks (read-only)

Run these and keep the answers for the summary.

1. **Org and workspace.** `get_current_user`, `get_current_workspace`. Ask the user to confirm both.
   Wrong workspace → `switch_workspace` (ask first).
2. **Onboarding.** `manage_onboarding` `action="progress"`. Not complete → tell the user which step is
   next. The server also offers a `contextqa_onboarding` prompt that finishes setup in the chat.
   `action="app_details"` starts a crawl of the app; ask before calling it.
3. **Environment.** `list_environments` with `include_parameters=true`. Show each environment's name
   and URL parameter. Never show masked or secret values.
4. **Tracker.** `manage_integrations` `action="list"`. Note Linear, Jira or ClickUp. Missing and the user
   wants bug reproduction → `action="connect_url"` with that provider gives a link the user opens.
5. **Bug reproduction settings.** `manage_bug_reproduction` `action="get_settings"`: default environment,
   whether re-validation is on, and the statuses that start it.
6. **PR impact.** Read `git remote get-url origin`. `manage_pr_impact` `action="list_repos"`: is this repo
   listed, enabled, and bound to this workspace? Not listed → the ContextQA GitHub or GitLab app is
   not on the repo: `manage_integrations` `action="connect_url"` with provider `github` or `gitlab`.
   Listed but not enabled → tell the user that enabling it **starts a paid code analysis** (about 70
   credits) and that some plans allow only one enabled repository, so enabling this one may mean
   disabling another. Never enable or swap a repository yourself. Without enrolment the factory uses
   the ad-hoc fallback (`cqa-pr-impact-loop`, section 2b).
7. **Sign-in.** `manage_auth_profiles` `action="list"`. Look for an `ACTIVE` profile whose `appUrl` is the
   environment's URL and whose `health` is `ACTIVE`. Found → propose it. Not found and the app signs in
   with a user name and password → propose creating one (an `env_change`, so ask):
   `action="create"` with `name`, `app_url` and `login_url` from the environment, `method="PASSWORD"`,
   `username`, and `password_variable="*|<the environment's password parameter>|"` (never a password),
   then `action="run_sign_in"`, `wait=true`, `timeout_seconds=85` (about 30 s, no credits). The sign-in
   case is the workspace case named "Sign in to <app host>" with tag `auth-agent`: find it with
   `get_test_cases` `query="name:Sign in to*"` and check the tag and host with `get_test_case`.
   Record both ids. SSO, MFA or a captcha → a person finishes the sign-in in the profile's UI link.
8. **Credits.** `get_credit_usage` `action="balance"`. A permission error means the user is not the org
   owner: say that the factory can only estimate spend for them.
9. **Local tools.** `git status` works; `gh auth status` if the user wants PRs opened.
10. **What full testing can use here.** `get_available_devices` with `device_type="browser"` and with
    `device_type="viewport"`. Note the browsers other than Chrome and Chromium, and whether a `MOBILE`
    and a `TABLET` preset exist. Free and read-only.

## 3. Ask the user (one message, defaults filled in)

Show the defaults from your checks and ask the user to change any line:

1. **Environment**: which ContextQA environment, and how it reaches the code under test:
   `tunnel` (this machine), `preview` (a URL per branch), or `fixed` (one shared URL; release checks only).
   For `tunnel`: serve the build on a local port and publish it, for example
   `cloudflared tunnel --url http://127.0.0.1:<port>`; set the environment's URL parameters to the
   public URL (an `env_change`). A quick tunnel gets a new URL on every restart: update the
   environment and the auth profile each time. (The `cqa-tunnel` skill in `contextqa-skills` has more,
   if it is installed.)
   **Sign-in**: the auth profile from check 7 (tests start signed in in about 10 s), or none (each test
   keeps the AI-agent login the generation writes, about 2 to 2.5 min per test).
2. **Steps**: spec, tests, build, run, bug reproduction, verify, PR impact, scorecard. All on, except
   PR impact when the repo is not enrolled.
3. **Approvals**: stop and ask before: the spec, the tests to keep, a push or PR, a ticket update.
   Each is `ask` or `auto`. Say that merging is always done by a person.
4. **Credits**: ceiling for one run (default 100), for one item (default 40), and ask before any single
   call above (default 20). Show the current balance next to it. The run stops at the ceiling.
   Propose a run ceiling below the balance.
5. **Fix rounds**: default 3. **Parallel runs**: how many of a plan's cases run at once (default 1).
   Propose 3 when the tests only read the test user's data, or each test has its own user.
6. **Git**: base branch, branch prefix, may the agent push (default no), may it open PRs (default no),
   and who commits: the repo's own git identity (default), or a neutral name and email for the
   factory's commits (`git.author`).
7. **Tracker** and its re-validation status.
8. **Testing mode**: `standard` (default) or `full`. Say it in plain words:
   - standard: tests the ticket's acceptance criteria, up to 4 tests per item, on Chrome;
   - full: also wrong input and edge cases, the other browsers this org offers (from check 10), phone
     and tablet screen sizes, and API checks for items that change an API. It costs more credits: about
     50 more for an item with 4 tests (the table in `cqa-factory` `references/testing-modes.md`);
   - full can run all four phases or only some;
   - either way, the scorecard opens with GO or NO-GO, and a person still decides and merges;
   - full mode still does not cover accessibility, page speed, load, security or the database: ContextQA's
     MCP server has no tool that runs them, so the scorecard lists them as not covered;
   - one run can use the other mode by saying so: "... with full testing" or "... with standard testing".
   A phase check 10 found unavailable (for example only Chrome on this plan) is shown as unavailable,
   not offered.

## 4. Write the file

1. Write `.contextqa/factory.json`. No secrets in it. `testing.mode` and `testing.phases` from
   question 8 (`phases` `null` = all four).
2. Show it. Ask: commit it for the team, or keep it local? Local → add `.contextqa/` to `.git/info/exclude`.
3. Print a checklist: each check passed or failed, and for each failure the one action that fixes it.

## 5. Agent notes for the user

Tell the user only the lines for the agent they are in.

- **Interactive chat is the default.** An unattended run (`claude -p`, `codex exec`) cannot answer a
  permission prompt, so a refused write or command stops the item.
- **Claude Code.** Long ContextQA answers can be cut off. Suggest `MAX_MCP_OUTPUT_TOKENS=100000` in
  the project's `.claude/settings.local.json` `env`. Settings under `.claude/` change only here, with
  the user; an unattended run is refused writes there. To run unattended, the user can allow the ContextQA
  tools and `git`; keep `git push`, `git reset` and `git clean` denied.
- **Permission preflight** (before any unattended run). Read the permission rules
  (`~/.claude/settings.json`, `.claude/settings.json`, `.claude/settings.local.json`; Codex:
  `~/.codex/config.toml` and the `--sandbox` and `--ask-for-approval` the user will pass). List what
  the run needs: writes under `.contextqa/` and the repo, the repo's own test, lint and build commands,
  `git`, `gh` if `git.open_pr`, and the ContextQA tools. Check each against an allow rule in the form
  the run will use it: a rule matches the start of the command, so `PATH=/x:$PATH npm test` does not
  match `Bash(npm test:*)`. Put such variables in the settings' `env` instead of the command. Print
  each missing rule as the exact line to add. Add a rule only when the user says so.
- **Codex.** ContextQA calls can take longer than Codex's default 60 second tool timeout: suggest
  `tool_timeout_sec = 600` under `[mcp_servers.contextqa]` in `~/.codex/config.toml`. Codex asks before
  every ContextQA tool marked destructive, including ones that only start or check a run; that is
  expected. In the `workspace-write` sandbox, network is off by default, so `git push` and `gh` fail
  unless the user turns it on.
- If `ANTHROPIC_API_KEY` is set in the shell, Claude Code bills the API instead of the user's plan.
- **Files to offer** (copy only when the user says so; they are in this skill's `assets/` folder):
  - `assets/AGENTS.md.snippet`: the factory rules for the repo's `AGENTS.md` (Codex, Cursor and other
    agents) or `CLAUDE.md` (Claude Code).
  - `assets/config.toml.snippet`: Codex MCP timeout and per-tool approvals, for `~/.codex/config.toml`.

## Rules

- Never print tokens, passwords or masked values.
- Never change ContextQA settings that are org-wide (PR impact settings are org-wide) without saying so first.
