---
name: contextai-evaluate
license: MIT
description: >
  Set up a ContextAI evaluation for an AI or voice agent and run it: pick or
  create the project, add the spec as a document, define use cases, behaviors,
  personas and metrics, generate or write test cases, choose judges and start
  a run. Use when the user asks to test, evaluate, red team or check the
  consistency of an agent.
---

# Set up and run an evaluation

Load the `contextai` skill first if you have not: it has the safety rules.

## 1. Find the target

1. `manage_project action=list`; reuse a project when one matches.
2. `list_agents` (agents with `hasConnection: false` cannot run). If the
   agent is missing, check `manage_connection action=list`. Connections are
   created by the user in the web app, with their endpoint and credentials:
   call `get_secret_entry_link kind=connection` and hand over the link.
   `manage_agent action=create` with that `connectionId` then makes the agent.
   `manage_connection action=test` checks the handshake (a live call to the
   endpoint).

## 2. Describe what the agent should do

- `add_document` with the spec, policy or FAQ text the cases should follow.
- `manage_use_case action=create` for each job the agent does; behaviors and
  standard metrics come seeded with a new project.
- `manage_persona` for callers that matter (a voice persona's language drives
  speech recognition on phone calls).
- `manage_metric action=create` for checks beyond the standard set: a rule
  (deterministic) or a rubric (LLM judged).
- Values cases need go in `manage_variable` (non_secret or dynamic). A secret
  value is entered on the Variables page: `get_secret_entry_link
  kind=variable projectId=...`.

## 3. Make the cases

- `generate_test_cases projectId=... total=N` (spends credits; blocks up to
  about 90 seconds). Then `manage_test_case action=list` to review them.
- Or write them: `manage_test_case action=create` with scripted `turns`, or a
  dynamic case with a scenario and goals.
- Show the user a sample before running hundreds.

## 4. Choose judges and run

1. `manage_judge_preset action=list`; a run refuses to start with no judges,
   so use the project or workspace default, or pass `judgePresetId`.
2. Confirm with the user: project, agent, how many cases, run `type`
   (evaluation, determinism or redteam), and that it calls the real agent
   (and places calls for a voice agent).
3. `start_run`. Keep the `runId` and `webUrl` it returns.
4. Poll `get_run` until `completed`, then follow `contextai-results`.

If `start_run` refuses, it says why (connection unreachable, no judges, no
runnable case). Fix that and call it again; do not loop.
