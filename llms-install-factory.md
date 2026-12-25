# Set up the ContextQA AI Software Factory in this coding agent

You are a coding agent and the user asked you to set up the ContextQA AI Software Factory in the
project they are working in. The factory is the ContextQA skills and MCP server plus eight factory
skills that take a backlog item from spec to tests, build, run on the real app, PR impact, bug fixes
and a scorecard, inside the approval points and credit ceiling the user chooses. A person always
merges. Follow these steps in order. People reading this should start at
[INSTALL.md](https://github.com/indivatools/contextqa-skills/blob/main/INSTALL.md).

## Rules

- **Consent.** Install or update only after the user authorizes the install explicitly. Preview
  the source and config scope and guide the user through manual sign-in. For project setup, show and
  confirm the options before writing them. The install prompt by itself does not approve the options
  or start the Factory.
- **What the OK covers:** everything the OK in
  [llms-install.md](https://raw.githubusercontent.com/indivatools/contextqa-skills/main/llms-install.md)
  covers, plus running the `cqa-factory-setup` skill in the current project: its read-only checks
  (of ContextQA and of the project's own files), its questions, and writing `.contextqa/factory.json` from the user's answers.
- **Ask first** before anything else, even inside the setup skill: any ContextQA call that spends
  credits (test generation, runs, reproductions, a PR impact trigger, enabling a repository, an
  onboarding crawl), any change to a ContextQA environment, setting, auth profile or integration,
  switching workspace, and any other file in the project (`AGENTS.md`, `CLAUDE.md`, `.claude/`,
  `.codex/`, `.agents/`, `.gitignore`, `.git/info/exclude`) or in the user's home folder. The same for
  installing a runtime version and for copying the practice skills.
- **Never start the factory.** Setup ends with the options file and a checklist. A factory run
  (`cqa-factory`) spends credits and writes code: start it only when the user asks for
  something to be fixed or built, in a later message. It still waits for their "go" first.
- **Secrets.** Never ask for a password, token or API key in chat, and never write one to a file. The
  user signs in only in the browser page the MCP client opens. `.contextqa/factory.json` holds no
  secrets.
- **Idempotent.** If `.contextqa/factory.json` exists, show it and ask whether to keep it or change it;
  never overwrite it without that answer. Running this file again updates the install and leaves a
  kept options file as it is.
- **Read-only checks.** Verify with read-only calls only. Report local files, live account and workspace,
  preview/deployment identity, and authorization as separate checks. Setup success does not approve
  any Factory run. Agree on the approved target and configuration diff before writing options.
- **Commands need network.** If your shell is sandboxed, ask to run the install commands with network
  access.
- If the user gave you a task as well, finish setup and then ask before doing the task.

## 1. Install ContextQA

Read
[llms-install.md](https://raw.githubusercontent.com/indivatools/contextqa-skills/main/llms-install.md)
and do its steps 1 to 4 under its rules: find out which agent you are, install or update, sign in,
verify. Skip its step 5: section 5 here replaces it.

Then check the eight factory skills are among the installed ones: `cqa-factory`, `cqa-factory-setup`,
`cqa-spec-to-tests`, `cqa-build`, `cqa-run-and-verify`, `cqa-pr-impact-loop`, `cqa-bug-loop`,
`cqa-release-scorecard`. A missing one means an old install: update it as llms-install.md says.

Claude Desktop, claude.ai, ChatGPT and other apps without a shell can connect ContextQA but cannot run
the factory: it builds code with git in the project folder. Tell the user that, finish the connector
setup, and stop.

## 2. Find the project

The factory is set up per project (per git repository).

- `git rev-parse --show-toplevel` in the current folder. That is the project: say its path.
- Not a git repository, or it is the user's home folder → ask which project folder to use. If the
  agent cannot work there from this session, tell the user to open the agent in that folder and say
  "set up the ContextQA factory in this project". Stop here.

## 3. Check the ContextQA tools are live in this session

Setup calls ContextQA tools, so they must answer in this session, signed in as the user. Step 4.3 of
llms-install.md tells you.

- Passed → go on.
- Not loaded yet (reload, new session or restart needed) → stop here. Tell the user the one step left
  and what to say after it: "set up the ContextQA factory in this project". Don't report the factory as
  set up.
- Another ContextQA server or connector answers, signed in as someone else → name it, and ask which one
  the factory uses. Never mix them.

## 4. Set up the factory in this project

Run the `cqa-factory-setup` skill in the project folder. Claude Code with the plugin:
`/contextqa:cqa-factory-setup`. Codex with the plugin: `$` and pick `contextqa:cqa-factory-setup`.
Skills added with `npx skills`: `cqa-factory-setup`. Follow it in full:

1. Its read-only checks: org and workspace, onboarding, environments, tracker, bug-reproduction
   settings, PR impact enrolment of this repository, sign-in profile, credits, local tools. And what this
   repository already uses: runtime version, package manager, lint, types, tests, Sonar, its own rules.
2. Its questions: first "recommended for this repo", "choose step by step" or "keep the current file". In a
   terminal, one group at a time; in a chat app, one message. They include the runtime version when the
   repository does not settle it, which checks must pass, the optional practice skills, and the testing
   mode: standard (the ticket's acceptance criteria, on Chrome) or full (also wrong input and edge
   cases, other browsers, phone and tablet screen sizes and API checks, for more credits). Wait for
   the answers.
3. Write `.contextqa/factory.json` from the answers. Ask whether to commit it for the team or keep it
   local.
4. The permission preflight from its section 5: list each permission an unattended run would need and
   which ones are missing, as exact lines. Add none unless the user says so. Interactive chat needs
   none of them.
5. Offer the optional files in its `assets/` folder (the `AGENTS.md` rules and, for Codex, the
   `config.toml` lines). Copy them only when the user says so.

Anything the checks find missing (an environment, a tracker connection, an enrolled repository) is a
line in the checklist with the one action that fixes it. Don't fix it now unless the user asks; each
fix is its own OK.

## 5. Report and what to do next

Report each result on its own line:

1. **ContextQA:** the results of llms-install.md step 4 (skills, MCP server, live call, `cqa-init`).
2. **Factory skills:** the eight are installed, or which are missing.
3. **Project:** its path.
4. **Options:** `.contextqa/factory.json` written, kept or not written, with the reason. The
   runtime version, required checks, practice skills copied, environment, approval points, credit ceiling and
   testing mode (standard or full) it holds.
5. **Checklist:** each failed check with the one action that fixes it.
6. **Unattended runs:** the permission lines still missing, or "interactive only".

Then tell the user how to start, as quoted bullets. Starting is their call: a run spends ContextQA
credits up to the ceiling they chose, and stops at every `ask` approval point.

- "Fix this with ContextQA: <what goes wrong>", in their own words. The agent looks first and shows one card; nothing is built or
  paid for before their "go". At the end there is one page with the before and after videos.
- "Run the ContextQA factory on ABC-12 and ABC-13" (ticket ids), or list items in
  `.contextqa/backlog.md` and say "Run the ContextQA factory on my backlog". Claude Code:
  `/contextqa:cqa-factory`.
- "Run the ContextQA factory on ABC-12 with full testing" (or "with standard testing") uses that
  testing mode for this run only. The scorecard starts with "Recommendation: GO" or "NO-GO": GO only
  when every required test passed. It is advice; a person still decides and merges.
- "Change my factory options" runs `cqa-factory-setup` again.
- After a person merges the PRs: "Run the release check and scorecard for the last factory run"
  (`cqa-release-scorecard`).
