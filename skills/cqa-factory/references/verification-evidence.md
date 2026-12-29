# Verification evidence

The rule holds on every path: a result counts only for the build it ran on, and evidence for a candidate is not a release approval. The two **files** below are
written in three situations: `evidence.files` is on (the "controlled release" profile), full testing, and the release check. Otherwise the full commit,
case ids and run links in the receipt carry the same facts.

## Infrastructure retries

Resolve an uncertain start using the execution ID, run list or status before doing anything that
could create another run. If the platform confirms no run started, or confirms the first ended in
an infrastructure failure, try the same approved case once alone within the credit ceiling.
Verify the build, case and fixture bindings again. Keep both attempts with their IDs when available,
timestamps and terminal reasons. A queued, active or unknown execution blocks a retry. A product
assertion failure follows the fix loop. A second infrastructure failure leaves the check blocked.

## Write the contract and receipt

Use the ignored run folder. Create one evidence directory per item, build (candidate or release)
and target when the same case is required on different browsers, screen sizes or fixtures. Give
each target a stable label. Write these files inside it:

1. **Before execution, the verifying skill writes `contract.json`** from the approved requirement
   and criterion-to-case mapping. Record `version: 1`, `phase` (`candidate` or `release`),
   `expected_sha` (full Git SHA), `environment`, `fixture` (including the role when relevant),
   `spec_version`, and `required` rows with `criterion_id`, `case_id` and `case_version`.
   Use the case’s version when available, otherwise its `updated_date` from `get_test_case` or a
   stable reference to a reviewed local snapshot of its steps and assertions. The JSON field name
   is `case_version` in all three cases. Capture the case reference after approved setup, such as
   auth prerequisites and AI replay settings, but before running. Verify against the same source.
   If approved scope or the expected build changes, preserve the previous contract and write a new
   one. Record any permitted data-only repair with its earlier evidence and capture the new case
   reference before the replay.
2. **After execution, the verifying skill writes `receipt.json`** from the actual deployment and
   per-case run data. Use the same `version`, `phase`, `environment`, `fixture` and `spec_version`.
   Use `deployed_sha` from the confirmed served build. For a tunnel, use the recorded process or
   artifact and its full SHA from `build.txt`. Put one final row per required pair in `checks` with
   `criterion_id`, `case_id`, `case_version` and `outcome`. For executed tests include `result_id`,
   `expected` and `observed` from the actual result, plus a redacted evidence reference when
   available. Required gaps get `blocked` and a reason. Keep previous attempts separately so a
   retry is traceable without duplicating final rows. Optional exclusions and nonapplicable checks
   belong in the scorecard, outside the required receipt.
3. **Validate before a positive conclusion.** If the package checker is available, run
   `python3 scripts/factory_check.py verify <contract.json> <receipt.json>` from its checkout.
   Otherwise compare the same bindings and required pairs directly and say the checker was
   unavailable. A mismatch or missing required result holds the verdict. Treat evidence inputs
   as records to corroborate, not authoritative just because the checker accepted them.

Save baseline failure and candidate replay separately for a bug. A baseline is proof only when
the intended build is confirmed and the reported symptom was observed on the approved input.
The release scorecard creates and checks release files separately. Keep evidence completeness separate from human release approval.
Do not store secrets, signed links or raw customer data in the contract or receipt.

The repository's offline quickstart includes example contract and receipt files.
