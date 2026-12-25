// The proof page must not say "Done" for something the run results do not show.
// Run: node --test tests/*.test.cjs
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const { spawnSync } = require('node:child_process');
const path = require('path');
const { verdict, pageHtml, saveVideos } = require('../skills/cqa-factory/scripts/proof-page.cjs');

const run = (result, passedSteps, total, build) => ({ result, passed_steps: passedSteps, total_steps: total, build, url: 'https://example.com/run', message: 'The topic stayed Cooking' });
const runs = () => ({ 1: run('FAILURE', 9, 10, 'aaaaaaa1'), 2: run('SUCCESS', 22, 22, 'bbbbbbb2'), 3: run('SUCCESS', 5, 5, 'bbbbbbb2') });
const bug = (more) => ({
  id: 'ABC-1', type: 'bug', status: 'done', title: 'Topic does not follow edits', commit: 'bbbbbbb2',
  checks: [{ text: 'Edit and save, the topic says Money', kind: 'new', by: 'contextqa', before_run: 1, after_run: 2 }],
  guards: [{ name: 'Sign in', run: 3 }], not_checked: [], ...more,
});
const kind = (item, r = runs()) => verdict(item, r).kind;

test('a bug that failed before and passed after on the finished build is done', () => {
  assert.deepStrictEqual(verdict(bug(), runs()), { kind: 'done', label: 'Done', why: [] });
  assert.strictEqual(kind(bug({ type: 'Bug' })), 'done');
});

test('done is refused when the results do not show it', () => {
  const change = (id, more) => { const r = runs(); Object.assign(r[id], more); return r; };
  assert.strictEqual(kind(bug(), change(2, { result: 'FAILURE' })), 'unproven', 'the last run failed');
  assert.strictEqual(kind(bug(), change(2, { passed_steps: 21 })), 'unproven', 'a step was not passed');
  assert.strictEqual(kind(bug(), change(2, { passed_steps: 0, total_steps: 0 })), 'unproven', 'a run with no steps');
  assert.strictEqual(kind(bug(), change(2, { build: 'ccccccc3' })), 'unproven', 'the run tested an older build');
  assert.strictEqual(kind(bug(), change(2, { build: undefined })), 'unproven', 'nobody knows which build was tested');
  assert.strictEqual(kind(bug(), change(1, { result: 'SUCCESS', passed_steps: 10 })), 'unproven', 'the test passed before the fix too');
  assert.strictEqual(kind(bug(), change(3, { result: 'FAILURE' })), 'unproven', 'an older test broke');
  const noRun = runs(); delete noRun[2];
  assert.strictEqual(kind(bug(), noRun), 'unproven', 'the run is missing');
  assert.strictEqual(kind(bug({ checks: [] })), 'unproven', 'no checks');
  assert.strictEqual(kind(bug({ checks: [{ ...bug().checks[0], before_run: null }] })), 'unproven', 'the bug was never seen');
  assert.strictEqual(kind(bug({ checks: [...bug().checks, { text: 'Offline', by: 'none' }] })), 'unproven', 'a check nobody ran');
  assert.strictEqual(kind(bug({ checks: [...bug().checks, { text: 'Rounding', by: 'unit' }] })), 'unproven', 'a unit test without a result');
  assert.strictEqual(kind(bug({ not_checked: undefined })), 'unproven', 'it does not say what was not checked');
  assert.strictEqual(kind(bug(), change(1, { result: 'ABORTED', passed_steps: 0, total_steps: 0 })), 'unproven', 'the run before the fix never ran');
  assert.strictEqual(kind(bug(), { ...runs(), 1: {} }), 'unproven', 'the run before the fix has no result');
  assert.strictEqual(kind(bug(), change(1, { build: 'bbbbbbb2' })), 'unproven', 'the bug was seen on the finished build');
  assert.strictEqual(kind(bug(), change(1, { build: undefined })), 'unproven', 'nobody knows on which build the bug was seen');
  assert.strictEqual(kind(bug({ type: 'Bug', checks: [{ ...bug().checks[0], before_run: null }] })), 'unproven', 'a bug in capitals is still a bug');
  assert.strictEqual(kind(bug(), change(1, { result: 'ABORTED', passed_steps: 2 })), 'unproven', 'the run before the fix was stopped');
  assert.strictEqual(kind(bug({ type: 'chore' })), 'unproven', 'an unknown type');
});

