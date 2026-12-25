// Every file a factory skill sends the agent to must exist, and the factory must start from plain words.
// Run: node --test tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const skills = path.join(__dirname, '..', 'skills');
const factory = ['cqa-factory', 'cqa-factory-setup', 'cqa-spec-to-tests', 'cqa-build', 'cqa-run-and-verify', 'cqa-bug-loop', 'cqa-release-scorecard', 'cqa-pr-impact-loop'];

test('every guide a factory skill links to exists', () => {
  factory.forEach((name) => {
    const folder = path.join(skills, name);
    const docs = fs.readdirSync(folder, { recursive: true }).filter((f) => f.endsWith('.md') && !f.includes('practices')).map((f) => path.join(folder, f));
    docs.forEach((doc) => {
      const text = fs.readFileSync(doc, 'utf8');
      Array.from(text.matchAll(/\]\((?!https?:|#)([^)#\s]+)/g), (m) => m[1])
        .forEach((target) => assert.ok(fs.existsSync(path.resolve(path.dirname(doc), target)), path.relative(skills, doc) + ' links to ' + target));
      Array.from(text.matchAll(/`(cqa-[a-z-]+)`,?\s+`(references\/[a-z-]+\.md)`/g))
        .forEach((m) => assert.ok(fs.existsSync(path.join(skills, m[1], m[2])), path.relative(skills, doc) + ' names ' + m[1] + ' ' + m[2]));
    });
  });
});

test('an agent may start the factory from the user\'s own words', () => {
  assert.ok(!/^disable-model-invocation: true$/m.test(fs.readFileSync(path.join(skills, 'cqa-factory', 'SKILL.md'), 'utf8').split('\n---\n')[0]));
  assert.match(fs.readFileSync(path.join(skills, 'cqa-factory', 'agents', 'openai.yaml'), 'utf8'), /allow_implicit_invocation: true/);
});
