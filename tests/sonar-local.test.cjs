// Sonar's rules before the commit: only what the branch added counts, and "could not check" is never a pass.
// The tests with `skip` need the tools: SONAR_TOOLS=<folder with node_modules>, or ~/.cache/contextqa-factory/sonar-tools.
// Run: node --test tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert');
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const script = path.join(__dirname, '..', 'skills', 'cqa-factory-setup', 'scripts', 'sonar-local.cjs');
const tools = process.env.SONAR_TOOLS || path.join(os.homedir(), '.cache', 'contextqa-factory', 'sonar-tools');
const noTools = !fs.existsSync(path.join(tools, 'node_modules', 'eslint-plugin-sonarjs'));
const OLD = 'export function old(a) {\n  if (a) {\n    return 1;\n  } else {\n    return 1;\n  }\n}\n';
const SAME = OLD.replace('old', 'fresh');

function branch(before, after) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sonar-'));
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { cwd: dir });
  const save = (files, message) => {
    Object.entries(files).forEach(([name, text]) => fs.writeFileSync(path.join(dir, name), text));
    git('add', '-A');
    git('commit', '-q', '-m', message);
  };
  git('init', '-q', '-b', 'main');
  save(before, 'before');
  git('checkout', '-q', '-b', 'change');
  save(after, 'after');
  return dir;
}
function check(dir, folder = tools) {
  const { status, stdout } = spawnSync(process.execPath, [script, '--base', 'main', '--tools', folder], { cwd: dir, encoding: 'utf8' });
  return { status, result: JSON.parse(stdout) };
}

test('without the tools it says that it did not check', () => {
  const { status, result } = check(branch({ 'a.js': 'export const a = 1;\n' }, { 'a.js': 'export const a = 2;\n' }), os.tmpdir());
  assert.equal(status, 2);
  assert.equal(result.checked, false);
});

test('only the new finding is listed, the old one is counted', { skip: noTools }, () => {
  const { status, result } = check(branch({ 'a.js': OLD }, { 'a.js': OLD + SAME }));
  assert.equal(status, 1);
  assert.ok(result.new.length >= 1);
  assert.ok(result.already_there >= 1);
});

test('a clean change passes, a file it can\'t read does not', { skip: noTools }, () => {
  assert.equal(check(branch({ 'a.js': OLD }, { 'a.js': OLD + 'export const b = 2;\n' })).status, 0);
  assert.equal(check(branch({ 'a.js': 'export const a = 1;\n' }, { 'a.js': 'export const a = ;\n' })).status, 2);
});

test('a comment that switches the rules off hides nothing', { skip: noTools }, () => {
  assert.equal(check(branch({ 'a.js': 'export const a = 1;\n' }, { 'b.js': '/* eslint-disable */\n' + SAME })).status, 1);
});

test('an old finding that only moved down is still an old one', { skip: noTools }, () => {
  const body = (n) => 'export function ' + n + '(a) {\n  const b = a + 1;\n  const c = b * 2;\n  return b + c;\n}\n';
  const { status, result } = check(branch({ 'a.js': body('one') + body('two') }, { 'a.js': '// a note\n' + body('one') + body('two') }));
  assert.equal(result.already_there, 1);
  assert.equal(status, 0);
});

test('a kind of file it has no rules for is named, and alone it is not a pass', { skip: noTools }, () => {
  const start = { 'a.js': 'export const a = 1;\n' };
  const mixed = check(branch(start, { 'b.js': 'export const b = 1;\n', 'c.vue': '<template/>', 'd.py': 'x = 1\n', 'README.md': 'x' }));
  assert.deepEqual(mixed.result.no_rules_for, ['c.vue', 'd.py']);
  assert.equal(check(branch(start, { 'c.vue': '<template/>' })).status, 2);
  assert.equal(check(branch(start, { 'README.md': 'x' })).status, 0);
});

test('a tools folder given from where you stand is found', { skip: noTools }, () => {
  const dir = branch({ 'a.js': 'export const a = 1;\n' }, { 'a.js': 'export const a = 2;\n' });
  const sub = path.join(fs.realpathSync(dir), 'src');
  fs.mkdirSync(sub);
  assert.equal(check(sub, path.relative(sub, fs.realpathSync(tools))).status, 0);
});
