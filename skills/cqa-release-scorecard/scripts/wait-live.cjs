#!/usr/bin/env node
// Waits until the merged build is what the release environment serves. Only looks: no sign-in, no change anywhere.
//   node wait-live.cjs <items.json> [--interval-minutes 5] [--timeout-minutes 120]
// items.json: [{"item": "ABC-12", "url": "https://app.example/version", "commit": "<full SHA of the merge commit>"},
//              {"item": "ABC-13", "url": "https://app.example/profile", "text": "<text only the new build has>"}]
// It runs no command from the list: a "ready_probe" that is a command is run by the agent itself.
// "commit" and "text" together: both must be there.
// Exit 0: every item is live. 1: not live in time. 2: could not look at all.
const { execFileSync } = require('child_process');
const fs = require('fs');

const LOOK_MS = 15000;
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_SCRIPTS = 30;
const minutes = (args, name, fallback) => {
  const at = args.indexOf(name);
  const value = at < 0 ? fallback : Number(args[at + 1]);
  if (!Number.isFinite(value) || value < 0) throw new Error(name + ' needs a number of minutes');
  return value * 60000;
};
const git = (...args) => execFileSync('git', args, { stdio: ['ignore', 'pipe', 'ignore'], timeout: 60000 }).toString().trim();
const works = (fn) => { try { fn(); return true; } catch { return false; } };

async function get(url) {
  const answer = await fetch(url, { signal: AbortSignal.timeout(LOOK_MS), headers: { 'cache-control': 'no-cache' } });
  const body = Buffer.from(await answer.arrayBuffer()).subarray(0, MAX_BYTES).toString('utf8');
  return { answer, body };
}

/** The addresses in one kind of tag, with or without quotes. */
const addresses = (html, tag, name) =>
  Array.from(html.matchAll(new RegExp('<' + tag + '\\b[^>]*?\\s' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s"\'>]+))', 'gi')), (m) => m[1] || m[2] || m[3] || '');

/** The page and, for a page that builds itself in the browser, the scripts it names on its own host. */
async function served(entry) {
  const { answer, body } = await get(entry.url);
  const [asked, reached] = [new URL(entry.url), new URL(answer.url)];
  if (reached.host !== asked.host) return { why: 'it sends you on to ' + reached.host + ', so this address was not looked at' };
  const moved = reached.pathname === asked.pathname ? '' : ' (it sends you on to ' + reached.pathname + ')';
  if (answer.status === 401 || answer.status === 403) return { why: 'the address asks for a sign-in (' + answer.status + ')' };
  if (!answer.ok) return { why: 'the address answers ' + answer.status + moved };
  if (!entry.text || body.includes(entry.text) || !/html/.test(answer.headers.get('content-type') || '')) return { body, moved };
  const base = new URL(addresses(body, 'base', 'href')[0] || '', answer.url);
  const names = [...addresses(body, 'script', 'src'), ...addresses(body, 'link', 'href')].filter((n) => /\.m?js(?:[?#]|$)/i.test(n));
  const own = [...new Set(names.map((n) => new URL(n, base).href))].filter((u) => new URL(u).origin === reached.origin);
  const parts = await Promise.all(own.slice(0, MAX_SCRIPTS).map((u) => get(u).then((r) => r.body, () => '')));
  return { body: [body, ...parts].join('\n'), scripts: parts.length, moved };
}

/** Live only when every commit the answer names has the merge: "next" or "previous" next to the running one proves nothing. */
function hasCommit(body, commit) {
  const shas = [...new Set(body.match(/\b[0-9a-f]{7,40}\b/gi) || [])].filter((sha) => /[a-f]/i.test(sha) || sha.length === 40).slice(0, 20);
  if (!shas.length) return { why: 'the answer names no commit' };
  const known = (sha) => works(() => git('cat-file', '-e', sha + '^{commit}'));
  if (!shas.every(known)) works(() => git('fetch', '-q', 'origin'));
  const commits = shas.filter(known);
  if (!commits.length || shas.some((sha) => sha.length === 40 && !commits.includes(sha))) return { why: 'it names a commit this copy of the repo does not have' };
  const without = commits.filter((sha) => !works(() => git('merge-base', '--is-ancestor', commit, sha)));
  if (!without.length) return { live: true };
  if (without.length < commits.length) return { why: 'it names several commits, and ' + without[0].slice(0, 12) + ' does not have the merge: use an address that names only the running one' };
  return { why: 'it serves ' + without[0].slice(0, 12) + ', which does not have the merge' };
}

async function look(entry) {
  try {
    const { body, why, scripts = 0, moved = '' } = await served(entry);
    if (why) return { why };
    if (entry.text && !body.includes(entry.text)) return { why: 'the new text is not in the answer' + (scripts ? ' or its ' + scripts + ' scripts' : '') + moved };
    if (!entry.commit) return { live: true };
    const found = hasCommit(body, entry.commit);
    return found.live ? found : { why: found.why + moved };
  } catch (error) {
    return { why: 'no answer: ' + (error.cause && error.cause.code || error.name || 'error'), silent: true };
  }
}

function readItems(file) {
  const items = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(items) || !items.length) throw new Error('the list has no items');
  items.forEach((e) => {
    if (!e.item || !e.url || !(e.commit || e.text)) throw new Error('every item needs "item", "url", and "commit" or "text"');
    if (e.commit && !/^[0-9a-f]{40}$/i.test(e.commit)) throw new Error(e.item + ': "commit" needs the full SHA of the merge commit, not a branch or a short one');
    if (e.commit && !works(() => git('cat-file', '-e', e.commit + '^{commit}'))) {
      works(() => git('fetch', '-q', 'origin'));
      if (!works(() => git('cat-file', '-e', e.commit + '^{commit}'))) throw new Error(e.item + ': this copy of the repo does not have the merge commit');
    }
  });
  return items.map((e) => ({ ...e, live_at: null, last: null }));
}

async function main(args) {
  const items = readItems(args[0]);
  const interval = Math.max(minutes(args, '--interval-minutes', 5), 1000);
  const end = Date.now() + minutes(args, '--timeout-minutes', 120);
  for (;;) {
    const waiting = items.filter((e) => !e.live_at);
    const seen = await Promise.all(waiting.map(look));
    waiting.forEach((e, i) => {
      e.last = seen[i].live ? 'live' : seen[i].why;
      e.silent = Boolean(seen[i].silent);
      if (seen[i].live) { e.live_at = new Date().toISOString(); console.error(e.item + ' is live'); }
    });
    if (items.every((e) => e.live_at) || Date.now() + interval > end) break;
    await new Promise((done) => setTimeout(done, interval));
  }
  const live = items.every((e) => e.live_at);
  console.log(JSON.stringify({ live, checked_at: new Date().toISOString(), items: items.map(({ item, live_at, last }) => ({ item, live_at, last })) }, null, 2));
  if (live) return 0;
  return items.every((e) => e.silent) ? 2 : 1;
}

main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (error) => { console.error('could not look: ' + error.message); process.exitCode = 2; });
