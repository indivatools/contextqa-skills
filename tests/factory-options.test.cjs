// Keeps the factory's option file, its documentation and its practice skills in step.
// Run: node --test tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const skills = path.join(__dirname, '..', 'skills');
const read = (...p) => fs.readFileSync(path.join(skills, ...p), 'utf8');
const options = read('cqa-factory', 'references', 'options.md');
const example = JSON.parse(read('cqa-factory', 'assets', 'factory.example.json'));
const practices = fs.readdirSync(path.join(skills, 'cqa-factory-setup', 'assets', 'practices')).map((f) => f.replace(/\.md$/, '')).sort();

test('every option in the example is documented', () => {
  Object.entries(example).forEach(([group, value]) => {
    const keys = value && typeof value === 'object' ? Object.keys(value).map((k) => group + '.' + k) : [group];
    keys.forEach((k) => assert.ok(options.includes('`' + k + '`'), k + ' is missing in options.md'));
  });
});

test('every documented option is in the example', () => {
  const rows = options.split('\n').filter((l) => l.startsWith('| `')).map((l) => l.split(' | ')[0]);
  const keys = rows.flatMap((r) => Array.from(r.matchAll(/`([a-z_]+(?:\.[a-z_]+)?)`/g), (m) => m[1]));
  const known = keys.filter((k) => k.includes('.') || k in example);
  assert.ok(known.length > 40);
  known.forEach((k) => {
    const [group, key] = k.split('.');
    assert.ok(key === undefined || key in example[group], k + ' is missing in factory.example.json');
  });
});

test('the practice skills are the ones setup offers and the options name', () => {
  const setup = read('cqa-factory-setup', 'SKILL.md');
  const row = options.split('\n').find((l) => l.includes('`practices.installed`'));
  practices.forEach((p) => {
    assert.ok(setup.includes('| `' + p + '` |'), p + ' is not offered in setup');
    assert.ok(row.includes('`' + p + '`'), p + ' is not in options.md');
    assert.match(read('cqa-factory-setup', 'assets', 'practices', p + '.md'), new RegExp('^---\\nname: cqa-practice-' + p + '\\ndescription: .+\\n---\\n'));
  });
  example.practices.installed.forEach((p) => assert.ok(practices.includes(p), p));
});

test('skill headers are plain YAML values, so every agent can read them', () => {
  const files = fs.readdirSync(skills).map((d) => path.join(skills, d, 'SKILL.md'))
    .concat(practices.map((p) => path.join(skills, 'cqa-factory-setup', 'assets', 'practices', p + '.md')));
  files.filter((f) => fs.existsSync(f)).forEach((f) => {
    const line = fs.readFileSync(f, 'utf8').split('\n').find((l) => l.startsWith('description: '));
    if (!line) return;
    const value = line.slice('description: '.length);
    if (/^["'>|]/.test(value)) return;
    assert.ok(!/: | #/.test(value), f + ': a plain description cannot hold ": " or " #"');
    assert.ok(value.length <= 1024, f + ': the description is longer than 1024 characters');
  });
});
