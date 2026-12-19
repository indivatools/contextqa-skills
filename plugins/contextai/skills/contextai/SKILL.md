---
name: contextai
license: MIT
description: >
  Drive ContextAI, the ContextQA product that tests AI agents and voice agents,
  from any assistant through the hosted ContextAI MCP server. Use when the task
  is to evaluate a chatbot, an LLM agent or a phone voice agent: set up a
  project, its use cases, behaviors, personas, metrics and judges, generate or
  write test cases, start a run against an agent, and read the scored results.
  This is the entry skill: it explains how ContextAI fits together and routes
  to contextai-evaluate, contextai-results or contextqa-platform-e2e.
---

# Evaluate AI and voice agents with ContextAI

ContextAI runs test conversations against an agent you already have (a custom
HTTP endpoint, Salesforce Agentforce, Amazon Bedrock or Lex, Amazon Connect,
Azure, Snowflake Cortex, or a real phone number) and scores every reply with
metrics: deterministic rules and LLM judges. Everything here acts on a real
workspace. There is no sandbox mode, so orient before you write.

## Connect

The server is `https://ai.contextqa.com/api/mcp` (Streamable HTTP, OAuth). The
sign in is the same ContextQA account the user already has, with the same SSO,
and the user picks the workspace in the browser. Never ask for a token.

## How the objects fit

```
Connection (credentials, workspace level) <- Agent (what a run targets)
Project (one test definition)
  ├── Use cases          what the agent is for; drive generation
  ├── Behaviors          how a case pushes (happy path, edge, adversarial)
  ├── Personas           who the simulated caller is (voice, language)
  ├── Metrics            how each reply is scored (rules or LLM judge)
  ├── Variables          {{key}} values; secrets live in the web app
  ├── Knowledge bases    grounding for judges
  ├── Test cases         scripted turns, or a dynamic scenario with goals
  └── Runs               one project against one agent, judged by a panel
```

Read before you write: `manage_project action=list`, then `get` the project,
`list_agents`, `manage_test_case action=list` (paginated: follow `hasMore`).

## Rules that keep the user safe

- **Secrets never go through chat.** No tool accepts a key, client secret,
  token, password or auth header. When a connection, knowledge base or secret
  variable needs one, call `get_secret_entry_link` and give the user the link
  and steps. Never ask them to paste the value.
- **A run talks to the real agent.** `start_run` calls the agent under test,
  which may act in the user's own systems (book, refund, cancel). A voice
  agent run places real phone calls; an SMS agent run sends real texts.
  Confirm the project, agent and case count with the user before you start.
- **Runs, generation and `evaluate_answer` spend credits.** Say so before you
  call them, and never retry one blindly after a timeout: list first
  (`list_runs`, `manage_test_case action=list`) to see whether it took.
- **Nothing is deleted for good.** `archive` hides a row until `restore`.
  `stop_run` is final for that run.

## Route to the right skill

| Task | Skill |
| --- | --- |
| Build or extend an evaluation and run it | `contextai-evaluate` |
| Read a run, explain failures, compare runs | `contextai-results` |
| Test an app with ContextQA and its AI agent with ContextAI together | `contextqa-platform-e2e` |
