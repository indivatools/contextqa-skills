# ContextAI Agent Skills

Test AI agents and voice agents from Claude, ChatGPT, Codex, Cursor or any MCP
client. ContextAI runs test conversations against the agent you already have,
scores every reply with rules and LLM judges, and reports where it fails. This
plugin bundles four skills and the hosted ContextAI MCP server
(`https://ai.contextqa.com/api/mcp`).

ContextAI is part of ContextQA. It uses the same account and the same SSO sign
in as ContextQA's test automation, and the companion
[`contextqa` plugin](../../README.md) covers web, mobile and API app testing.
Install both to test an app and the agent inside it as one release check.

## Install

```bash
# Claude Code: add the marketplace once, then install either plugin or both
claude plugin marketplace add indivatools/contextqa-skills
claude plugin install contextai@contextqa

# Codex
codex plugin marketplace add indivatools/contextqa-skills
codex plugin add contextai@contextqa
codex mcp login contextai
```

Claude (claude.ai) and ChatGPT: add `https://ai.contextqa.com/api/mcp` as a
connector or app, then sign in.

Sign in opens in your browser (OAuth 2.1). Pick the workspace there. No API key
or token is needed or accepted.

## What's in the box

| Skill | Use it to |
| --- | --- |
| `contextai` | Learn how ContextAI fits together and its safety rules; routes to the others |
| `contextai-evaluate` | Set up a project, cases, metrics and judges, and start a run |
| `contextai-results` | Read a run, explain failures, compare runs |
| `contextqa-platform-e2e` | Test an app with ContextQA and its agent with ContextAI together |

## What the MCP server's tools can do

The server acts only in the ContextAI workspace you sign in to, with your own
permissions. Besides reading, its tools can:

- **Create and change** workspace data: projects, use cases, behaviors,
  personas, test cases, metrics, judge presets, agents, variables and documents
  (`manage_*`, `add_document`, `generate_test_cases`, `import_files`).
  Connections and knowledge bases are created in the ContextAI web app; the
  tools can tune a connection's timing and concurrency settings and rename or
  archive them.
- **Archive and restore.** `archive` hides a row from lists and runs until
  `restore` brings it back. No tool deletes anything for good.
- **Call your agent under test.** `start_run` sends test conversations to the
  agent you chose, which may act in your own systems (for example book,
  refund or cancel). For a voice agent it **places real phone calls** to the
  configured number; for an SMS agent it **sends real text messages**. A
  project with a staging hook calls your reset endpoint before each case.
  `stop_run` ends a run for good.
- **Make live test calls.** `manage_connection` and `manage_knowledge_base`
  with `action=test` call the endpoint you configured once to check it works.
- **Download files you point to.** `import_files` and `manage_variable
  action=create_file` fetch from an https URL you give.
- **Spend credits.** Runs, test generation, file descriptions and
  `evaluate_answer` use your workspace's credits. `evaluate_answer` may send
  the answer to a web search provider when one of your metrics uses web search.
- **Send messages:** none. No tool sends email or chat messages or posts
  anywhere.
- **Change access:** none. No tool invites people or changes members, roles or
  sign in settings.
- **Payments:** none. No tool shows plans, returns a checkout or billing link,
  or charges a card.
- **Secrets:** no tool accepts a key, client secret, token, password or auth
  header, or an agent's endpoint, request templates or phone numbers (any of
  them can carry a credential). `get_secret_entry_link` returns the ContextAI
  page where you set them.

Every tool that overwrites, archives or calls an outside system says so in its
MCP annotations, so an assistant that confirms such actions asks you first.

## Examples

```text
List my ContextAI projects and show the agent, metrics and number of test
cases in each. Make no changes.
```

```text
In the "Refunds bot" project, add a use case for partial refunds, generate 20
test cases for it, and show me five before saving anything else.
```

```text
Run the "Refunds bot" project against the staging agent with the default
judges, wait for it to finish, and explain the three worst failures.
```

## Privacy, terms and support

- Privacy policy: https://contextqa.com/privacy-policy/
- Terms: https://contextqa.com/terms-and-conditions/
- Documentation: https://learning.contextqa.com/contextai-mcp/contextai-mcp
- Issues and support:
  [`indivatools/contextqa-skills/issues`](https://github.com/indivatools/contextqa-skills/issues)

## License

MIT. See [LICENSE](LICENSE).
