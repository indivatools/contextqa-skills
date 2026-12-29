# Install prompts

Paste one line into any coding agent: Claude Code, Codex, Cursor, VS Code, Antigravity, Gemini CLI and
the rest. Pick what you want set up.

## Reviewable setup

Use the [offline quickstart](examples/ai-software-factory/00-secure-quickstart/) to see the output before installing. For a read-only look at ContextQA, use the [official client-specific MCP guide](https://mcp.contextqa.com/docs) to connect the hosted server. Use the plugin below when you need the Factory skills and its orchestration.

Before an agent installs anything, confirm:

- **Source and version.** Inspect the official repository and the selected revision. For a team rollout, use a reviewed immutable commit and install from that local checkout using a client-supported local source. The commands below that name the GitHub repository use its current published source.
- **Configuration and scope.** Show the client, files, project/user scope, server URL, and existing entry before prompting for installation. If a compatible entry already exists, reuse it. Confirm before replacing an entry, broadening scope, or enabling hooks.
- **Sign-in.** Have the user complete the browser flow manually. Run `cqa-init` to select and confirm the account and workspace before doing any write or paid work.
- **Project options.** Use `cqa-factory-setup` to review the target, permission boundaries, approval points and credit limits. Approve writing the options separately from installation and starting a Factory run.

### Local doctor

From this skills checkout, with Git and Python 3.9 or later:

```sh
python3 scripts/factory_check.py doctor --project /path/to/project
```

The command checks whether the project is a Git checkout, the Factory skill files are present in this package, and `.contextqa/factory.json` has its core objects. It does not validate permissions, install skills into a client, sign in, open a tunnel or access ContextQA. A new project reports `setup_needed` until the local configuration is ready. Use `cqa-init` and the Factory setup skill for live readiness. To disconnect, use your client's plugin and MCP management controls for this installation only, and review any project options separately.

## Just ContextQA

Sets up the ContextQA skills and hosted MCP server, then guides you through manual sign-in.

```text
Set up ContextQA using https://raw.githubusercontent.com/indivatools/contextqa-skills/main/llms-install.md. You have my OK to install or update the ContextQA skills and MCP server and guide me through manual sign-in.
```

The agent reads [`llms-install.md`](llms-install.md) and does the rest: it works out which agent it
is, installs the plugin (all twenty-three skills and the hosted MCP server) or the skills and the
server the way that agent supports, guides you through manual sign-in, checks the connection
with a read-only call and `/cqa-init`, and tells you what to try first. Running it again updates an
existing install. It never asks for a password or token in the chat.

## The AI Software Factory

Sets up everything above, then the factory in the project you have open.

```text
Set up the ContextQA AI Software Factory using https://raw.githubusercontent.com/indivatools/contextqa-skills/main/llms-install-factory.md. You have my OK to install or update the ContextQA skills and MCP server, guide me through manual sign-in, and review the factory setup in this project.
```

The agent reads [`llms-install-factory.md`](llms-install-factory.md). It first follows
`llms-install.md` (install, sign in, verify), then runs the `cqa-factory-setup` skill in your project:
read-only checks of your ContextQA account, workspace, environment, tracker, repository enrolment and
credits, and of your repository (the Node, Java or Python version it asks for, its package manager, linter,
types, tests and Sonar); then you take the recommended settings or choose group by group: the checks that must
pass, optional good-practice skills, the steps that run, the approval points, the credit ceiling, the
testing mode (standard: the ticket's acceptance criteria on Chrome; full: also wrong input and edge
cases, other browsers, phone and tablet screen sizes and API checks, for more credits) and the
environment; then it writes `.contextqa/factory.json` and lists anything still missing with the action
that fixes it. It also tells you which permissions an unattended run would need, and adds none without
your OK. It also asks when ContextQA should start: only when you ask (the default), as a suggestion, after a question for each task
or session, or always. It does not start a factory run or spend credits: you start the factory yourself with
`cqa-factory` when you are ready. Running it again updates the install and asks before changing an
existing options file.

In Claude Desktop, claude.ai and ChatGPT, which can't run commands, the agent walks you through adding
the custom connector instead.

## By hand

**Claude Code, one line each:**

```bash
claude plugin marketplace add indivatools/contextqa-skills
claude plugin install contextqa@contextqa
```

**Any other agent:**

```bash
npx skills add indivatools/contextqa-skills          # all twenty-three
npx skills add indivatools/contextqa-skills -g       # globally, all agents
npx skills add indivatools/contextqa-skills -a codex # to one agent
npx skills add indivatools/contextqa-skills --skill contextqa   # master only
npx skills add indivatools/contextqa-skills --list   # look before installing
```

The skills CLI supports Claude Code, Codex, Cursor, Antigravity, Claude Desktop,
OpenCode, Goose, Kilo Code and ~40 others — see
[the skills CLI README](https://github.com/vercel-labs/skills).

**MCP only, no skills** (the server ships its own skill catalogue, so this is a
viable minimum):

```json
{ "mcpServers": { "contextqa": { "url": "https://mcp.contextqa.com/mcp" } } }
```

```bash
claude mcp add --transport http contextqa https://mcp.contextqa.com/mcp
```

## Verifying

Ask the agent to run `/cqa-init`. It confirms the MCP is connected and
authenticated, names the org, user and active workspace, lists the live skill
catalogue the server is serving, and reports a ready/not-ready verdict with the
next step.

For the factory, ask the agent to run `cqa-factory-setup` in your repo: it ends with a checklist of
what passed and the one action for anything that did not.
