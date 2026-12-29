#!/usr/bin/env node
// When does ContextQA start by itself? Reads and writes that one setting.
//   node start-mode.cjs get                  which value counts here, and where it comes from
//   node start-mode.cjs set suggest          for this person, in ~/.contextqa/start.json
//   node start-mode.cjs set suggest --repo   for everyone in this repo, in .contextqa/factory.json
//   node start-mode.cjs session              what an agent should know at the start of a session; prints nothing for when_asked
const fs = require('fs');
const os = require('os');
const path = require('path');

const NOT_FOR = 'It is not for questions, reviews, changes to text or docs only, or a follow-up on a task that already has its answer. "With ContextQA" or "without ContextQA" from the user always wins.';
const NOBODY = ' In a run where nobody can answer a question: the ordinary way.';
const MODES = {
  when_asked: '',
  suggest: 'When the user asks for a bug fix or a feature and does not mention ContextQA, the work is done the ordinary way. If ContextQA would help with that change, one line at the end says so, once per task: what it would check, and "say: test this with ContextQA". It helps when a user can see or feel the change and it must keep working: a screen or flow, sign-in and permissions, a save, an API that others call, a flow that saved cases in .contextqa/reuse.json watch, a pull request before a release. It does not help with a refactor, a build file or a script.',
  ask_each_task: 'When the user asks for a bug fix or a feature and does not mention ContextQA, one short question comes before the work: "Use ContextQA for this one? yes / no". Yes: the cqa-factory skill does the task. No: the ordinary way.' + NOBODY,
  ask_each_session: 'The first time in this session that the user asks for a bug fix or a feature and does not mention ContextQA, one short question comes before the work: "Use ContextQA for the work in this session? yes / no". The answer holds for the whole session and is not asked again, also after the conversation was shortened. Yes: the cqa-factory skill does each such task. No: the ordinary way.' + NOBODY,
  always: 'When the user asks for a bug fix or a feature, the cqa-factory skill does it, also when the user does not mention ContextQA. It shows one card first and waits for a "go", unless the options say otherwise.',
};
const NAMES = Object.keys(MODES);

const personal = () => path.join(process.env.CONTEXTQA_HOME || path.join(os.homedir(), '.contextqa'), 'start.json');

function repoFile(from) {
  let dir = path.resolve(from);
  for (;;) {
    const file = path.join(dir, '.contextqa', 'factory.json');
    if (fs.existsSync(file)) return file;
    if (fs.existsSync(path.join(dir, '.git')) || path.dirname(dir) === dir) return null;
    dir = path.dirname(dir);
  }
}

function read(file) {
  if (!file || !fs.existsSync(file)) return {};
  const value = JSON.parse(fs.readFileSync(file, 'utf8')).start;
  if (value === undefined || value === null) return {};
  return NAMES.includes(value) ? { value } : { bad: true };
}

/** The person's own file first, then the repo's, then when_asked. A value nobody knows never starts anything. */
function current(from) {
  const problems = [];
  for (const [source, file] of [['you', personal()], ['repo', repoFile(from)]]) {
    let found;
    try { found = read(file); } catch { found = { bad: true }; }
    if (found.bad) problems.push(file);
    if (found.value) return { start: found.value, from: source, file, problems };
  }
  return { start: 'when_asked', from: 'default', file: null, problems };
}

function set(mode, repo, from) {
  if (!NAMES.includes(mode)) throw new Error('Use one of: ' + NAMES.join(', '));
  const file = repo ? repoFile(from) : personal();
  if (!file) throw new Error('This repo has no .contextqa/factory.json yet. Run the setup first, or set it for yourself without --repo.');
  const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  if (!all || typeof all !== 'object' || Array.isArray(all)) throw new Error(file + ' does not hold options ({ ... }). Nothing was changed.');
  all.start = mode;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(all, null, 2) + '\n');
  return current(from);
}

function session(from) {
  const { start, from: source } = current(from);
  if (start === 'when_asked') return '';
  const who = source === 'you' ? "the user's own setting" : "this repo's setting";
  return 'ContextQA start setting: ' + start + ' (' + who + '). ' + MODES[start] + ' ' + NOT_FOR + ' To change it: the cqa-factory-setup skill, "When ContextQA starts".';
}

if (require.main === module) {
  const [command, mode] = process.argv.slice(2);
  try {
    const from = process.env.CLAUDE_PROJECT_DIR || process.cwd();
    if (command === 'session') process.stdout.write(session(from));
    else if (command === 'set') console.log(JSON.stringify(set(mode, process.argv.includes('--repo'), from), null, 2));
    else if (command === 'get') console.log(JSON.stringify(current(from), null, 2));
    else throw new Error('Use: get | set <' + NAMES.join('|') + '> [--repo] | session');
  } catch (error) {
    if (command === 'session') process.exit(0);
    console.error(error.message);
    process.exit(1);
  }
}

module.exports = { MODES, current, set, session };
