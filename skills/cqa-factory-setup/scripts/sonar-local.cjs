#!/usr/bin/env node
// Runs the rules Sonar would run on the JavaScript and TypeScript files this branch changed, before a push.
// Prints only what the change added: a finding that is already on the base branch is counted, not listed.
//   node sonar-local.cjs --base origin/main --tools <folder with node_modules>
// Exit 0: nothing new. 1: new findings. 2: it could not check, which is never a pass.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');

const CODE = /\.(?:[cm]?[jt]s|[jt]sx)$/;
// ESLint skips a file that only `**/*` matches, so every kind is named.
const KINDS = ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'];
// Files with nothing for Sonar in them. Every other kind this script has no rules for is named in the answer.
const NOT_CODE = /(?:^|\/)(?:\.[^/]*|LICENSE|NOTICE|CODEOWNERS)$|\.(?:md|mdx|txt|rst|jsonc?|json5|lock|map|snap|csv|log|svg|png|jpe?g|gif|webp|avif|ico|pdf|woff2?|ttf|otf|eot|mp[34]|webm|zip|patch|diff)$|\.d\.[cm]?ts$/i;
const TYPED = /\.(?:[cm]?ts|tsx)$/;
// Rules Sonar has and eslint-plugin-sonarjs leaves out, by Sonar's own number.
const TYPE_AWARE = { '@typescript-eslint/prefer-readonly': 'S2933' };

const arg = (name, fallback) => {
  const at = process.argv.indexOf('--' + name);
  return at > 0 ? process.argv[at + 1] : fallback;
};
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
const stop = (why) => { console.log(JSON.stringify({ checked: false, why }, null, 2)); process.exit(2); };

function excluded(root) {
  const file = path.join(root, 'sonar-project.properties');
  if (!fs.existsSync(file)) return () => false;
  const line = fs.readFileSync(file, 'utf8').replace(/\\\r?\n\s*/g, '').split('\n').find((l) => /^\s*sonar\.exclusions\s*=/.test(l));
  const globs = line ? line.slice(line.indexOf('=') + 1).split(',').map((g) => g.trim()).filter(Boolean) : [];
  return (name) => globs.some((g) => path.matchesGlob(name, g));
}

// The same finding on both sides has the same rule, message and line of code; only line numbers may move, also the ones inside a message.
function keys(messages, text) {
  const lines = text.split('\n');
  return messages.map((m) => [m.ruleId, m.message.replace(/\blines? \d+/g, 'line'), (lines[m.line - 1] || '').trim()].join('\n'));
}

function added(now, nowText, before, beforeText) {
  const left = new Map();
  keys(before, beforeText).forEach((k) => left.set(k, (left.get(k) || 0) + 1));
  const names = keys(now, nowText);
  return now.filter((m, i) => {
    const n = left.get(names[i]) || 0;
    if (n > 0) left.set(names[i], n - 1);
    return n === 0;
  });
}

async function main() {
  const root = git('rev-parse', '--show-toplevel').trim();
  const folder = path.resolve(arg('tools', root));
  process.chdir(root);
  const base = git('merge-base', arg('base', 'origin/main'), 'HEAD').trim();
  const tools = createRequire(path.join(folder, 'package.json'));
  let ESLint, sonar, ts;
  try {
    ({ ESLint } = tools('eslint'));
    sonar = tools('eslint-plugin-sonarjs');
    ts = tools('typescript-eslint');
  } catch (e) { stop('The rules are not installed: ' + e.message.split('\n')[0]); }

  const isExcluded = excluded(root);
  const renamed = new Map();
  git('diff', '--name-status', '-M', '-z', '--diff-filter=AMR', base).split('\0').forEach((v, i, all) => {
    if (/^[AM]$/.test(v)) renamed.set(all[i + 1], v === 'M' ? all[i + 1] : null);
    if (/^R\d+$/.test(v)) renamed.set(all[i + 2], all[i + 1]);
  });
  git('ls-files', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean).forEach((f) => renamed.set(f, null));
  const files = [...renamed.keys()].filter((f) => CODE.test(f) && !isExcluded(f) && !f.endsWith('.d.ts') && fs.existsSync(f));
  const other = [...renamed.keys()].filter((f) => !CODE.test(f) && !NOT_CODE.test(f) && !isExcluded(f));
  if (!files.length) {
    if (other.length) stop('No JavaScript or TypeScript changed. This script has no rules for: ' + other.join(', '));
    return console.log(JSON.stringify({ checked: true, files: 0, new: [], already_there: 0 }, null, 2));
  }

  const lint = (typed) => new ESLint({
    cwd: root,
    overrideConfigFile: true,
    // Sonar does not read eslint-disable comments, so they hide nothing here either.
    allowInlineConfig: false,
    overrideConfig: [
      { files: KINDS, linterOptions: { reportUnusedDisableDirectives: 'off' } },
      { ...sonar.configs.recommended, files: KINDS },
      { files: KINDS, languageOptions: { parser: ts.parser, parserOptions: { ecmaFeatures: { jsx: true }, ...(typed && { projectService: true, tsconfigRootDir: root }) } } },
      ...(typed ? [{ files: KINDS, plugins: { '@typescript-eslint': ts.plugin }, rules: Object.fromEntries(Object.keys(TYPE_AWARE).map((r) => [r, 'error'])) }] : []),
    ],
  });
  const [typed, plain] = [lint(true), lint(false)];
  const partly = new Set();
  const unread = [];
  const run = async (file, text) => {
    const filePath = path.join(root, file);
    let messages = TYPED.test(file) ? (await typed.lintText(text, { filePath }))[0].messages : null;
    // A file that no tsconfig includes cannot be checked with types: use the other rules and say so.
    if (!messages || messages.some((m) => !m.ruleId)) {
      if (messages) partly.add(file);
      messages = (await plain.lintText(text, { filePath }))[0].messages;
    }
    // No rule name: the file was not parsed or was skipped. Either way nothing was checked in it.
    const problem = messages.find((m) => !m.ruleId);
    if (problem) unread.push(file + ': ' + problem.message.split('\n')[0]);
    return messages.filter((m) => m.ruleId && (m.ruleId.startsWith('sonarjs/') || m.ruleId in TYPE_AWARE));
  };

  const fresh = [];
  let old = 0;
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    const now = await run(file, text);
    const from = renamed.get(file);
    const beforeText = from ? git('show', base + ':' + from) : '';
    const before = from && now.length ? await run(file, beforeText) : [];
    const news = added(now, text, before, beforeText);
    old += now.length - news.length;
    news.forEach((m) => fresh.push({ file, line: m.line, rule: m.ruleId, sonar: TYPE_AWARE[m.ruleId], message: m.message.split('\n')[0] }));
  }
  const result = { checked: unread.length === 0, files: files.length, new: fresh, already_there: old };
  if (partly.size) result.without_types = [...partly];
  if (unread.length) result.could_not_read = [...new Set(unread)];
  if (other.length) result.no_rules_for = other;
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = fresh.length ? 1 : unread.length ? 2 : 0;
}

main().catch((e) => stop(e.message.split('\n')[0]));
