'use strict';
// Run: node --test tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { detect, decide, satisfies, matchesPin, cleanVersion } =
  require('../skills/cqa-factory-setup/scripts/detect-project.cjs');

function repo(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'detect-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  Object.entries(files).forEach(([name, content]) => {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), typeof content === 'string' ? content : JSON.stringify(content));
  });
  return dir;
}
const wanted = (dir, i = 0, rt = 'node') => detect(dir).projects[i].runtimes[rt].decision;
const have = (active, ...available) => ({ active, available: available.map((version) => ({ version, manager: 'nvm' })) });
const sig = (kind, version, file = kind) => ({ kind, version, file });

test('version file wins over CI, and CI is reported as a note', (t) => {
  const dir = repo(t, {
    '.nvmrc': 'v20.9.0\n', 'package.json': {},
    '.github/workflows/ci.yml': 'jobs:\n  a:\n    steps:\n      - with:\n          node-version: "22"\n',
  });
  const node = detect(dir).projects[0].runtimes.node;
  assert.strictEqual(node.decision.wanted, '20.9.0');
  assert.strictEqual(node.decision.source, '.nvmrc');
  assert.match(node.notes[0], /22 in \.github/);
});

test('reads the Docker image, its ARG default and skips other images', (t) => {
  const dir = repo(t, { 'package.json': {}, Dockerfile: 'ARG NODE_TAG=18-alpine\nFROM node:${NODE_TAG} AS build\nFROM nginx:1.27\n' });
  assert.strictEqual(wanted(dir).wanted, '18');
});

test('a version file and a Dockerfile that disagree are put to the user', (t) => {
  const dir = repo(t, { 'package.json': {}, '.nvmrc': '20', Dockerfile: 'FROM node:24-slim\n' });
  const d = wanted(dir);
  assert.strictEqual(d.action, 'ask');
  assert.match(d.reason, /20 \(\.nvmrc\).*24 \(Dockerfile\)/);
});

test('a moving alias is put to the user, a named LTS is resolved', (t) => {
  assert.strictEqual(wanted(repo(t, { 'package.json': {}, '.nvmrc': 'lts/*' })).action, 'ask');
  assert.strictEqual(wanted(repo(t, { 'package.json': {}, '.nvmrc': 'lts/iron' })).wanted, '20');
});

test('resolves a version CI keeps in env, and asks when only CI names several', (t) => {
  const one = repo(t, { 'package.json': {}, '.github/workflows/a.yml': 'env:\n  NODE_VERSION: 22.12.0\nx:\n  node-version: ${{ env.NODE_VERSION }}\n' });
  assert.strictEqual(wanted(one).wanted, '22.12.0');
  const many = repo(t, { 'package.json': {}, '.github/workflows/a.yml': 'x:\n  node-version: [18, 20]\n' });
  assert.strictEqual(wanted(many).action, 'ask');
});

test('never picks a newer version than the repo asks for', () => {
  const pin = [sig('pin', '20.9.0')];
  assert.strictEqual(decide(pin, have('24.1.0'), 1).action, 'install');
  assert.deepStrictEqual([decide(pin, have('24.1.0', '20.9.0'), 1).action, decide(pin, have('24.1.0', '20.9.0'), 1).version], ['switch', '20.9.0']);
  assert.strictEqual(decide([sig('pin', '20')], have('20.19.2'), 1).action, 'use_active');
});

test('a range keeps the active version when it fits, else an installed one that fits', () => {
  const range = [sig('range', '>=20.19.0 <23')];
  assert.strictEqual(decide(range, have('22.1.0'), 1).action, 'use_active');
  assert.strictEqual(decide(range, have('24.0.0', '18.0.0', '20.19.5'), 1).version, '20.19.5');
  assert.strictEqual(decide([sig('pin', '18.0.0')].concat(range), have('18.0.0'), 1).action, 'ask');
});

test('no version anywhere keeps the one in use, and asks when there is none', () => {
  assert.strictEqual(decide([], have('16.4.0'), 1).version, '16.4.0');
  assert.strictEqual(decide([], have(null), 1).action, 'ask');
});

test('range syntax', () => {
  [['20.5.0', '^20.1.0', true], ['21.0.0', '^20.1.0', false], ['0.3.0', '^0.2.1', false], ['18.2.0', '16 || 18', true],
    ['18.9.9', '~18.2', false], ['20.0.0', '>=18 <20', false], ['20.0.0', '> 18', true], ['18.5.0', '>18', false],
    ['20.9.0', '<=20', true], ['3.12.1', '>=3.10,<3.13', true], ['3.13.0', '~=3.10', true], ['18.0.0', '16 - 18', true],
    ['20.0.0', '20.x', true], ['20.0.0', '*', true], ['20.0.0', 'latest', null]]
    .forEach(([v, r, want]) => assert.strictEqual(satisfies(v, r), want, v + ' in ' + r));
  assert.ok(matchesPin('22.12.3', '22.12') && !matchesPin('22.13.0', '22.12'));
  assert.deepStrictEqual(['python-3.11.4', '21.0.2-tem', '22.12-alpine', 'node'].map(cleanVersion), ['3.11.4', '21.0.2', '22.12', null]);
});

test('Java 1.8 and Java 8 are the same version', (t) => {
  const d = wanted(repo(t, { 'pom.xml': '<project><properties><java.version>1.8</java.version></properties></project>', Dockerfile: 'FROM eclipse-temurin:8-jre\n' }), 0, 'java');
  assert.deepStrictEqual([d.wanted, d.action === 'ask'], ['8', false]);
});

