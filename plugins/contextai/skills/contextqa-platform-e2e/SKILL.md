---
name: contextqa-platform-e2e
license: MIT
description: >
  Test a product end to end across ContextQA and ContextAI with one sign in:
  ContextQA tests the web, mobile or API app, and ContextAI tests the AI or
  voice agent inside it. Use when a change touches both an app and its
  assistant, or the user wants one release check that covers the UI flow and
  the agent's answers.
---

# One platform: the app and its agent

ContextQA and ContextAI share one account and one SSO sign in, so a user who
connected one can connect the other without new credentials. Each has its own
MCP server:

| Surface | Server | Plugin |
| --- | --- | --- |
| Web, mobile and API test automation | `https://mcp.contextqa.com/mcp` | `contextqa` |
| AI and voice agent evaluation | `https://ai.contextqa.com/api/mcp` | `contextai` |

## Flow

1. Check which servers are connected. If one is missing, tell the user to add
   it (install the other plugin from the same marketplace, or add the URL as a
   connector) and sign in with the same account.
2. App side: use the `contextqa` skills to run the suite or plan that covers
   the flow (for example checkout or booking) and read its verdict.
3. Agent side: use `contextai-evaluate` to run the project that covers the
   same journey through the agent (the same refund policy, the same booking
   rules), then `contextai-results`.
4. Report one release verdict with both halves, and link both run pages. Say
   which half failed; do not average them.

Both halves run against real systems and spend credits in their own product.
Confirm before starting either, and never paste a secret into chat: each
product has its own `get_secret_entry_link`.
