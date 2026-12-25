# The stage path

For full testing, ticket reproductions in a tracker, and tests that ContextQA generates. Standard testing uses
[fast-path.md](fast-path.md) instead.

## Order per item

The look and the card come first here too ([go-card.md](go-card.md)): the criteria, the tests planned per phase, the address, the data and the credits for
all phases. The guards ([guards.md](guards.md)) run after the item's own tests, and the run ends with the proof page ([proof-page.md](proof-page.md)).

Before the card, for every item, the risk check (section 5, no credits): a risky item is `needs human` before
any credit check, so a low balance never hides it as "credit ceiling".

Features and enhancements:

| Stage | Skill | Option |
|---|---|---|
| Spec and tests | `cqa-spec-to-tests` | `steps.spec`, `steps.tests` |
| Tests on the old code | `cqa-run-and-verify`, section 1b | `steps.run` |
| Build | `cqa-build` | `steps.build` |
| Run on the build | `cqa-run-and-verify` | `steps.run` |
| Full-mode phases (full mode only) | `cqa-run-and-verify`, section 6 | `testing.*` |
| PR impact | `cqa-pr-impact-loop` | `steps.pr_impact` |

In full mode, `cqa-spec-to-tests` also writes the wrong-input and API criteria, and the phases run on
the same build after the acceptance tests pass. What each phase does, and what full mode does not
cover: [references/testing-modes.md](testing-modes.md).

Bugs:

| Stage | Skill | Option |
|---|---|---|
| Reproduce, fix, verify | `cqa-bug-loop` | `steps.bug_repro`, `steps.build`, `steps.verify` |
| PR impact | `cqa-pr-impact-loop` | `steps.pr_impact` |

At the end of the run: the scorecard (`cqa-release-scorecard`, `steps.scorecard`). Its release check
needs the merged build, and a person merges, so the release check is a **separate invocation** after
the merge. This run ends at "PRs ready" with a scorecard that says "release check: not run yet".

Order for one bug: reproduction verdict → cause named (file and line) → first code change → verify. Write the
time of each to the board. A slow reproduction is not a reason to start on the code: build another item
meanwhile. Nothing else to do → keep waiting until `limits.run_timeout_minutes`, then ask.

Order, to keep ContextQA busy and the served build steady:
1. Start the slow ContextQA work for every item first (test generation, bug reproductions). They run
   in parallel on ContextQA's side. Send the calls one at a time.
2. Build features and enhancements while they run; a bug waits for its own verdict. Build the first item in the repo folder. Build every other item in its own
   `git worktree` (`git worktree add ../<repo>-<id> -b <branch> <base>`), so the build the URL serves
   never changes under a running test.
3. The tests' run on the old code comes before the first item's build is served. Tests of several items can
   share that one time.
   With one served URL (`tunnel`), runs take turns: serve an item's build, run its tests, and only
   when they finish serve the next item's build. With `preview`, each branch has its own URL and runs
   can overlap.
4. Within a plan, cases run `limits.parallel_runs` at a time (`cqa-spec-to-tests`, section 5).
