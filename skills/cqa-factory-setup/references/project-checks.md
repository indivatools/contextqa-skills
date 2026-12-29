# Reading a repo: versions, checks and good practices

`cqa-factory-setup` uses this in section 2a, and `cqa-build` before it builds. The script
`scripts/detect-project.cjs` follows the same rules. Use the tables below when Node is not installed.

## Which version

The question is always "what does this repo ask for", never "what is newest".

1. **A version file** (the repo's own pin).
2. **The Docker image** the app runs in.
3. **CI**, only when all its workflows name the same version.
4. **A range**, such as `engines.node` `>=20`. Keep the version in use when it fits. Else take an
   installed one that fits.

Then:
- 1 and 2 name different versions → **ask**. Show both files.
- Only CI differs → use 1 or 2, and mention the CI version in one line.
- A name that moves (`lts/*`, `latest`, `stable`) → **ask** which version it means today.
- No file names a version → keep the one in use. None installed → **ask**.

| Runtime | Version files (1) | Docker image (2) | CI key (3) | Range (4) |
|---|---|---|---|---|
| Node | `.nvmrc`, `.node-version`, `volta.node` in `package.json` | `node` | `node-version` | `engines.node`, `devEngines.runtime` |
| Python | `.python-version`, `runtime.txt` | `python` | `python-version` | `requires-python`, Poetry's `python` |
| Java | `.java-version`, `.sdkmanrc`, `java.version` or `maven.compiler.release` in `pom.xml`, the Gradle toolchain | `eclipse-temurin`, `amazoncorretto`, `openjdk` | `java-version` | |
| Go | `toolchain` in `go.mod`, `.go-version` | `golang` | `go-version` | `go` in `go.mod` (lowest allowed) |
| Ruby | `.ruby-version`, `ruby "x"` in `Gemfile` | `ruby` | `ruby-version` | `ruby "~> x"` in `Gemfile` |
| PHP | `.php-version` | `php` | `php-version` | `require.php` in `composer.json` |
| .NET | `global.json` | `dotnet/sdk` | `dotnet-version` | |
| Rust | `rust-toolchain`, `rust-toolchain.toml` | `rust` | | `rust-version` in `Cargo.toml` |

`.tool-versions` (asdf) and `mise.toml` are version files for all of them. In a repo with several apps, the
app's own folder comes first, then its parent folders. A sibling app's files say nothing about this one.

### Using it

- Run each command on the version, without changing the machine's default. Agent shells often forget
  `nvm use` between commands, so name it in each command. This works with any manager: the version's `bin`
  folder first in `PATH`, for example `PATH="$HOME/.nvm/versions/node/v20.20.2/bin:$PATH" npm ci`. Shorter
  forms: `fnm exec --using=20 npm ci`, `volta run --node 20 npm ci`, `mise exec node@20 -- npm ci`. Java: set
  `JAVA_HOME` for the command. Check once with `node --version` in the same form.
- For an unattended run, start the agent from a terminal that already uses the version. Then the commands
  stay simple, and the permission rules match them.
- Install a missing version only after a yes, with the version manager the user already has, and the
  exact version the repo names. No version manager → say what to install and let the user do it.
- Never edit the version file, the Dockerfile or `engines` to match the machine. Upgrading a runtime is its
  own backlog item.

## Package manager

`packageManager` in `package.json` decides. Else the lockfile does. Two lockfiles from different package
managers and no `packageManager` → ask. Install from the lockfile: `npm ci`, `pnpm install
--frozen-lockfile`, `yarn install --immutable` (Yarn 2 and later) or `--frozen-lockfile` (Yarn 1),
`bun install --frozen-lockfile`, `uv sync --frozen`, `poetry install`, `bundle install`.
Never delete or rebuild a lockfile to make an install pass. CI or the Docker image installs with
`--ignore-scripts` → do the same: the repo chose not to run other people's install scripts.

## Checks

Use the repo's own command. Order: a script in `package.json` (or `Makefile`, `justfile`, `tox.ini`), then the
tool's config file, then what CI runs. Never bring in a tool the repo does not have.

| Check | Where to look |
|---|---|
| Lint | `eslint.config.*`, `.eslintrc*`, `biome.json`, `ruff`, `.golangci.yml`, `.rubocop.yml`, Checkstyle |
| Format | Prettier, Biome, `ruff format`, Black, Spotless, `gofmt`. Use the command that only checks |
| Types | `tsconfig.json`, mypy, Pyright |
| Unit tests | The test script CI runs. Skip one that opens a watcher or is only a placeholder |
| Sonar | `sonar-project.properties`, `.sonarcloud.properties`, a Sonar step in CI or in `pom.xml` |
| Secret scan | gitleaks, TruffleHog or detect-secrets, in CI or in the commit hooks |
| Git hooks | `.husky/`, `.pre-commit-config.yaml`, `lefthook.yml`. A config file alone does nothing: check that the hooks are installed in this clone, and offer the install command if not |

### Old problems are not the item's problems

Before the first change, run each `required` check once on the base branch. It already fails there → write
down what fails. The item must add no new problem; it does not have to fix the old ones. Offer the old ones
as their own backlog item.

### Sonar

Two halves. The first runs before the commit, so a new finding costs no push and no waiting.

**On this machine, before the commit.** JavaScript and TypeScript only:

`node <this skill's folder>/scripts/sonar-local.cjs --base origin/<git.base_branch> --tools <folder with node_modules>`

- It runs Sonar's own open rules (`eslint-plugin-sonarjs`) on the files the branch changed, and lists only what is **new** compared with the base branch. It never writes to the repo.
- The repo has `eslint-plugin-sonarjs` itself → `--tools` is the repo folder. Else the tools live once outside the repo, for all repos, and are installed only after a yes (at setup, or on the card):
  `npm install --prefix ~/.cache/contextqa-factory/sonar-tools --ignore-scripts --no-audit --no-fund eslint@10.17.0 eslint-plugin-sonarjs@4.2.3 typescript-eslint@8.79.0 typescript@6.0` (about 65 MB).
  Never add them to the repo's own packages for this.
- `"checked": false` (exit 2) → "not checked", with its reason. Exit 1 → new findings: fix the cause. A comment that switches a rule off hides nothing: Sonar doesn't read it.
- `no_rules_for` and `without_types` are parts it did **not** (fully) check: name them, also when nothing new was found.
- Say what it is: "Sonar rules on this machine: 0 new". It is not the quality gate: coverage, duplication and the rules of other languages come from the pull request. Other languages: the repo's own Sonar
  scanner when it has one that works without the server, else only the pull request.

**On the pull request.** The real result. So:
- The PR exists → read its result from the PR's checks (`gh pr checks <number>`), and open the issues it links.
- No PR yet → `required`: ask; `advise`: report the local rules and "pull request result not read". Never push or open a PR only to get a Sonar result.
- The result can't be read (no access, no check on the PR) → the status is `blocked`, with the reason. It is
  never "passed".
- Never mark an issue as false positive, and never exclude a file, to get a pass. A person does that.

## Good practices to offer

Offer what the repo does not have yet. One line on what it gives, then the user's choice.

| Practice | Factory option | If the repo has nothing |
|---|---|---|
| Update from the base branch before work and before a push | `git.sync_with_base` | Works everywhere |
| Lint, format, types | `quality.lint`, `quality.format`, `quality.typecheck` | Offer the usual tool for the language as its own item |
| A test for each change | `quality.unit_tests` | Offer a first test setup as its own item |
| Sonar | `quality.sonar` | Needs the team's Sonar account: a person sets it up |
| No secrets in commits | `quality.secrets` | Offer gitleaks as a commit hook, as its own item |
| Run the checks before each commit | the repo's hooks | Offer hooks as their own item |
| Locked installs and a named runtime version | `project.*` | Offer a version file with the version in use, as its own item |
| Small PRs with a clear description | practice skill `git` | Offer a PR template |
| Shared rules for coding agents | `assets/AGENTS.md.snippet` | Offer the snippet |
