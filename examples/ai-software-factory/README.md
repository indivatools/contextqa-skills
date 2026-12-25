# AI Software Factory: the setup and prompts from the videos

The files behind the YouTube series
[AI Software Factory: From Ticket to Tested Release](https://www.youtube.com/playlist?list=PLRDw--gDPnSk),
so you can run the same loop on your own app.

**New to the Factory?** Start with the [secure quickstart](00-secure-quickstart/) for the offline acceptance example, local doctor, and bug fix, feature, and controlled release profiles.

| # | Video | What's in the folder |
|---|---|---|
| 1 | [Add an AI QA Engineer to Your Existing App](https://youtu.be/CIH8QBKf6To) | [Setup steps, Docker Compose override, MCP connect](01-ai-qa-engineer-setup/) |
| 2 | [From Bug Report to Verified Fix with AI](https://youtu.be/kmhSIRRvajs) | [Reproduce, fix and verify prompts, ticket template](02-bug-report-to-verified-fix/) |
| 3 | [Keep Your Tests in Sync with Every Pull Request](https://youtu.be/_digr2k99iI) | [GitHub connection, PR impact setup, prompts](03-tests-in-sync-every-pr/) |
| 4 | [AI Pull Request Review](https://youtu.be/kzq8G4DtBU8) | [Review prompt and a sample review](04-ai-pr-review/) |
| 5 | [From Feature Spec to Tested Release](https://youtu.be/LVNpB7ZHre4) | [Feature workflow](https://contextqa.com/ai-software-factory/spec-to-tested-release/?utm_source=github&utm_medium=developer_referral&utm_campaign=contextqa_skills&utm_content=factory_examples_feature) |
| 6 | [15 Real Bugs, 9 Verified Fixes](https://youtu.be/y6GmZUF_XRc) | [Backlog triage walkthrough](https://contextqa.com/ai-software-factory/bug-backlog-triage/?utm_source=github&utm_medium=developer_referral&utm_campaign=contextqa_skills&utm_content=factory_examples_triage) |
| 7 | [Five Jobs, One Command](https://youtu.be/Pi9KevO1kqY) | [Backlog Factory walkthrough](https://contextqa.com/ai-software-factory/claude-code-backlog-factory/?utm_source=github&utm_medium=developer_referral&utm_campaign=contextqa_skills&utm_content=factory_examples_backlog) |

## Tool tutorials

The same verification loop, inside the tools you already use.

| Tool | Tutorial | Status |
|---|---|---|
| Sonar | [Connect a Sonar finding to the behavior a fix must preserve](ci/sonar/) | Synthetic example, runs offline |

Every video uses the ContextQA MCP server from a coding agent (Claude Code in the videos). Install it once:

```bash
claude mcp add --transport http contextqa https://mcp.contextqa.com/mcp
```

Other agents: see [INSTALL.md](../../INSTALL.md). To install the skills too, use the plugin instead
(`claude plugin marketplace add indivatools/contextqa-skills`, then `claude plugin install contextqa@contextqa`).
