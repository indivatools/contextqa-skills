# Credit estimates per call

Use these to check a call against the ceiling before you make it. They are estimates, checked against
an org's credit ledger on 28 Nov 2026. After the first item, an org owner can
read real spend with `get_credit_usage`; members get a permission error there, so for them the ledger is
the only figure, and you say so.

`get_credit_usage` `action="actions"` lists the metered units for this org. If a unit's name there
shows a different price model from this table, trust the server and tell the user.

| Call | Estimate | Ledger unit | Notes |
|---|---|---|---|
| `generate_tests_from_requirements` + `start_requirements_generation` | 20 per item | requirement upload | One generation, whatever the number of tests. Also charged when ContextQA refuses the request, for example one with no page to test |
| `generate_tests_from_linear_ticket` | 20 per item | requirement upload | Fallback path for test generation |
| `reproduce_from_ticket` | 1 | `run_steps.web` | It saves a case and runs it once: billed as one web run |
| `manage_bug_reproduction` `action="trigger"` or `submit_info` | 15 | bug reproduction | The ticket pipeline (analysis plus run). A re-run of a finished reproduction can cost less; budget 15 |
| `execute_test_case`, plain steps | steps ÷ 4, rounded up | `run_steps.web` | Sign-in prerequisite steps count too: 5 steps = 2, 7 = 2, 20 = 5 (24 Dec). Charged at the start; steps that never ran are refunded. Mobile costs more: read `action="actions"` |
| `execute_test_case`, one AI step | 1, then 1 or 2 | `run_steps.web` | One step, however long it works. After its first pass ContextQA may save it as plain steps, which are then counted |
| `execute_test_case` with `browser` (full mode, `browsers`) | 2 per case per browser | `run_steps.web` | The unit counts steps run, the sign-in prerequisite included: 2 per run for a generated test with a sign-in prerequisite (18 Dec) |
| `execute_test_case` after a `viewport_id` change (full mode, `screen_sizes`) | 2 per case per size | `run_steps.web` | Same as above. The `manage_test_case` patch itself is free |
| `execute_test_case` on an API test (full mode, `api`) | 1 per case | `run_steps.api` | Read `action="actions"` if the org's price differs |
| `create_test_case`, `manage_test_step` | 0 | none | Writing a test is free; running it is not |
| `execute_test_plan`, `rerun_test_plan` | the sum of its cases | `run_steps.web` | Count the steps of each case first |
| `verify_bug_fix` | as one run of that case | `run_steps.web` | Re-runs one regression test |
| `manage_pr_impact` `action="trigger"` | 10 per analysis | `pr_impact` | One pull-request analysis |
| `manage_pr_impact` `action="run"` | 1 per impacted case | `run_steps.web` | Count the impacted cases first |
| `analyze_impact` | 0 | none | Ad-hoc impact on a diff; no enrolment needed (`cqa-pr-impact-loop` fallback) |
| A run that fails before its first step (for example a missing environment variable) | 1, maybe refunded | `run_steps.web` | Refunds are not reliable: budget it as spent |
| `manage_auth_profiles` `action="run_sign_in"` | 0 | none | No ledger row for a sign-in run |
| Root cause analysis after a failed run | 0 | `root_cause` | Automatic; a 0-credit row |
| `manage_onboarding` `action="app_details"` | ask the user | crawl | Starts a crawl of the app |
| Enabling a repository for PR impact | ask the user | code analysis | Starts a paid code analysis: **1,000 credits**, once per repository. Never a surprise: the user sees this number before a yes |
| Reads (`get_*`, `list_*`, `poll_events`, `investigate_failure`, `get_analysis`, `list_by_ticket`) | 0 | none | Not billable |

## Real spend

`get_credit_usage` `summary` and `usage_by_action` are **org-wide**: they include every other user and
agent in the org for the same days. Never report them as this run's spend. Instead:

1. Note the time of the first billable call of the run.
2. After an item (and at the end), read `action="usage"` with `from_date` and `to_date` set to today
   (`YYYY-MM-DD`) and keep only the rows from that
   time on whose unit matches a call in this run's ledger. Sum `credits_signed` (a refund is its own row).
3. If other work in the org overlaps (more rows than this run's calls explain), say the figure is an
   upper bound and give the ledger estimate next to it.

## What an item costs on the fast path

A bug with one 20-step case: 2 runs (old build, new build) = about 10 credits, less the refund for the old build's steps
after the failure. A medium feature with 3 cases of 16 steps: about 12 for one round. Plain steps cost more credits
than one AI step and save minutes and model cost. Fewer, fuller cases with a shared sign-in keep the count down.

## Example (generated tests)

A two-item run (one enhancement with 3 tests, one bug), 28 Nov: 20 (generation) + 1
(reproduction) + 3 (plan) + 1 (verify) = 25 for the factory session, and 4 for the release check
(regression test + plan). The estimate from this table was 25 + 4; the ledger said the same.

Full testing mode adds runs, not generations: the per-phase estimate is in
[testing-modes.md](testing-modes.md) "Credits".
