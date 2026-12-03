# AI Software Factory: the setup and prompts from the videos

The files behind the YouTube series
[AI Software Factory: From Ticket to Tested Release](https://www.youtube.com/playlist?list=PLRDw--gDPnSk),
so you can run the same loop on your own app.

| # | Video | What's in the folder |
|---|---|---|
| 1 | [Add an AI QA Engineer to Your Existing App](https://youtu.be/CIH8QBKf6To) | [Setup steps, Docker Compose override, MCP connect](01-ai-qa-engineer-setup/) |
| 2 | [From Bug Report to Verified Fix with AI](https://youtu.be/kmhSIRRvajs) | [Reproduce, fix and verify prompts, ticket template](02-bug-report-to-verified-fix/) |
| 3 | [Keep Your Tests in Sync with Every Pull Request](https://youtu.be/_digr2k99iI) | [GitHub connection, PR impact setup, prompts](03-tests-in-sync-every-pr/) |
| 4 | [AI Pull Request Review](https://youtu.be/kzq8G4DtBU8) | [Review prompt and a sample review](04-ai-pr-review/) |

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
