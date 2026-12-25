#!/usr/bin/env node
// Makes one page a person can read from a factory run: proof-page.cjs <run folder>/proof.json
// The verdict comes from the run results, not from the item's own "done". Exit 2 = something is not proven.
const fs = require('fs');
const path = require('path');

const EMBED_LIMIT = 25 * 1024 * 1024;
const VIDEO_LIMIT = 200 * 1024 * 1024;

const list = (v) => (Array.isArray(v) ? v : []);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const link = (url, text) => (/^https?:\/\//i.test(url || '') ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + '</a>' : esc(text));
const sameCommit = (a, b) => Boolean(a && b) && (a.startsWith(b) || b.startsWith(a)) && Math.min(a.length, b.length) >= 7;
const passed = (r) => r.result === 'SUCCESS' && r.passed_steps === r.total_steps && r.total_steps > 0;
// A run shows the bug only when it really ran, failed, and ran on another build than the finished one.
const showsBug = (r, item) => Boolean(r) && r.result === 'FAILURE' && r.total_steps > 0 && String(r.build || '').length >= 7 && !sameCommit(r.build, item.commit);
const TYPES = ['bug', 'feature', 'enhancement'];

// What the results do not support, in words for the page. Empty = the item is proven.
function problems(item, runs) {
  const out = [];
  const checks = list(item.checks);
  const need = (id, what) => {
    const r = runs[id];
    if (!r) out.push(what + ': there is no run result for it');
    else if (!passed(r)) out.push(what + ': the run did not pass (it stopped after ' + r.passed_steps + ' steps)');
    else if (!sameCommit(r.build, item.commit)) out.push(what + ': the run tested another build (' + (r.build || 'unknown') + ') than the finished one (' + (item.commit || 'unknown') + ')');
  };
  if (!checks.length) out.push('No checks are listed');
  checks.forEach((c) => {
    if (c.by === 'contextqa') need(c.after_run, c.text);
    else if (c.by === 'none') out.push(c.text + ': nobody checked it');
    else if (c.result !== 'passed') out.push(c.text + ': no passing result');
  });
  const tested = checks.filter((c) => c.by === 'contextqa' && c.kind !== 'keeps' && c.before_run);
  tested.filter((c) => runs[c.before_run] && passed(runs[c.before_run]))
    .forEach((c) => out.push(c.text + ': it also passed before the change, so it does not show the change works'));
  const type = String(item.type || '').toLowerCase();
  if (!TYPES.includes(type)) out.push('It does not say if this is a bug, a feature or an enhancement');
  if (type === 'bug' && !checks.some((c) => c.kind !== 'keeps' && (c.by === 'contextqa' ? showsBug(runs[c.before_run], item) : c.before === 'failed'))) {
    out.push('The bug was never seen on the old build');
  }
  list(item.guards).forEach((g) => need(g.run, 'Older test "' + g.name + '"'));
  if (!Array.isArray(item.not_checked)) out.push('It does not say what was not checked');
  return out;
}

function verdict(item, runs) {
  if (item.status !== 'done') return { kind: item.status === 'needs_person' ? 'person' : 'stopped', label: item.status === 'needs_person' ? 'Needs you' : 'Not done', why: [item.reason || 'No reason given'] };
  const why = problems(item, runs);
  if (why.length) return { kind: 'unproven', label: 'Not proven', why };
  return { kind: 'done', label: list(item.checks).some((c) => c.by === 'contextqa') ? 'Done' : 'Done, no browser run', why };
}

async function saveVideos(runs, folder) {
  const media = path.join(folder, 'media');
  for (const [id, run] of Object.entries(runs)) {
    if (!/^https:\/\//.test(run.recording || '') || !/^\d+$/.test(id)) continue;
    const file = path.join(media, id + '.webm');
    try {
      const res = await fetch(run.recording, { signal: AbortSignal.timeout(60000) });
      if (!res.ok || Number(res.headers.get('content-length') || 0) > VIDEO_LIMIT) {
        console.error('Video of run ' + id + ' not saved: ' + (res.ok ? 'it is too large' : 'HTTP ' + res.status));
        delete run.recording;
        continue;
      }
      fs.mkdirSync(media, { recursive: true });
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      run.recording = 'media/' + id + '.webm';
    } catch (e) {
      // The link stays in proof.json, never on the page, so that running this again can still save the video.
      console.error('Video of run ' + id + ' not saved, run this again: ' + e.message);
    }
  }
}

function videoSources(runs, folder) {
  const files = Object.entries(runs).filter(([id, r]) => r.recording === 'media/' + id + '.webm' && fs.existsSync(path.join(folder, r.recording)));
  const total = files.reduce((n, [, r]) => n + fs.statSync(path.join(folder, r.recording)).size, 0);
  return Object.fromEntries(files.map(([id, r]) => [id, total > EMBED_LIMIT ? r.recording : 'data:video/webm;base64,' + fs.readFileSync(path.join(folder, r.recording)).toString('base64')]));
}

function runLine(id, runs) {
  const r = runs[id];
  if (!r) return '';
  // A stopped run counts only the steps it reached, so its total is not the length of the test.
  return link(r.url, passed(r) ? 'passed ' + r.total_steps + ' steps' : 'failed at step ' + (r.passed_steps + 1));
}

function player(title, tone, id, runs, videos) {
  const r = runs[id];
  if (!r) return '';
  const body = videos[id] ? '<video controls muted playsinline preload="metadata" src="' + videos[id] + '"></video>' : '<p class="quiet">No video saved. Open the run to watch it.</p>';
  return '<figure class="' + tone + '"><figcaption>' + title + '</figcaption>' + body + '<p>' + (passed(r) ? '' : esc(r.message || '') + ' ') + '<span class="quiet">' + runLine(id, runs) + '</span></p></figure>';
}

function section(title, rows, empty) {
  if (!rows.length && !empty) return '';
  return '<section><h3>' + title + '</h3>' + (rows.length ? '<ul>' + rows.map((r) => '<li>' + r + '</li>').join('') + '</ul>' : '<p class="quiet">' + empty + '</p>') + '</section>';
}

function itemHtml(item, runs, videos) {
  const v = verdict(item, runs);
  const checks = list(item.checks);
  const pair = checks.find((c) => c.before_run && c.after_run && runs[c.before_run] && !passed(runs[c.before_run])) || checks.find((c) => c.after_run) || {};
  const players = player('Before', 'bad', pair.before_run, runs, videos) + player('After', 'good', pair.after_run, runs, videos);
  const how = { contextqa: 'in a real browser', unit: 'unit test', local: 'on the developer’s machine', none: 'not checked' };
  const checkRow = (c) => {
    const ok = c.by === 'contextqa' ? Boolean(runs[c.after_run] && passed(runs[c.after_run])) : c.result === 'passed';
    return '<li class="' + (ok ? 'ok' : 'no') + '"><span>' + esc(c.text) + '</span><span class="quiet">' + (how[c.by] || esc(c.by)) + (c.after_run ? ' · ' + runLine(c.after_run, runs) : '') + '</span></li>';
  };
  const facts = [
    item.pr && link(item.pr, 'Pull request'), item.branch && 'branch ' + esc(item.branch), item.commit && 'commit ' + esc(item.commit.slice(0, 8)),
    item.server_log && 'server log: ' + esc(item.server_log), item.minutes && esc(item.minutes) + ' min', item.credits !== undefined && 'about ' + esc(item.credits) + ' credits',
  ].filter(Boolean);
  return '<article id="' + esc(item.id) + '"><header><span class="badge ' + v.kind + '">' + v.label + '</span><h2>' + link(item.url, item.id) + ' ' + esc(item.title) + '</h2></header>'
    + (v.why.length ? '<div class="why ' + v.kind + '"><ul>' + v.why.map((w) => '<li>' + esc(w) + '</li>').join('') + '</ul></div>' : '')
    + (item.asked ? '<blockquote><b>You asked</b> ' + esc(item.asked) + '</blockquote>' : '')
    + (players ? '<div class="pair">' + players + '</div>' + (videos[pair.before_run] && videos[pair.after_run] ? '<button type="button" class="both">Play both from the start</button>' : '') : '')
    + (item.what_was_wrong ? '<p><b>What was wrong</b> ' + esc(item.what_was_wrong) + '</p>' : '')
    + (item.what_changed ? '<p><b>What changed</b> ' + esc(item.what_changed) + '</p>' : '')
    + (checks.length ? '<section><h3>What was checked</h3><ul class="checks">' + checks.filter((c) => c.kind !== 'keeps').map(checkRow).join('') + '</ul></section>' : '')
    + (checks.some((c) => c.kind === 'keeps') ? '<section><h3>Still works</h3><ul class="checks">' + checks.filter((c) => c.kind === 'keeps').map(checkRow).join('') + '</ul></section>' : '')
    + section('Tests from earlier work that ran again', list(item.guards).map((g) => esc(g.name) + ' <span class="quiet">' + runLine(g.run, runs) + '</span>'), 'None cover this place yet. This item’s tests will, next time.')
    + section('Problems found and fixed on the way', [...list(item.caught).map((c) => '<b>ContextQA</b> ' + esc(c)), ...list(item.review).map((c) => '<b>Second reviewer</b> ' + esc(c))], '')
    + section('Not checked', list(item.not_checked).map(esc), Array.isArray(item.not_checked) ? 'Nothing left open.' : '')
    + section('See it yourself', list(item.try_it).map(esc), '') + (item.try_url ? '<p>' + link(item.try_url, 'Open the app') + '</p>' : '')
    + '<footer>' + facts.join(' · ') + '</footer></article>';
}

const css = ':root{--bg:#f6f7f9;--card:#fff;--ink:#1b2130;--quiet:#5d6678;--line:#dfe3ea;--good:#1a7f4b;--bad:#b3372f;--wait:#8a5a00;--link:#2456c9}'
  + '@media(prefers-color-scheme:dark){:root{--bg:#12151c;--card:#1b202b;--ink:#e8ebf2;--quiet:#9aa4b8;--line:#2e3646;--good:#55c98a;--bad:#f08a80;--wait:#e0b050;--link:#8fb0ff}}'
  + '*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,sans-serif}main{max-width:980px;margin:0 auto;padding:32px 20px 64px}'
  + 'h1{font-size:28px;line-height:1.25;margin:0 0 4px}h2{font-size:20px;margin:0;line-height:1.35}h3{font-size:15px;margin:24px 0 6px}a{color:var(--link)}.quiet,footer{color:var(--quiet);font-size:14px}'
  + 'article{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:24px;margin-top:24px}article header{display:flex;gap:12px;align-items:flex-start}'
  + '.badge{flex:none;font-weight:600;font-size:14px;border:1px solid currentColor;border-radius:6px;padding:2px 10px}.done{color:var(--good)}.unproven,.stopped{color:var(--bad)}.person{color:var(--wait)}'
  + '.why ul{margin:12px 0 0;padding-left:20px}blockquote{margin:16px 0;padding:10px 14px;background:var(--bg);border-radius:8px}'
  + '.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-top:16px}figure{margin:0;min-width:0}figcaption{font-weight:600;margin-bottom:6px;font-size:18px}.bad figcaption{color:var(--bad)}.good figcaption{color:var(--good)}'
  + 'video{width:100%;border:1px solid var(--line);border-radius:8px;background:#000;display:block}figure p{margin:6px 0 0;font-size:14px}button{font:inherit;margin-top:12px;padding:6px 14px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);cursor:pointer}'
  + 'ul{padding-left:20px;margin:6px 0}.checks{list-style:none;padding:0}.checks li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 16px;padding:8px 0;border-bottom:1px solid var(--line)}.checks li>span:first-child:before{content:"✓ ";color:var(--good);font-weight:700}.checks .no>span:first-child:before{content:"✗ ";color:var(--bad)}'
  + 'footer{margin-top:20px;padding-top:12px;border-top:1px solid var(--line)}table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:8px 12px 8px 0;border-bottom:1px solid var(--line);vertical-align:top}';
// Each video opens on its last second: there the bug, or the fix, is on the screen.
const js = 'document.querySelectorAll("video").forEach(function(v){var end=function(){if(isFinite(v.duration))v.currentTime=Math.max(0,v.duration-1)};v.readyState?end():v.addEventListener("loadedmetadata",end,{once:true})});document.querySelectorAll(".both").forEach(function(b){b.onclick=function(){b.previousElementSibling.querySelectorAll("video").forEach(function(v){v.currentTime=0;v.play()})}})';

function pageHtml(proof, videos) {
  const runs = proof.runs || {};
  const items = list(proof.items);
  const all = items.map((i) => verdict(i, runs));
  const count = (k) => all.filter((v) => v.kind === k).length;
  const open = [count('unproven') && count('unproven') + ' not proven', count('person') && count('person') + (count('person') === 1 ? ' needs you' : ' need you'), count('stopped') && count('stopped') + ' not done'].filter(Boolean);
  const head = count('done') + ' of ' + items.length + ' done and proven' + (open.length ? ', ' + open.join(', ') : '');
  const index = items.length > 1 ? '<table>' + items.map((i, n) => '<tr><td><span class="badge ' + all[n].kind + '">' + all[n].label + '</span></td><td><a href="#' + esc(i.id) + '">' + esc(i.id) + ' ' + esc(i.title) + '</a>' + (all[n].why.length ? '<br><span class="quiet">' + esc(all[n].why[0]) + '</span>' : '') + '</td></tr>').join('') + '</table>' : '';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(head) + '</title><style>' + css + '</style></head><body><main><h1>' + esc(head) + '</h1>'
    + '<p class="quiet">' + esc([proof.project, proof.date].filter(Boolean).join(' · ')) + ' · A person decides and merges. Each result links to its run.</p>' + index + items.map((i) => itemHtml(i, runs, videos)).join('') + '</main><script>' + js + '</script></body></html>';
}

async function main(file, includeVideos) {
  const folder = path.dirname(path.resolve(file));
  const proof = JSON.parse(fs.readFileSync(file, 'utf8'));
  proof.runs = proof.runs || {};
  let videos = {};
  if (includeVideos) {
    await saveVideos(proof.runs, folder);
    fs.writeFileSync(file, JSON.stringify(proof, null, 1));
    videos = videoSources(proof.runs, folder);
  }
  const out = path.join(folder, 'proof.html');
  fs.writeFileSync(out, pageHtml(proof, videos));
  console.log(out);
  if (Object.values(videos).some((v) => v.startsWith('media/'))) console.log('The videos are too large to put inside the page: send the page together with its media folder.');
  let bad = 0;
  list(proof.items).forEach((i) => {
    const v = verdict(i, proof.runs);
    console.log(i.id + ': ' + v.label + (v.why.length ? '\n  - ' + v.why.join('\n  - ') : ''));
    if (v.kind === 'unproven') bad = 2;
  });
  process.exitCode = bad;
}

if (require.main === module) {
  if (typeof fetch !== 'function') { console.error('This needs Node 18 or later. Nothing was changed.'); process.exit(1); }
  const [file, ...flags] = process.argv.slice(2);
  if (!file || flags.length > 1 || (flags.length && flags[0] !== '--include-videos')) {
    console.error('Usage: node proof-page.cjs <run folder>/proof.json [--include-videos]');
    process.exit(1);
  }
  main(file, flags[0] === '--include-videos').catch((e) => { console.error(e.message); process.exit(1); });
}
module.exports = { problems, verdict, pageHtml, saveVideos };
