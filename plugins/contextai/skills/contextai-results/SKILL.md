---
name: contextai-results
license: MIT
description: >
  Read and explain ContextAI run results: overall verdict, metric, behavior
  and use case breakdowns, latency, the worst failing cases with judge
  reasoning, determinism divergence and red team findings. Use when the user
  asks how an agent did, why cases failed, or how two runs compare.
---

# Read and explain results

1. Find the run: the `runId` the user gives, or `list_runs` filtered by
   `projectId`, `agentId`, `status` or `type`. A friendly name is not an id.
2. `get_run` for status. Results exist only once it is `completed`; a
   `failed` or `stopped` run is not a quality verdict, so report it as such.
3. `get_run_results` for the scored report. Lead with the verdict and pass
   rate, then the metrics and use cases that failed most, then two or three
   failing cases quoting the judge's reasoning.
4. Link the run page (`webUrl` from `get_run`) for transcripts, recordings
   and per turn audio: the MCP results leave raw transcripts and audio out on
   purpose.

To compare runs, read both results and compare the same metrics and use
cases; say when the case sets differ, since a different set explains a
different rate.

To score one conversation the user already has, without a run,
`evaluate_answer` takes the project and the messages (when the workspace has
it switched on). It spends credits and stores the result for 90 days.

Do not start a new run to "check again" unless the user asks: it calls the
real agent and spends credits.
