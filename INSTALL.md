# Install prompt

Paste this one line into any coding agent: Claude Code, Codex, Cursor, VS Code, Antigravity, Gemini
CLI and the rest.

```text
Set up ContextQA using https://raw.githubusercontent.com/indivatools/contextqa-skills/main/llms-install.md. You have my OK to install or update the ContextQA skills and MCP server and sign me in.
```

The agent reads [`llms-install.md`](llms-install.md) and does the rest: it works out which agent it
is, installs the plugin (all fifteen skills and the hosted MCP server) or the skills and the server
the way that agent supports, opens the ContextQA sign-in in your browser, checks the connection with a
read-only call and `/cqa-init`, and tells you what to try first. Running it again updates an existing
install. It never asks for a password or token in the chat.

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
npx skills add indivatools/contextqa-skills          # all fifteen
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