test('an app in a subfolder uses its own version file and the root Dockerfile', (t) => {
  const dir = repo(t, { 'ui/package.json': { engines: { node: '>=20' } }, 'ui/.nvmrc': '22.12.0', Dockerfile: 'FROM node:22.12-alpine\n' });
  const d = detect(dir);
  assert.deepStrictEqual(d.projects.map((p) => p.path), ['ui']);
  assert.strictEqual(d.projects[0].runtimes.node.decision.source, 'ui/.nvmrc');
});

test('sibling apps do not share their version files; workspace members are not listed', (t) => {
  const d = detect(repo(t, { 'a/package.json': {}, 'a/.nvmrc': '18', 'b/package.json': {}, 'b/.nvmrc': '20' }));
  assert.deepStrictEqual(d.projects.map((p) => p.runtimes.node.decision.wanted), ['18', '20']);
  const w = detect(repo(t, { 'package.json': { workspaces: ['packages/*'] }, 'packages/x/package.json': {}, 'packages/y/package.json': {} }));
  assert.deepStrictEqual([w.projects.length, w.workspace_members], [1, 2]);
});

test('reads other languages', (t) => {
  const py = repo(t, { 'pyproject.toml': '[project]\nrequires-python = ">=3.10"\n[tool.ruff]\n[tool.pytest.ini_options]\n', Dockerfile: 'FROM python:3.12-slim\n' });
  assert.strictEqual(wanted(py, 0, 'python').wanted, '3.12');
  assert.strictEqual(detect(py).projects[0].checks.lint.command, 'ruff check .');
  assert.strictEqual(wanted(repo(t, { 'pom.xml': '<properties><java.version>21</java.version></properties>' }), 0, 'java').wanted, '21');
  assert.strictEqual(wanted(repo(t, { 'go.mod': 'module x\n\ngo 1.22\n\ntoolchain go1.23.4\n' }), 0, 'go').wanted, '1.23.4');
});

test('package manager: lockfile, declared one, and a clash', (t) => {
  const pm = (files) => detect(repo(t, files)).projects[0].package_manager;
  assert.strictEqual(pm({ 'package.json': {}, 'package-lock.json': '{}' }).install, 'npm ci');
  assert.strictEqual(pm({ 'package.json': { packageManager: 'yarn@4.1.0' }, 'yarn.lock': '' }).install, 'yarn install --immutable');
  assert.match(pm({ 'package.json': {}, 'yarn.lock': '', 'package-lock.json': '{}' }).ask, /yarn\.lock, package-lock\.json/);
});

test('checks: only what the repo really has', (t) => {
  const checks = (files) => detect(repo(t, files)).projects[0].checks;
  const none = checks({ 'package.json': { scripts: { test: 'echo "Error: no test specified" && exit 1', 'test:browser': 'x' } } });
  assert.deepStrictEqual([none.lint, none.format, none.typecheck, none.sonar, none.unit_tests].map((c) => c.found), [false, false, false, false, false]);
  assert.match(none.unit_tests.note, /placeholder.*test:browser/);
  const all = checks({
    'package.json': { scripts: { lint: 'eslint .', format: 'prettier --write .', 'test:unit': 'x' }, devDependencies: { typescript: '5', prettier: '3' } },
    'eslint.config.js': '', '.prettierrc': '{}', 'tsconfig.json': '{}', 'sonar-project.properties': 'sonar.projectKey=my-app\n',
    '.gitleaks.toml': '', '.husky/pre-commit': 'x', 'commitlint.config.js': '',
  });
  assert.deepStrictEqual([all.lint.command, all.format.command, all.typecheck.command, all.unit_tests.command, all.sonar.project_key],
    ['npm run lint', 'npx prettier --check .', 'npx tsc --noEmit', 'npm run test:unit', 'my-app']);
  assert.match(all.format.note, /may rewrite files/);
  assert.ok(all.secrets.found && all.git_hooks.found && all.commit_style.found);
});

test('ignores ignored files, hides a token in the remote, says how far behind', (t) => {
  const dir = repo(t, { 'package.json': {}, '.gitignore': 'old/\n', 'old/package.json': {}, 'old/.nvmrc': '10' });
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, stdio: 'ignore' });
  git('init', '-b', 'main'); git('add', '-A'); git('commit', '--no-verify', '-m', 'a'); git('commit', '--no-verify', '--allow-empty', '-m', 'b');
  git('remote', 'add', 'origin', 'https://user:secret@example.com/x.git');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD'); git('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main');
  git('reset', '--hard', 'HEAD~1');
  const d = detect(dir);
  assert.strictEqual(d.projects.length, 1);
  assert.strictEqual(d.git.remote, 'https://example.com/x.git');
  assert.strictEqual(d.git.behind_default, 1);
});

test('installs without install scripts when the repo does, and says when hooks are only configured', (t) => {
  const files = { 'package.json': {}, 'package-lock.json': '{}', '.pre-commit-config.yaml': 'repos: []\n' };
  const plain = repo(t, files);
  execFileSync('git', ['init', '-q', plain]);
  const before = detect(plain).projects[0];
  assert.strictEqual(before.package_manager.install, 'npm ci');
  assert.strictEqual(before.checks.git_hooks.installed, false);

  const careful = repo(t, Object.assign({ Dockerfile: 'FROM node:20\nRUN npm ci --ignore-scripts\n' }, files));
  execFileSync('git', ['init', '-q', careful]);
  fs.mkdirSync(path.join(careful, '.git', 'hooks'), { recursive: true });
  fs.writeFileSync(path.join(careful, '.git', 'hooks', 'pre-commit'), '#!/bin/sh\n');
  const after = detect(careful).projects[0];
  assert.strictEqual(after.package_manager.install, 'npm ci --ignore-scripts');
  assert.strictEqual(after.checks.git_hooks.installed, true);
});
