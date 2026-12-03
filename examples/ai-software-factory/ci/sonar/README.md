# Connect a Sonar finding to the behavior a fix must preserve

A green scan alongside a behavioral regression, and the finding linked check that catches it.

> **Status: synthetic example.** Every Sonar response, GitHub check, ID and run in this folder is simulated.
> It is not a live Sonar finding, not a certified Sonar integration, and it does not imply a partnership.
> The offline steps below were run on December 3, 2026. The live steps at the end have not been run yet.

A refactor clears Sonar's quality gate. The same refactor breaks the run report: when step 3 of 5 fails, steps 4
and 5 now show as **passed** even though they never ran. Sonar is right that the code is cleaner. It cannot see
what the user sees.

The test the diff picks still passes too, because it only covers a run where every step succeeds. This example
fixes that gap. It maps the Sonar finding the refactor resolved to the behavior the fix must preserve, which adds
the "stop on the first failure" case. Then it asks for two verdicts on the same commit: Sonar's, and ContextQA's.
Neither one overrides the other.

| Candidate | Sonar | Case 102, all steps pass | Case 101, stop at step 3 | Decision |
|---|---|---|---|---|
| Regressed | green | passed | **failed** | `NO-GO` |
| Corrected | green | passed | passed | `GO` |

## What you need

- Python 3.9 or newer. Nothing else: no packages, no accounts, no tokens, no network.
- About five minutes.

## 1. Get the files

```bash
git clone --depth 1 https://github.com/indivatools/contextqa-skills.git
cd contextqa-skills/examples/ai-software-factory/ci/sonar/sonar-verification
```

Keep `contextqa-merge-gate.py` one folder up, next to `sonar-verification/`. The verifier loads it from there.

## 2. Run the demo

```bash
python3 -B demo.py
```

The output, as recorded on December 3, 2026:

```text
Offline demonstration using simulated provider evidence
Regressed candidate | Sonar green | NO-GO
  101 FAILED | passed, passed, failed, passed, passed
  102 PASSED | passed, passed, passed, passed, passed
  Diff-selected [102] | added by finding [101]
Corrected candidate | Sonar green | GO
  101 PASSED | passed, passed, failed, unexecuted, unexecuted
  102 PASSED | passed, passed, passed, passed, passed
  Diff-selected [102] | added by finding [101]
```

How to read it:

- **Sonar green** on both lines. The simulated Sonar check passed and Sonar reports the original finding as fixed.
- **Case 101** is a run that fails at step 3. The regressed build shows steps 4 and 5 as passed, so the case fails.
  The corrected build shows them as unexecuted, so the case passes.
- **Case 102** is a run where all five steps pass. It passes on both builds. If it were the only case, the
  regression would ship.
- **Diff-selected [102] | added by finding [101]**: the diff alone chose case 102. The finding mapping added 101.

## 3. Run the verifier tests

```bash
python3 -B -m unittest discover -v
```

Expected last lines:

```text
Ran 13 tests in 0.004s

OK
```

These 13 tests check the verifier itself: a stale commit, a check from the wrong app, a receipt for a different PR,
a finding Sonar did not confirm, a missing case, and so on. They are not 13 browser tests of an application.

## 4. See where case 101 comes from

The mapping lives in [`policy.example.json`](sonar-verification/policy.example.json). Each Sonar finding names its
rule, its component, and the acceptance criteria the fix must keep, with the ContextQA case IDs that prove them:

```json
"example-finding": {
  "component": "example_run_results:src/run_results.py",
  "rule": "python:S3776",
  "criteria": {
    "RR-01 Stop on first failure and display the remaining steps as unexecuted": [101],
    "RR-02 Display every successful step when all five execute": [102]
  }
}
```

Ask the verifier which cases a fix for that finding needs, given what the diff already selected:

```bash
echo '[102]' > baseline.json
python3 -B verify.py plan --policy policy.example.json --finding example-finding --baseline baseline.json
```

```json
{
  "baseline_cases": [
    102
  ],
  "added_cases": [
    101
  ],
  "required_cases": [
    101,
    102
  ]
}
```

A finding with no reviewed mapping is a setup gap, not a pass:

```bash
python3 -B verify.py plan --policy policy.example.json --finding unknown-key --baseline baseline.json
```

```json
{
  "decision": "NO-GO",
  "reasons": [
    "Invalid or incomplete inputs: Missing approved workflow mapping for unknown-key"
  ]
}
```