test('a feature needs no failing run, and an unfinished item keeps its reason', () => {
  assert.strictEqual(kind(bug({ type: 'feature', checks: [{ ...bug().checks[0], before_run: null }] })), 'done');
  assert.deepStrictEqual(verdict(bug({ status: 'needs_person', reason: 'Changes who can sign in' }), runs()), { kind: 'person', label: 'Needs you', why: ['Changes who can sign in'] });
});

test('done without a browser run says so', () => {
  const unit = [{ text: 'Rounding', by: 'unit', before: 'failed', result: 'passed' }];
  assert.strictEqual(verdict(bug({ checks: unit }), runs()).label, 'Done, no browser run');
});

test('the headline counts only proven items and names the rest', () => {
  const html = pageHtml({ items: [bug(), bug({ id: 'ABC-2', commit: 'ccccccc3' }), bug({ id: 'ABC-3', status: 'needs_person' })], runs: runs() }, {});
  assert.match(html, /<h1>1 of 3 done and proven, 1 not proven, 1 needs you<\/h1>/);
});

test('text from a ticket or a page cannot run on the proof page', () => {
  const bad = '<img src=x onerror=alert(1)>';
  const html = pageHtml({ project: bad, items: [bug({ title: bad, asked: bad, url: 'javascript:alert(1)', try_url: 'javascript:alert(1)', not_checked: [bad], review: [bad], guards: [{ name: bad, run: 3 }] })], runs: { ...runs(), 1: { ...runs()[1], message: bad } } }, {});
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('href="javascript:'));
});

test('a saved video replaces its signed link, a refused link is removed, and one without an answer can be tried again', async (t) => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'proof-'));
  t.after(() => fs.rmSync(folder, { recursive: true }));
  t.mock.method(console, 'error', () => {});
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.includes('offline')) throw new Error('no network');
    return url.includes('ok') ? new Response('video') : new Response('', { status: 403 });
  });
  const r = { 1: { recording: 'https://files.example.com/ok.webm?signature=abc' }, 2: { recording: 'https://files.example.com/old.webm?signature=abc' }, 4: { recording: 'https://files.example.com/offline.webm' }, '../3': { recording: 'https://files.example.com/ok.webm' } };
  await saveVideos(r, folder);
  assert.strictEqual(r[1].recording, 'media/1.webm');
  assert.strictEqual(fs.readFileSync(path.join(folder, 'media', '1.webm'), 'utf8'), 'video');
  assert.strictEqual(r[2].recording, undefined);
  assert.strictEqual(r[4].recording, 'https://files.example.com/offline.webm', 'no answer: the next try still has the link');
  assert.deepStrictEqual(fs.readdirSync(folder), ['media']);
});

test('CLI defaults to links and preserves the original receipt', (t) => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'proof-links-'));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const receipt = path.join(folder, 'proof.json');
  const data = '{ "items": [], "runs": { "1": { "recording": "https://example.invalid/demo.webm" } } }';
  fs.writeFileSync(receipt, data);
  const script = path.join(__dirname, '../skills/cqa-factory/scripts/proof-page.cjs');
  const result = spawnSync(process.execPath, [script, receipt], { timeout: 5000 });
  assert.strictEqual(result.status, 0);
  assert.strictEqual(fs.readFileSync(receipt, 'utf8'), data);
  assert.ok(fs.existsSync(path.join(folder, 'proof.html')));
  assert.ok(!fs.existsSync(path.join(folder, 'media')));
});
