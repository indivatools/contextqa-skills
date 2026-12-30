# ContextQA Agent Skills

Twenty-three agent skills that drive the [ContextQA](https://contextqa.com/?utm_source=github&utm_medium=developer_referral&utm_campaign=contextqa_skills&utm_content=readme_intro) MCP from
any compatible coding agent — Claude Code, Codex CLI, Cursor, Antigravity,
Claude Desktop, and the rest. Eight of them run the **AI Software Factory**: a
backlog item goes from spec to ContextQA tests, build, a run on the real app, PR
impact and a scorecard, inside the approval points and credit ceiling you choose.
A person always merges.

They work against the classic tenant portal and against
**[Ship](https://ship.contextqa.com)**, ContextQA's self-serve product — the
skills know what Ship includes (crawl-generated tests, one enrolled repo, PR
impact, bug reproduction, metered credits) and what it does not (mobile testing,
multi-repo), so they don't plan work a Ship org cannot do.

## Start here

| I want to… | Start with | What I should see |
| --- | --- | --- |
| Try the Factory without signing in | [Run the offline example](examples/ai-software-factory/00-secure-quickstart/) | One complete receipt and one hold caused by a stale deployed build |
| Connect my coding client | [Review first-party MCP setup](INSTALL.md#reviewable-setup) and use `cqa-init` | The account, workspace and tool availability |
| Verify one bug fix or feature | [Choose a workflow profile](examples/ai-software-factory/00-secure-quickstart/#2-connect-a-trusted-checkout), then use `cqa-factory-setup` | A reviewed environment, scope, approval policy and credit ceiling |
| Run the Factory | Explicitly invoke `cqa-factory` with one approved ticket after setup | Acceptance results tied to the deployed revision, an evidence summary ready for human review |

The [local doctor](INSTALL.md#local-doctor) diagnoses the skills checkout and project options without changing them. The [scoped-authority guide](examples/ai-software-factory/00-secure-quickstart/SECURITY.md) covers trusted sources, test data, restricted actions and release evidence.

## Install

Paste one line into your coding agent. Pick what you want set up.

**Just ContextQA.** Installs the skills and the hosted MCP server the right way for that agent, guides you through
manual sign-in and checks the connection.

```text
Set up ContextQA using https://raw.githubusercontent.com/indivatools/contextqa-skills/main/llms-install.md. You have my OK to install or update the ContextQA skills and MCP server and guide me through manual sign-in.
```

**The AI Software Factory.** Does everything the first line does, then sets the factory up in the
project you have open: reads what your repository already uses, checks your ContextQA account,
environment and tracker, lets you take the recommended settings or choose them, and writes
`.contextqa/factory.json`. It does not start a factory run or spend credits.

```text
Set up the ContextQA AI Software Factory using https://raw.githubusercontent.com/indivatools/contextqa-skills/main/llms-install-factory.md. You have my OK to install or update the ContextQA skills and MCP server, guide me through manual sign-in, and review the factory setup in this project.
```

What each one does: [INSTALL.md](INSTALL.md). The short forms, by hand:

```bash
# Claude Code — skills + the hosted MCP server, in one install
claude plugin marketplace add indivatools/contextqa-skills
claude plugin install contextqa@contextqa

# Codex — skills + the hosted MCP server
codex plugin marketplace add indivatools/contextqa-skills
codex plugin add contextqa@contextqa
codex mcp login contextqa   # the CLI install does not ask you to sign in

# Any other agent — skills via the open Agent Skills format (skills.sh)
npx skills add indivatools/contextqa-skills
```

Cursor and VS Code (Copilot) install the same folder as an
[Agent Plugin](https://agent-plugins.org): in Cursor, a team admin imports this
repo under **Dashboard → Plugins & MCPs → Team Marketplaces**; in VS Code, turn on
`chat.plugins.enabled` and add this repo under **Chat: Open Customizations →
Plugins → Configure Marketplaces**.

Codex and VS Code read the root `plugin.json` and `mcp.json`; Claude Code, Cursor
and Factory read `.claude-plugin/`, `.cursor-plugin/` and `.factory-plugin/` with
`.mcp.json`. Keep them in sync.

Then point your MCP client at **`https://mcp.contextqa.com/mcp`** if the plugin
didn't do it for you ([per-client setup](https://mcp.contextqa.com/docs)). The
first tool call opens a browser to sign in — keep the redirect tab open until it
completes.

Run `/cqa-init` once to confirm everything is wired, then `/cqa-factory-setup` in a repo to set up
the factory there.

## Test the AI agent too: ContextAI

ContextAI, the ContextQA product for testing AI agents and voice agents, ships
as a second plugin in this marketplace:
[`plugins/contextai`](plugins/contextai/README.md). It uses the same account and
the same SSO sign in, so the app (here) and the agent inside it (ContextAI) can
be tested as one release check.

```bash
claude plugin install contextai@contextqa
```

## What's in the box

**Start here.**

| Skill | Use when |
|---|---|
| **`contextqa`** | The master skill. How the platform fits together — tenancy, the object graph, the variable token grammar, the execution path — plus the practices that make a suite last, and routing to everything below. Reads the MCP's own live skill catalogue rather than going stale. |

**Setup and authoring.**

| Skill | Use when |
|---|---|
| **`cqa-init`** | First run, or a connection check. Names the org, user and workspace; reports ready/not-ready with the next step. |
| **`cqa-environments`** | Environments, base URLs, secrets, global variables, test-data profiles. The `*\|env\|` / `${case}` / `{{global}}` / bare-column grammar, and why a literal URL in a step is the most expensive kind of green test. |
| **`cqa-author`** | Author cases from a source — ticket, Swagger/OpenAPI, Figma, video, Excel, n8n workflow, code diff, or free-text requirements. |
| **`cqa-locators`** | Write typed steps against known locators. The wire format that actually runs, the five locator sources, elements and screens, and repairing an AI-heavy case you inherited. |
| **`cqa-suites-and-plans`** | Group cases into suites and build the plans that run them — browsers and devices, environment binding, parallelism, notifications, folders and tags. |

**Running and fixing.**

| Skill | Use when |
|---|---|
| **`cqa-regression`** | Run a plan, poll it out loud, cluster the failures, dispatch read-only triage, hand confirmed bugs onward. |
| **`cqa-bug-repro`** | Turn a bug ticket into a running reproduction — on demand, or automatically from a Linear/Jira label, a comment command, a reaction or `/reproduce` in Slack. |
| **`cqa-debug`** | One failing case or bug ticket: gather telemetry in parallel, separate a product bug from a broken test, fix, verify, report. Capped at 3 attempts. |
| **`cqa-impact`** | A ticket, PR or branch: which existing cases are affected, which coverage is missing. Layers the model's own case-step matcher and caller graph on top of `analyze_impact`, and owns the enrolled-repo PR pipeline end to end. |
| **`cqa-bug-hunter`** | Find as many bugs as possible in a deployed UI — recon, adversarial hypothesis matrix, generate at scale, execute, triage by severity. Built for breadth. |
| **`cqa-ship-bug`** | One bug ticket end to end: reproduce, fix, verify on the ticket (before the PR when the app runs from your working copy), open the PR, run the tests it affects, then stop for a person to merge. |
| **`cqa-verify-fix`** | After a fix is live: move the ticket into a re-validation status and report ContextQA's FIXED / NOT_FIXED verdict. |

**Connecting things.**

| Skill | Use when |
|---|---|
| **`cqa-integrations`** | Connect GitHub, GitLab, Slack, Linear or Jira; work out why a connection says "connected" and does nothing; choose the Slack channel for notifications. |
| **`cqa-tunnel`** | The app under test only runs locally. Publish `localhost` as an HTTPS URL the runners can reach, wire it into an environment, and optionally host a browser inside the network. |

**The AI Software Factory.** The coding agent writes the code and tests it in your repo. ContextQA keeps a
few cases on the finished build that check later versions, and a person merges. Options live in
`.contextqa/factory.json` in your repo; the factory also works without that file.

| Skill | Use when |
|---|---|
| **`cqa-factory-setup`** | Set the factory up in a repo, or change its options. Reads the repo first (Node, Java or Python version, package manager, lint, types, tests, Sonar), then you take the recommended settings or choose group by group: the checks that must pass, good-practice skills, steps, approvals, credit ceiling, testing mode, ContextQA environment. Checks your ContextQA account read-only and writes `.contextqa/factory.json`. |
| **`cqa-factory`** | Take a bug, a feature or a backlog from one sentence to a tested change. One short page for the agent: build with local browser tests, try to break it, one review for medium and large items, then a few ContextQA cases on the finished build and a short receipt. Also judges saved cases that went red after an app change. Nothing is built or paid for before your "go". |
| **`cqa-spec-to-tests`** | Full testing: turn a request into numbered acceptance criteria, have ContextQA generate tests from them before any code is written, keep the ones that check a criterion, and group them into a suite and plan. |
| **`cqa-build`** | Full testing: build one item: the smallest change on a new branch, the repo's own checks, a build ContextQA can reach, a second-agent review, and a push or PR only if the options allow. |
| **`cqa-run-and-verify`** | Full testing: run an item's tests on the real build, read the evidence for each failure, tell an app bug from a test or environment problem, fix the app in capped rounds, and report pass or fail per criterion. Never changes what a test checks. |
| **`cqa-pr-impact-loop`** | For a pull request: the existing tests the change could break, run on the PR's own build, with failures fixed in capped rounds. "0 impacted" means nothing to run, never "safe". |
| **`cqa-bug-loop`** | One bug from report to verified fix: reproduce it on the real app before touching code, fix it from the evidence, re-run the regression test on the fixed build, and update the ticket only if allowed. |
| **`cqa-release-scorecard`** | After a person merges: re-run the finished items' tests once on the base branch or release environment, then a scorecard that opens with a GO / NO-GO recommendation, with a row per item, evidence links and what was not covered. |

**It works the way your repo works.** The factory builds on the runtime version your repo names, never the
newest one, and installs from your lockfile. You choose which of your own checks (lint, format, types, unit
tests, Sonar, secret scan) must pass before an item is done, which only report, and which are off. Setup can
also copy short practice skills into your repo, all or only the ones you pick: git, code style, tests, Sonar,
security and coding. Your repo's own rules always win over them.

**Proof, not promises.** A bug's test must fail on the old code first. A result counts only for the commit it ran on. Each item ends with a short receipt: what
was tested, what ContextQA caught ("nothing" is a normal answer) and what nobody checked. A page with before and after results, and contract and receipt files, are
options. Full testing also compares the approved tests at the end, so a changed check is always shown.

**More than the screen.** When a change touches them, the factory also checks the API, the saved row in your test database, the services it calls, the server log and work that finishes later. You decide per area:
automatic (the default), required, report only, or off, in the options or for one run ("also check the database", "skip the logs"). It reads a database only when it can tell that it is a test one, and never writes to it.

**It starts when you want it to.** Out of the box ContextQA is used only when you ask for it. You can also let it suggest itself where it helps, ask you for each task or once per session, or always run. Each
person can choose, and the words in your request always win.

**Cases that survive a redesign.** Saved cases are short, check outcomes and not button texts, and keep one name per control. When one goes red after an app change, the
agent first decides if the screen changed on purpose or the app is broken. A repair may change how a control is found, never what is checked.

**Two testing modes.** You pick one at setup, and can change it for one run in the prompt.

- **Standard** (the default): local tests while the agent builds, then up to 4 ContextQA cases per item on the finished build, on
  Chrome. Bugs are reproduced before the fix and checked after it.
- **Full**: standard, plus wrong input and edge cases, the same tests on the other browsers your plan
  offers (Firefox, Safari, Edge), at a phone and a tablet screen size, and API tests for items that
  change an API. It costs more credits (about 50 more for an item with 4 tests); the factory shows the
  estimate and asks before going past your credit ceiling. Say "Run the ContextQA factory on ABC-12
  with full testing" to use it once.

Full mode does not test accessibility, page speed, load or security: ContextQA's MCP
server has no tool that runs them. The scorecard always lists them under "What this run does not
cover".

**GO / NO-GO.** The scorecard opens with "Recommendation: GO" only when every required test ran and
passed on the build under test. Every test and phase gets one status: passed, failed, blocked (it
could not run: an environment gap, the credit ceiling, a phase your plan does not offer), excluded (you
left it out) or not applicable. Any failed or blocked required test makes it NO-GO, with the reason;
blocked tests are listed apart from failed ones, so you can tell a product failure from a run that
could not check. It is advice: a person still decides and merges.

In Claude Code the plugin also adds a `cqa-reviewer` subagent for medium and large items. It reads the change and tries it in the
running app, and is told never to change the code.

## What the MCP server's tools can do

This plugin connects your agent to the hosted ContextQA MCP server
(`https://mcp.contextqa.com/mcp`). It works in the ContextQA organisation you
sign in to, with your own permissions, and reaches outside it only in the ways
listed here. Besides reading, its tools can:

- **Create, change and delete** test cases and their steps, suites, plans,
  folders, environment variables, test data, global variables, elements and
  sign-in (auth) profiles.
- **Create or change, with no delete:** environments, screens, knowledge bases,
  and organisation and workspace settings. They can upload files, and accept or
  discard the test cases generated from a requirement.
- **Run work that spends credits:** test cases and plans, re-runs, crawls of your
  app, AI test generation, bug reproductions, PR impact runs and live debug
  sessions in a cloud browser against the app under test. They can also stop a
  run in progress.
- **Send messages:** invite people to your organisation by email
  (`manage_onboarding`, action `invite_team`), email a run report to the
  addresses you give (`create_test_plan`), set who gets the weekly report email
  (`manage_workspace_settings`), and choose the Slack channel that run
  notifications go to (`manage_notifications`).
- **Change access:** connect or disconnect your Linear, Jira, GitHub, GitLab or
  Slack account (`manage_integrations`), and change organisation settings
  (`manage_organization_settings`).
- **Publish to your tracker and pull requests:**
  - `manage_bug_reproduction` (actions `trigger` and `submit_info`) starts a
    reproduction that posts a comment with its verdict on the Linear, Jira or
    ClickUp ticket. Both actions ask for `confirm=true` first. Its settings
    (`update_settings`) also choose which ticket labels start a reproduction,
    and each one posts a comment the same way.
  - `manage_pr_impact` analyses a pull request on an enrolled GitHub or GitLab
    repository and posts the verdict on the pull request. Its settings
    (`update_settings`) turn the pull request comment (`postPrComment`) and the
    GitHub check (`postGhCheck`) on or off; `register_repo` and `remove_repo`
    enrol a repository or take it off.
  - `format_run_comment` and `format_fix_report` post nothing. They return the
    comment text for you or your agent to post.
- **Payments:** none. `get_credit_usage` only reads your credit balance and
  usage. No tool lists plans, returns a checkout, top-up or billing link, or
  charges anything. `manage_credit_budget` sets or clears a 24-hour cap on
  the main paid starts of your own connection; its description lists the starts
  it does not check. It moves no money.
- **Secrets:** enter them yourself in the ContextQA portal.
  `get_secret_entry_link` returns the page, and tests then refer to the value by
  name. The tools refuse a value for a password-type field or a variable named
  like a secret. They do not check other text: step text, and the headers and
  body of an API step, are saved as written, so use a stored variable there and
  never a literal password or token.
- **Exports:** `export_test_case` and `export_test_case_bundle` redact known
  secret fields, not a secret typed into other text, and `export_to_playwright`
  returns the test login in plain text. Treat exports as sensitive.

Tools that can delete or overwrite your ContextQA data are marked destructive in
their MCP annotations. Whether your agent asks before it uses one depends on the
agent and its settings.

## How to invoke

Each skill auto-triggers on prompts matching its description, or name it:

```
> /cqa-init
> /cqa-environments set up Dev, Staging and Prod with a base url
> /cqa-author from this Linear ticket: <paste body>
> /cqa-locators write the login steps, the locators are in case 1204
> /cqa-suites-and-plans build a smoke plan on chrome and edge
> /cqa-regression run the nightly plan
> /cqa-bug-repro reproduce CON-1234
> /cqa-debug result_id 1406
> /cqa-impact PR #142
> /cqa-bug-hunter https://staging.myapp.com
> /cqa-tunnel expose localhost:3000
> Fix this with ContextQA: after I edit a note, the old topic stays
> Take ABC-12, ABC-13 and ABC-15 tonight
> The ContextQA cases went red after the redesign: which are real bugs?
> /cqa-factory ABC-12 ABC-13
> /cqa-factory ABC-14 with full testing
```

For `/cqa-impact` and `/cqa-debug`, **plain pasted text is a first-class
input** — no Linear/Jira MCP required. The skills opportunistically use Linear
MCP, Jira MCP, GitLab MCP, `gh` or `glab` when present, and ask for a paste when
absent.

## Design principles

- **The server's skills are the source of truth.** The MCP ships its own
  catalogue (`list_contextqa_skills` / `get_contextqa_skill`) and serves
  whatever version it is running. These skills are workflows that *read* that
  catalogue for platform ground truth, which is why they don't go stale when the
  platform moves.
- **Investigate → plan → confirm gate → execute.** Every skill that mutates
  ContextQA state, spends credits, or writes to a live app stops at a
  confirmation gate first.
- **Parallel for breadth, sequential for depth.** Investigation dispatches
  parallel subagents in one message; execution runs one subagent per unit of
  work in batches of ≤5. Triage subagents are always read-only.
- **Name what reads as success and is not.** A `COMPLETED` run with 0 passed and
  0 failed executed nothing; `preflight: null` means "not checked", not "clean";
  `FAILED_TO_START` is infrastructure, not a red build. The skills say so rather
  than reporting a green tick.
- **Typed steps are the goal; AI steps are a bootstrap.** Except in
  `cqa-bug-hunter`, where the cases are deliberately disposable probes.
- **Secrets are gated, never incidental.** The app password usually has to reach
  the automation for QA to work — so it gets an explicit warn → permission →
  not-production check, and the alternative where the user signs in themselves
  is always offered.

## Prerequisites

These skills *call* ContextQA tools — they don't ship the tools themselves.

1. **A ContextQA account** — [contextqa.com](https://contextqa.com).
2. **The ContextQA MCP configured** in your agent (the Claude Code plugin does
   this for you). Hosted at `https://mcp.contextqa.com/mcp`.
3. **A first-run sign-in** — the first tool call opens a browser for OAuth.

`cqa-init` handles every step of this in-conversation if anything is
misconfigured.

## Examples

[`examples/ai-software-factory`](examples/ai-software-factory/): the setup, prompts and a sample review from the
AI Software Factory video series.

## Issues, contributions, ideas

- Issues and feature requests:
  [`indivatools/contextqa-skills/issues`](https://github.com/indivatools/contextqa-skills/issues)
- Source MCP server:
  [`indivatools/cqa-mcp`](https://github.com/indivatools/cqa-mcp)
- ContextQA platform: [contextqa.com](https://contextqa.com)

## License

MIT. See [`LICENSE`](LICENSE).

## Coding agent integrations

See [Devin, Cursor, Factory/Droid and MCP Registry setup](docs/agent-integrations.md). Marketplace approval and account authorization are separate from package installation.