The command exits with code 1, so a CI step that runs it fails.

## How the gate decides

`verify.py` returns `GO` only when every one of these holds for the same repository, pull request and commit.
Anything it cannot confirm becomes a reason, and any reason means `NO-GO`.

| Check | Comes from |
|---|---|
| Exactly one Sonar check from the configured app, on this PR and commit, completed with success | GitHub check runs |
| The Sonar check links to the configured Sonar project and this PR | The check's details link |
| Sonar reports each original finding as fixed, with the same rule and component as the mapping | Sonar issues API |
| Exactly one ContextQA impact check from the configured app, completed with success | GitHub check runs |
| The ContextQA receipt is for this repository, PR, commit and test environment | ContextQA receipt |
| Every required case (diff selected plus finding mapped) passed on the deployed build, with no failed or incomplete steps | ContextQA receipt |
| Review approved, required checks passed, no open failures | ContextQA receipt, through `contextqa-merge-gate.py` |
| The PR head and both checks did not change while the gate was reading them | GitHub, read twice |

## When the gate says no

| Reason starts with | What it means | What to do |
|---|---|---|
| `Case 101 lacks a verified passing result` | A required case failed or did not run on this build | Fix the behavior, deploy, run the cases again |
| `Missing approved workflow mapping` | Nobody has mapped this finding to the behavior it protects | Add the finding to the policy with its criteria and case IDs, then have it reviewed |
| `Sonar did not confirm the original finding` | Sonar still reports the finding open, or its rule or component changed | Check the Sonar PR analysis; do not override it with a functional pass |
| `Missing or ambiguous sonar check` | No Sonar check, or more than one, from the configured app on this commit | Wait for the analysis to finish, or fix the app ID in the policy |
| `Ship receipt belongs to a different candidate` | The test evidence is for another PR, commit or environment | Run the cases on the commit you are about to merge |
| `Candidate or provider checks changed during verification` | Someone pushed, or a check reran, while the gate was reading | Run the gate again |

Incomplete evidence is always `NO-GO`. A missing mapping, a missing case or an unreadable API never counts as a pass.

## Using it on a real pull request (not yet run live)

> The steps in this section follow the code in `verify.py`, but nobody has run them against a live Sonar project
> yet. Treat them as a starting point. If you try them, open an issue with what you saw.

1. Copy `policy.example.json` and fill in your GitHub repository, your Sonar project key, the Sonar check name and
   app ID that post on your PRs, the ContextQA check name and app ID, and your ContextQA test environment ID.
2. For each Sonar finding a PR will fix, add its rule, component and the criteria with ContextQA case IDs.
   Review the mapping like code.
3. Export the ContextQA receipt for the PR. Its shape is the `receipt()` function in
   [`demo.py`](sonar-verification/demo.py).
4. In CI, after Sonar and ContextQA have both reported on the commit:

   ```bash
   export GITHUB_TOKEN=...   # read access to checks and pull requests
   export SONAR_TOKEN=...    # read access to the Sonar project
   python3 -B verify.py verify --policy policy.json --finding <finding key> \
     --pr <PR number> --head <full commit SHA> --receipt receipt.json
   ```

   It prints a JSON report and exits 1 on `NO-GO`.

Limits today: the script only talks to `sonarcloud.io` and `sonarqube.us`, not to a self hosted SonarQube Server.
It reads GitHub check runs, so it needs GitHub as the code host.

## Run a joint pilot on a real fix

The offline example proves the gate logic, not a real remediation. To get there, pick one real Sonar fix in a
nonproduction application and run it end to end:

1. Record the original finding key, its rule, its component, and the behavior the fix must preserve.
2. Bind that behavior to reviewed ContextQA cases. Keep the cases the diff selected, and add the mapped ones.
3. Deploy the exact revision under test.
4. Collect the Sonar analysis for that PR and the case level ContextQA results for that revision.
5. Exercise a known behavioral failure, then its correction, and keep both results.

Keep incomplete evidence at `NO-GO`. Never use a functional pass to override Sonar's verdict.

A real pilot also needs trusted finding mappings, the deployment identity, and case and result exports from the
Sonar installation you use. An earlier inspection of a real PR was incomplete, so it is not offered here as proof
of a verified remediation. A customer case study needs a shared customer use case and that customer's approval.

## Next

- Run the offline example above, then try the same loop on your own app:
  [set up ContextQA in your coding agent](../../../../llms-install.md).
- The rest of the series: [AI Software Factory examples](../../README.md).
