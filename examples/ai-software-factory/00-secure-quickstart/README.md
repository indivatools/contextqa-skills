# Start with one verified change

Use a disposable checkout and synthetic data. The offline exercise needs Git and Python 3.9+ from this skills repository. It demonstrates how the Factory treats evidence for a candidate build and keeps release approval separate. It requires no account or execution credits.

## 1. Run the offline example

From the skills checkout root:

```sh
python3 scripts/factory_check.py verify \
  examples/ai-software-factory/00-secure-quickstart/contract.json \
  examples/ai-software-factory/00-secure-quickstart/candidate-pass.json

python3 scripts/factory_check.py verify \
  examples/ai-software-factory/00-secure-quickstart/contract.json \
  examples/ai-software-factory/00-secure-quickstart/candidate-stale.json
```

The first exits 0 with `evidence_complete`. The second exits 1 with `hold` because the preview served a different commit even though its checks say passed. Invalid JSON or invocation exits 2. All files contain synthetic evidence. The checker validates the supplied inputs and does not authenticate the underlying provenance, fetch artifacts, call ContextQA, or approve a release.

## 2. Connect a trusted checkout

1. Choose one supported coding client and review its [official ContextQA MCP setup](https://mcp.contextqa.com/docs). MCP-only is enough for exploring the product. For the full workflow, install the Factory skill pack using the reviewed version in [INSTALL.md](../../../INSTALL.md).
2. Add the server configuration with your client, then complete sign-in manually. Use `cqa-init` to confirm the signed-in account, workspace and the necessary tools. Review which project files setup will write before using `cqa-factory-setup`.
3. From the skills checkout, run `python3 scripts/factory_check.py doctor --project /path/to/your-project`. This reads Git and the local configuration structure. `local_ready` says nothing about live permissions or preview reachability. An unconfigured project returns `setup_needed`.
4. Choose one workflow profile below and review the actions and usage limits. Start with one item and keep the PR check advisory until the team has observed pass, fail and blocked cases.

| Profile | Start with | Keep this evidence |
| --- | --- | --- |
| Bug fix | One reproducible report. Confirm expected behavior and the failing baseline before changing code. | Baseline failure, unchanged case version, and candidate replay on the exact deployed revision. |
| Feature | One spec and a bounded preview. Agree on observable acceptance criteria before coding. | Approved criteria and case versions, candidate result from the deployed PR SHA, and a separate run on the release SHA when required. |
| Controlled release | An existing policy, independently approved scope, explicit security checks, and a named approver. | The feature evidence plus required CI/security checks, blocker dispositions, change or rollback plan, and human approval. |

These profiles are setup recipes for the existing stages. Review their choices in `.contextqa/factory.json` with the person responsible for the project.

## 3. Try one live task after reviewing scope

> Set up the Factory for one feature in this repository. Show me the target environment, test identity, allowed writes, CI checks, approval points and credit ceiling before changing configuration. Verify the approved task-persistence scenario on the PR preview. Bind the evidence to the commit served by the preview. Hold if the build or result cannot be verified. Leave the release decision with the named reviewer.

Then explicitly start `cqa-factory` with the approved ticket. Keep the candidate and release results separate. If a test was blocked, record what prevented execution and what will unblock it. Never silently weaken the acceptance assertion to make an earlier result pass.

## Applying the evidence contract

Prepare the contract from the reviewer-approved specification and existing case versions. Record the served revision using your deployment system or a trusted build identity endpoint. Use the actual test and build outputs to prepare the receipt. The Factory skills write both files
per verification target as described in [Verification evidence](../../../skills/cqa-factory/references/verification-evidence.md). Store references rather than embedding credentials, customer data, logs or traces in public output. A receipt authored entirely by the implementation agent is still a claim until independently corroborated.

This example borrows the install, diagnose, choose a workflow and verify sequence from [AWS AI-DLC](https://github.com/awslabs/aidlc-workflows). Run ContextQA alongside the repository’s normal verification jobs. Working with any specific AI-DLC release or extension requires its own integration test.
