#!/usr/bin/env node
'use strict';
/*
 * Reads a repository and prints, as JSON, what it already declares: runtime versions, package
 * manager, checks (lint, format, types, tests, Sonar, secret scan, hooks) and agent rules.
 *
 * Read-only: it runs no project code, installs nothing and makes no network call.
 * The only commands it starts are `git` (read) and `<runtime> --version`.
 * No dependencies. Works on Node 14 and later.
 *
 * Usage: node detect-project.cjs [folder]
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const MANIFESTS = ['package.json', 'pyproject.toml', 'requirements.txt', 'pom.xml', 'build.gradle',
  'build.gradle.kts', 'go.mod', 'Gemfile', 'composer.json', 'Cargo.toml', 'global.json'];
const SKIP_DIRS = new Set(['node_modules', '.git', 'vendor', 'dist', 'build', 'target', '.venv', 'venv', '.worktrees']);
const LTS_NAMES = { hydrogen: '18', iron: '20', jod: '22', krypton: '24' };
const MAX_PROJECTS = 25;

/* ---------- small helpers ---------- */

function run(cmd, args, cwd) {
  try {
    return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 8000, maxBuffer: 64 * 1024 * 1024 }).trim();
  } catch (e) {
    return null;
  }
}

function first(text, re) {
  const m = text && text.match(re);
  return m ? m[1] : null;
}

function uniq(list) {
  return Array.from(new Set(list));
}

function posixDir(file) {
  const d = path.posix.dirname(file);
  return d === '.' ? '' : d;
}

function contains(dir, file) {
  return dir === '' || file === dir || file.startsWith(dir + '/');
}

/* ---------- versions ---------- */

function parse(v) {
  const m = String(v).trim().match(/^v?(\d+)(?:\.(\d+|x|\*))?(?:\.(\d+|x|\*))?/i);
  if (!m) return null;
  const num = (s) => (s === undefined || /[x*]/i.test(s) ? null : Number(s));
  return [Number(m[1]), num(m[2]), num(m[3])];
}

function compare(a, b) {
  for (let i = 0; i < 3; i++) {
    const d = (a[i] || 0) - (b[i] || 0);
    if (d) return d;
  }
  return 0;
}

/** Does a full version match a possibly partial one? 22.12.3 matches 22 and 22.12. */
function matchesPin(version, pin) {
  const v = parse(version);
  const p = parse(pin);
  return Boolean(v && p) && p.every((n, i) => n === null || n === v[i]);
}

function bump(p) {
  if (p[1] === null) return [p[0] + 1, 0, 0];
  if (p[2] === null) return [p[0], p[1] + 1, 0];
  return [p[0], p[1], p[2] + 1];
}

/** Returns true, false, or null when the range is written in a way this script does not read. */
function satisfies(version, range) {
  const v = parse(version);
  if (!v) return null;
  let unknown = false;
  const ok = String(range).split(/\|\|/).some((part) => {
    const hyphen = part.trim().match(/^(\S+)\s+-\s+(\S+)$/);
    const text = hyphen ? '>=' + hyphen[1] + ' <=' + hyphen[2] : part;
    const tokens = text.replace(/([<>=~^!]+)\s+/g, '$1').split(/[\s,]+/).filter(Boolean);
    if (!tokens.length) return true;
    return tokens.every((t) => {
      if (t === '*' || t === 'x') return true;
      const m = t.match(/^(>=|<=|>|<|===?|=|\^|~=|~>|~|!=)?(v?\d.*)$/);
      const p = m && parse(m[2]);
      if (!p) { unknown = true; return false; }
      switch (m[1]) {
        case '>=': return compare(v, p) >= 0;
        case '<': return compare(v, p) < 0;
        case '>': return compare(v, bump(p)) >= 0;
        case '<=': return compare(v, bump(p)) < 0;
        case '!=': return !matchesPin(version, m[2]);
        case '^': return compare(v, p) >= 0 && (p[0] > 0 ? v[0] === p[0] : v[0] === 0 && v[1] === (p[1] || 0));
        case '~': return compare(v, p) >= 0 && v[0] === p[0] && (p[1] === null || v[1] === p[1]);
        case '~=': case '~>':
          return compare(v, p) >= 0 && v[0] === p[0] && (p[2] === null || v[1] === p[1]);
        default: return matchesPin(version, m[2]);
      }
    });
  });
  return ok ? true : unknown ? null : false;
}

/* ---------- where each runtime declares its version ---------- */

const RUNTIMES = {
  node: {
    pinFiles: ['.nvmrc', '.node-version'],
    toolNames: ['nodejs', 'node'],
    images: /^(?:.*\/)?node$/,
    versionArg: /^NODE_VERSION$/,
    ciKeys: ['node-version'],
    manifests: ['package.json'],
    command: ['node', ['--version']],
    depth: 1,
  },
  python: {
    pinFiles: ['.python-version', 'runtime.txt'],
    toolNames: ['python'],
    images: /^(?:.*\/)?python$/,
    versionArg: /^PYTHON_VERSION$/,
    ciKeys: ['python-version'],
    manifests: ['pyproject.toml', 'requirements.txt'],
    command: ['python3', ['--version']],
    depth: 2,
  },
  java: {
    pinFiles: ['.java-version'],
    toolNames: ['java'],
    images: /^(?:.*\/)?(?:eclipse-temurin|openjdk|amazoncorretto|corretto|zulu-openjdk)$/,
    versionArg: /^(?:JAVA|JDK)_VERSION$/,
    ciKeys: ['java-version'],
    manifests: ['pom.xml', 'build.gradle', 'build.gradle.kts'],
    command: ['java', ['-version']],
    depth: 1,
  },
  go: {
    pinFiles: ['.go-version'],
    toolNames: ['go', 'golang'],
    images: /^(?:.*\/)?golang$/,
    versionArg: /^(?:GO|GOLANG)_VERSION$/,
    ciKeys: ['go-version'],
    manifests: ['go.mod'],
    command: ['go', ['version']],
    depth: 2,
  },
  ruby: {
    pinFiles: ['.ruby-version'],
    toolNames: ['ruby'],
    images: /^(?:.*\/)?ruby$/,
    versionArg: /^RUBY_VERSION$/,
    ciKeys: ['ruby-version'],
    manifests: ['Gemfile'],
    command: ['ruby', ['--version']],
    depth: 2,
  },
  php: {
    pinFiles: ['.php-version'],
    toolNames: ['php'],
    images: /^(?:.*\/)?php$/,
    versionArg: /^PHP_VERSION$/,
    ciKeys: ['php-version'],
    manifests: ['composer.json'],
    command: ['php', ['--version']],
    depth: 2,
  },
  dotnet: {
    pinFiles: [],
    toolNames: ['dotnet', 'dotnet-core'],
    images: /^(?:.*\/)?dotnet\/(?:sdk|aspnet|runtime)$/,
    versionArg: /^DOTNET_VERSION$/,
    ciKeys: ['dotnet-version'],
    manifests: ['global.json'],
    command: ['dotnet', ['--version']],
    depth: 1,
  },
  rust: {
    pinFiles: ['rust-toolchain'],
    toolNames: ['rust'],
    images: /^(?:.*\/)?rust$/,
    versionArg: /^RUST_VERSION$/,
    ciKeys: [],
    manifests: ['Cargo.toml'],
    command: ['rustc', ['--version']],
    depth: 2,
  },
};

function cleanVersion(raw) {
  const v = String(raw).trim().replace(/^["']|["']$/g, '');
  const alias = v.match(/^lts\/(\w+)$/i);
  if (alias && LTS_NAMES[alias[1].toLowerCase()]) return LTS_NAMES[alias[1].toLowerCase()];
  const m = v.match(/^(?:python-|ruby-|java-|go|temurin-|corretto-|v)?(\d+(?:\.(?:\d+|x|\*))*)/i);
  return m ? m[1] : null;
}

/* ---------- the repository ---------- */

class Repo {
  constructor(root) {
    this.root = root;
    this.isGit = run('git', ['rev-parse', '--is-inside-work-tree'], root) === 'true';
    this.files = (this.isGit ? this.gitFiles() : this.walk('', 0))
      .filter((f) => !f.split('/').some((p) => SKIP_DIRS.has(p)));
    this.set = new Set(this.files);
    this.cache = new Map();
  }

  gitFiles() {
    const out = run('git', ['ls-files', '-co', '--exclude-standard', '-z'], this.root) || '';
    return uniq(out.split('\0').filter(Boolean));
  }

  walk(dir, depth) {
    if (depth > 6) return [];
    let entries = [];
    try { entries = fs.readdirSync(path.join(this.root, dir), { withFileTypes: true }); } catch (e) { return []; }
    return entries.reduce((all, e) => {
      const rel = dir ? dir + '/' + e.name : e.name;
      if (e.isDirectory()) return SKIP_DIRS.has(e.name) ? all : all.concat(this.walk(rel, depth + 1));
      return e.isFile() ? all.concat(rel) : all;
    }, []);
  }

  read(file) {
    if (!this.set.has(file)) return '';
    if (!this.cache.has(file)) {
      let text = '';
      try {
        const full = path.join(this.root, file);
        if (fs.lstatSync(full).isFile() && fs.statSync(full).size < 2 * 1024 * 1024) text = fs.readFileSync(full, 'utf8');
      } catch (e) { /* unreadable: treated as empty */ }
      this.cache.set(file, text);
    }
    return this.cache.get(file);
  }

  json(file) {
    try { return JSON.parse(this.read(file)); } catch (e) { return null; }
  }
}

function findProjects(repo) {
  const dirs = uniq(repo.files.filter((f) => MANIFESTS.includes(path.posix.basename(f)) && f.split('/').length <= 4).map(posixDir)).sort();
  const isWorkspaceRoot = (d) => {
    const pkg = repo.json(d ? d + '/package.json' : 'package.json');
    return Boolean(pkg && pkg.workspaces) || repo.set.has(d ? d + '/pnpm-workspace.yaml' : 'pnpm-workspace.yaml');
  };
  const roots = dirs.filter(isWorkspaceRoot);
  const members = dirs.filter((d) => roots.some((r) => r !== d && contains(r, d)));
  return { dirs: dirs.filter((d) => !members.includes(d)), members };
}

/** The files that speak for a project: its own, its parents', and those under it that no deeper project owns. */
function filesFor(repo, dirs, dir) {
  return repo.files.filter((f) => {
    const d = posixDir(f);
    if (contains(d, dir)) return true;
    if (!contains(dir, d)) return false;
    return !dirs.some((o) => o !== dir && contains(dir, o) && contains(o, d));
  });
}

function isCi(file) {
  return /^\.github\/workflows\/[^/]+\.ya?ml$/.test(file) ||
    ['.gitlab-ci.yml', 'azure-pipelines.yml', 'bitbucket-pipelines.yml', '.circleci/config.yml', 'Jenkinsfile'].includes(file);
}

/* ---------- version signals ---------- */

function imageSignals(text, file, kind, rt) {
  const args = {};
  const out = [];
  text.split('\n').forEach((line) => {
    const arg = line.match(/^\s*(?:ARG|ENV)\s+([A-Z0-9_]+)[=\s]"?([^"\s]+)"?/i);
    if (arg) {
      args[arg[1]] = arg[2];
      if (rt.versionArg.test(arg[1]) && cleanVersion(arg[2])) out.push({ kind, file, version: cleanVersion(arg[2]) });
      return;
    }
    const from = line.match(/^\s*FROM\s+(?:--\S+\s+)*(\S+)/i) || line.match(/^\s*(?:-\s*)?image:\s*["']?([^"'\s#]+)/);
    if (!from) return;
    const ref = from[1].replace(/\$\{?([A-Z0-9_]+)(?::-([^}]*))?\}?/gi, (all, n, d) => args[n] || d || all).split('@')[0];
    const i = ref.lastIndexOf(':');
    if (i < 0 || !rt.images.test(ref.slice(0, i))) return;
    const v = cleanVersion(ref.slice(i + 1));
    if (v) out.push({ kind, file, version: v });
  });
  return out;
}

function ciSignals(text, file, rt) {
  const env = {};
  const out = imageSignals(text, file, 'ci', rt);
  const re = /^\s*-?\s*([A-Z0-9_]+)\s*:\s*["']?([\d.x]+)["']?\s*(?:#.*)?$/gm;
  for (let m = re.exec(text); m; m = re.exec(text)) env[m[1]] = m[2];
  rt.ciKeys.forEach((key) => {
    const kre = new RegExp('^\\s*-?\\s*' + key + '\\s*:\\s*(.+)$', 'gm');
    for (let m = kre.exec(text); m; m = kre.exec(text)) {
      const raw = m[1].replace(/\s+#.*$/, '').trim();
      const ref = raw.match(/\$\{\{\s*env\.([A-Z0-9_]+)\s*\}\}/);
      const values = ref ? [env[ref[1]]] : raw.replace(/^\[|\]$/g, '').split(',');
      values.map((v) => v && cleanVersion(v)).filter(Boolean).forEach((v) => out.push({ kind: 'ci', file, version: v }));
    }
  });
  return out;
}

function manifestSignals(repo, name, file) {
  const base = path.posix.basename(file);
  const text = repo.read(file);
  const out = [];
  const pin = (version, where) => { if (version && cleanVersion(version)) out.push({ kind: 'pin', file: where || file, version: cleanVersion(version) }); };
  const range = (value) => { if (value) out.push({ kind: 'range', file, version: String(value).trim() }); };
  if (name === 'node' && base === 'package.json') {
    const pkg = repo.json(file) || {};
    if (pkg.volta) pin(pkg.volta.node, file + ' (volta)');
    const dev = pkg.devEngines && pkg.devEngines.runtime;
    [].concat(dev || []).filter((r) => r && r.name === 'node').forEach((r) => range(r.version));
    if (pkg.engines) range(pkg.engines.node);
  }
  if (name === 'python' && base === 'pyproject.toml') {
    range(first(text, /^\s*requires-python\s*=\s*["']([^"']+)["']/m) ||
      first(text, /\[tool\.poetry\.dependencies\][^[]*?^\s*python\s*=\s*["']([^"']+)["']/m));
  }
  if (name === 'java' && base === 'pom.xml') {
    pin(first(text, /<maven\.compiler\.release>\s*(\d[\d.]*)\s*</) || first(text, /<java\.version>\s*(\d[\d.]*)\s*</) ||
      first(text, /<release>\s*(\d[\d.]*)\s*</));
  }
  if (name === 'java' && /^build\.gradle/.test(base)) pin(first(text, /JavaLanguageVersion\.of\(\s*["']?(\d+)/));
  if (name === 'go' && base === 'go.mod') {
    const tool = first(text, /^toolchain\s+go(\S+)/m);
    if (tool) pin(tool);
    const min = first(text, /^go\s+(\d\S*)/m);
    if (min) range('>=' + min);
  }
  if (name === 'ruby' && base === 'Gemfile') {
    const v = first(text, /^\s*ruby\s+["']([^"']+)["']/m);
    if (v) (/^\d/.test(v) ? pin : range)(v);
  }
  if (name === 'php' && base === 'composer.json') {
    const c = repo.json(file) || {};
    if (c.require) range(c.require.php);
  }
  if (name === 'dotnet' && base === 'global.json') {
    const g = repo.json(file) || {};
    if (g.sdk) pin(g.sdk.version);
  }
  if (name === 'rust' && base === 'Cargo.toml') {
    const v = first(text, /^\s*rust-version\s*=\s*["']([^"']+)["']/m);
    if (v) range('>=' + v);
  }
  return out;
}

function pinFileSignals(repo, name, rt, file) {
  const base = path.posix.basename(file);
  const text = repo.read(file);
  if (rt.pinFiles.includes(base)) {
    const line = text.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('#')) || '';
    const version = cleanVersion(line);
    return line ? [{ kind: 'pin', file, version: version || line, unreadable: !version || undefined }] : [];
  }
  const re = new RegExp('^\\s*["\']?(?:' + rt.toolNames.join('|') + ')["\']?\\s*' +
    (base === '.tool-versions' ? '\\s' : '=') + '\\s*["\'\\[ ]*([^"\'\\],\\s]+)', 'm');
  if (['.tool-versions', 'mise.toml', '.mise.toml'].includes(base) || (name === 'java' && base === '.sdkmanrc')) {
    const v = first(text, re);
    return v && cleanVersion(v) ? [{ kind: 'pin', file, version: cleanVersion(v) }] : [];
  }
  if (name === 'rust' && base === 'rust-toolchain.toml') {
    const v = first(text, /^\s*channel\s*=\s*["']([^"']+)["']/m);
    return v && cleanVersion(v) ? [{ kind: 'pin', file, version: cleanVersion(v) }] : [];
  }
  return [];
}

// Java 8 and older call themselves 1.8; images and CI call them 8.
const modernJava = (v) => v.replace(/^1\.(?=\d)/, '');

function installedVersions(name, rt) {
  let active = null;
  if (name === 'node') active = run('node', ['--version']);
  else if (name === 'java') {
    try { active = require('child_process').spawnSync('java', ['-version'], { encoding: 'utf8', timeout: 8000 }).stderr; } catch (e) { active = null; }
  } else if (name === 'python') {
    // On Windows the command is python or py, not python3.
    active = run('python3', ['--version']) || run('python', ['--version']) || run('py', ['-3', '--version']);
  } else active = run(rt.command[0], rt.command[1]);
  active = active && first(active, /(\d+\.\d+(?:\.\d+)?|\b\d+\b)/);
  if (active && name === 'java') active = modernJava(active);
  const home = os.homedir();
  const dirs = {
    node: [[process.env.NVM_DIR || path.join(home, '.nvm'), 'versions/node', 'nvm'],
      [process.env.FNM_DIR || path.join(home, '.local/share/fnm'), 'node-versions', 'fnm'],
      [path.join(home, 'Library/Application Support/fnm'), 'node-versions', 'fnm'],
      [process.env.VOLTA_HOME || path.join(home, '.volta'), 'tools/image/node', 'volta']],
    python: [[process.env.PYENV_ROOT || path.join(home, '.pyenv'), 'versions', 'pyenv']],
    ruby: [[process.env.RBENV_ROOT || path.join(home, '.rbenv'), 'versions', 'rbenv']],
    java: [[process.env.SDKMAN_DIR || path.join(home, '.sdkman'), 'candidates/java', 'sdkman']],
  }[name] || [];
  if (name === 'node' && process.platform === 'win32') {
    dirs.push([process.env.NVM_HOME || path.join(home, 'AppData/Roaming/nvm'), '', 'nvm-windows'],
      [path.join(process.env.APPDATA || path.join(home, 'AppData/Roaming'), 'fnm'), 'node-versions', 'fnm'],
      [path.join(process.env.LOCALAPPDATA || path.join(home, 'AppData/Local'), 'Volta'), 'tools/image/node', 'volta']);
  }
  const asdfName = name === 'node' ? 'nodejs' : name;
  dirs.push([process.env.ASDF_DATA_DIR || path.join(home, '.asdf'), 'installs/' + asdfName, 'asdf']);
  dirs.push([process.env.MISE_DATA_DIR || path.join(home, '.local/share/mise'), 'installs/' + name, 'mise']);
  const available = [];
  const list = (dir) => { try { return fs.readdirSync(dir); } catch (e) { return []; } };
  const add = (version, manager) => {
    if (!available.some((a) => a.version === version && a.manager === manager)) available.push({ version, manager });
  };
  dirs.forEach(([base, sub, manager]) => {
    list(path.join(base, sub)).filter((v) => /^v?\d+\.\d+/.test(v)).forEach((v) => add(v.replace(/^v/, ''), manager));
  });
  // Versions installed without a version manager: Homebrew, the system's JDKs, python3.x on the PATH.
  const keg = { node: 'node', python: 'python', java: 'openjdk', go: 'go', ruby: 'ruby', php: 'php' }[name];
  if (keg) {
    ['/opt/homebrew/Cellar', '/usr/local/Cellar'].forEach((cellar) => {
      list(cellar).filter((d) => d === keg || d.startsWith(keg + '@')).forEach((d) => {
        list(path.join(cellar, d)).filter((v) => /^\d/.test(v)).forEach((v) => add(v.replace(/_\d+$/, ''), 'homebrew'));
      });
    });
  }
  if (name === 'java') {
    list('/Library/Java/JavaVirtualMachines').concat(list('/usr/lib/jvm')).forEach((d) => {
      const v = first(d, /(\d+(?:\.\d+)*)/);
      if (v) add(modernJava(v), 'system');
    });
  }
  if (name === 'python') {
    (process.env.PATH || '').split(path.delimiter).forEach((d) => {
      list(d).map((f) => first(f, /^python(3\.\d+)$/)).filter(Boolean).forEach((v) => add(v, 'python' + v));
    });
  }
  return { active, available };
}

/**
 * Which version should this project use?
 * Order: a version file, then the Docker image the app runs in, then CI, then a range.
 * Two sources that name different versions are never settled here: the user decides.
 */
function decide(signals, installed, depth) {
  const key = (v) => (parse(v) || []).slice(0, depth).join('.');
  const of = (kind) => signals.filter((s) => s.kind === kind);
  const unreadable = signals.find((s) => s.unreadable);
  if (unreadable) {
    return { action: 'ask', reason: unreadable.file + ' says "' + unreadable.version + '", which names no fixed version' };
  }
  const firm = of('pin').concat(of('container'));
  const ciKeys = uniq(of('ci').map((s) => key(s.version)));
  const chosen = firm[0] || (ciKeys.length === 1 ? of('ci')[0] : null);
  const ranges = of('range');
  const list = (items) => uniq(items.map((s) => s.version + ' (' + s.file + ')')).join(', ');

  if (firm.length && uniq(firm.map((s) => key(s.version))).length > 1) {
    return { action: 'ask', reason: 'the repo names different versions: ' + list(firm) };
  }
  if (!chosen && ciKeys.length > 1 && !ranges.length) {
    return { action: 'ask', reason: 'only CI names a version, and it names several: ' + list(of('ci')) };
  }
  if (chosen) {
    const full = parse(chosen.version);
    const broken = full && full[2] !== null && ranges.find((r) => satisfies(chosen.version, r.version) === false);
    if (broken) return { action: 'ask', reason: list([chosen]) + ' is outside the range ' + list([broken]) };
  }
  const fits = (v) => (chosen ? matchesPin(v, chosen.version) : ranges.every((r) => satisfies(v, r.version) === true));
  const wanted = chosen ? chosen.version : ranges.map((r) => r.version).join(' and ') || null;
  const source = chosen ? chosen.file : uniq(ranges.map((r) => r.file)).join(', ') || null;
  const base = { wanted, source };
  if (!chosen && !ranges.length) {
    return installed.active
      ? Object.assign(base, { action: 'use_active', version: installed.active, reason: 'the repo names no version, so keep the one in use' })
      : Object.assign(base, { action: 'ask', reason: 'the repo names no version and none is installed' });
  }
  if (!chosen && ranges.some((r) => satisfies('1.0.0', r.version) === null)) {
    return Object.assign(base, { action: 'ask', reason: 'cannot read the range ' + list(ranges) });
  }
  if (installed.active && fits(installed.active)) return Object.assign(base, { action: 'use_active', version: installed.active });
  const other = installed.available.filter((a) => fits(a.version)).sort((a, b) => compare(parse(b.version), parse(a.version)))[0];
  if (other) return Object.assign(base, { action: 'switch', version: other.version, manager: other.manager, active: installed.active });
  return Object.assign(base, { action: 'install', active: installed.active, reason: 'no installed version fits' });
}

function detectRuntimes(repo, files, dir) {
  const out = {};
  Object.keys(RUNTIMES).forEach((name) => {
    const rt = RUNTIMES[name];
    const uses = files.some((f) => rt.manifests.includes(path.posix.basename(f)) && posixDir(f) === dir);
    if (!uses) return;
    // Nearest folder first, so a project's own file wins over its parent's.
    const near = files.slice().sort((a, b) => Math.abs(posixDir(a).length - dir.length) - Math.abs(posixDir(b).length - dir.length));
    let signals = [];
    near.forEach((f) => {
      const base = path.posix.basename(f);
      const own = contains(posixDir(f), dir);
      if (own) signals = signals.concat(pinFileSignals(repo, name, rt, f));
      if (own && rt.manifests.includes(base)) signals = signals.concat(manifestSignals(repo, name, f));
      if (/^(Dockerfile|Containerfile)(\..+)?$|\.Dockerfile$/i.test(base) || /^(docker-)?compose[^/]*\.ya?ml$/.test(base)) {
        signals = signals.concat(imageSignals(repo.read(f), f, 'container', rt));
      }
    });
    repo.files.filter(isCi).forEach((f) => { signals = signals.concat(ciSignals(repo.read(f), f, rt)); });
    if (name === 'java') signals = signals.map((s) => (s.unreadable ? s : { ...s, version: modernJava(s.version) }));
    const seen = new Set();
    signals = signals.filter((s) => {
      const k = [s.kind, s.file, s.version].join('|');
      return seen.has(k) ? false : seen.add(k);
    });
    const installed = installedVersions(name, rt);
    const decision = decide(signals, installed, rt.depth);
    const wantedKey = decision.wanted && parse(decision.wanted) ? parse(decision.wanted).slice(0, rt.depth).join('.') : null;
    const ciDiffers = signals.filter((s) => s.kind === 'ci' && wantedKey && parse(s.version) && !decision.wanted.match(/[<>=^~|]/) &&
      parse(s.version).slice(0, rt.depth).join('.') !== wantedKey);
    out[name] = { decision, signals, installed };
    if (ciDiffers.length) out[name].notes = ['CI also uses ' + uniq(ciDiffers.map((s) => s.version + ' in ' + s.file)).join(', ')];
  });
  return out;
}

/* ---------- package manager and checks ---------- */

function packageManager(repo, dir, files) {
  const at = (n) => files.find((f) => path.posix.basename(f) === n && contains(posixDir(f), dir));
  const pkg = repo.json(dir ? dir + '/package.json' : 'package.json');
  if (!pkg) return null;
  const locks = [['pnpm-lock.yaml', 'pnpm', 'pnpm install --frozen-lockfile'], ['yarn.lock', 'yarn', 'yarn install --frozen-lockfile'],
    ['bun.lock', 'bun', 'bun install --frozen-lockfile'], ['bun.lockb', 'bun', 'bun install --frozen-lockfile'],
    ['package-lock.json', 'npm', 'npm ci'], ['npm-shrinkwrap.json', 'npm', 'npm ci']];
  const found = locks.filter((l) => at(l[0]));
  const declared = pkg.packageManager ? String(pkg.packageManager) : null;
  const name = declared ? declared.split('@')[0] : found.length ? found[0][1] : 'npm';
  const lock = found.find((l) => l[1] === name);
  let install = lock ? lock[2] : name + ' install';
  if (name === 'yarn' && declared && Number(first(declared, /@(\d+)/)) >= 2) install = 'yarn install --immutable';
  // The repo installs without running packages' install scripts: do the same.
  const noScripts = repo.files.filter((f) => isCi(f) || /^(Dockerfile|Containerfile)/.test(path.posix.basename(f)))
    .find((f) => new RegExp(name + ' (?:ci|install|i)\\b[^\\n]*--ignore-scripts').test(repo.read(f)));
  if (noScripts) install += ' --ignore-scripts';
  const result = { name, declared, lockfile: lock ? at(lock[0]) : null, install };
  const managers = uniq(found.map((l) => l[1]));
  if (managers.length > 1 && !declared) result.ask = 'lockfiles from different package managers: ' + found.map((l) => at(l[0])).join(', ');
  return result;
}

function hooksInstalled(repo) {
  const dir = repo.isGit && run('git', ['rev-parse', '--git-path', 'hooks'], repo.root);
  try { return Boolean(dir) && fs.readdirSync(path.resolve(repo.root, dir)).some((f) => /^(pre-commit|commit-msg|pre-push)$/.test(f)); } catch (e) { return false; }
}

function detectChecks(repo, files, dir, pm) {
  const own = files.filter((f) => contains(posixDir(f), dir));
  const at = (re) => own.find((f) => re.test(path.posix.basename(f)));
  const has = (re) => files.find((f) => re.test(f));
  const pkg = repo.json(dir ? dir + '/package.json' : 'package.json') || {};
  const deps = Object.assign({}, pkg.dependencies, pkg.devDependencies);
  const scripts = pkg.scripts || {};
  const real = (n) => typeof scripts[n] === 'string' && scripts[n].trim() !== '' && !/no test specified/i.test(scripts[n]);
  const script = (names) => {
    const n = names.find(real);
    return n ? pm.name + ' run ' + n : null;
  };
  const here = (n) => (dir ? dir + '/' : '') + n;
  const pyproject = repo.read(here('pyproject.toml'));
  const pom = repo.read(here('pom.xml'));
  const gradle = repo.read(here('build.gradle')) || repo.read(here('build.gradle.kts'));
  const go = repo.set.has(here('go.mod'));
  const gradlew = repo.set.has(here('gradlew')) ? './gradlew' : 'gradle';
  const mvn = repo.set.has(here('mvnw')) ? './mvnw' : 'mvn';
  const ci = repo.files.filter(isCi);
  const ciWith = (re) => ci.find((f) => re.test(repo.read(f)));
  const precommit = own.find((f) => path.posix.basename(f) === '.pre-commit-config.yaml');
  const precommitText = precommit ? repo.read(precommit) : '';
  const check = (config, command, note) => {
    const r = { found: Boolean(config || command), config: config || null, command: command || null };
    if (note) r.note = note;
    return r;
  };

  const eslint = at(/^eslint\.config\.[cm]?[jt]s$|^\.eslintrc(\..+)?$/) || (pkg.eslintConfig ? here('package.json') : null);
  const biome = at(/^biome\.jsonc?$/);
  const ruff = at(/^\.?ruff\.toml$/) || (/^\[tool\.ruff/m.test(pyproject) ? here('pyproject.toml') : null);
  const lint = eslint || biome || script(['lint', 'lint:check'])
    ? check(eslint || biome, script(['lint', 'lint:check', 'eslint']) || (biome && deps['@biomejs/biome'] ? 'npx biome lint .' : null))
    : ruff ? check(ruff, 'ruff check .')
      : at(/^\.golangci\.ya?ml$/) ? check(at(/^\.golangci\.ya?ml$/), 'golangci-lint run')
        : /maven-checkstyle-plugin/.test(pom) ? check(here('pom.xml'), mvn + ' -B checkstyle:check')
          : at(/^\.rubocop\.yml$/) ? check(at(/^\.rubocop\.yml$/), 'bundle exec rubocop')
            : at(/^\.flake8$/) ? check(at(/^\.flake8$/), 'flake8') : check();

  const prettier = at(/^\.prettierrc(\..+)?$|^prettier\.config\.[cm]?[jt]s$/) || (pkg.prettier ? here('package.json') : null);
  const formatCheck = script(['format:check', 'prettier:check', 'fmt:check', 'check:format']);
  const format = prettier || biome || formatCheck
    ? check(prettier || biome, formatCheck || (prettier && deps.prettier ? 'npx prettier --check .' : null),
      !formatCheck && real('format') ? 'the "format" script may rewrite files; run it only on files the item changed' : null)
    : /^\[tool\.ruff\.format/m.test(pyproject) ? check(here('pyproject.toml'), 'ruff format --check .')
      : /^\[tool\.black\]/m.test(pyproject) ? check(here('pyproject.toml'), 'black --check .')
        : /spotless-maven-plugin/.test(pom) ? check(here('pom.xml'), mvn + ' -B spotless:check')
          : go ? check(here('go.mod'), 'gofmt -l .') : check();

  const tsconfig = at(/^tsconfig\.json$/);
  const mypy = at(/^\.?mypy\.ini$/) || (/^\[tool\.mypy/m.test(pyproject) ? here('pyproject.toml') : null);
  const typeScript = script(['typecheck', 'type-check', 'check-types', 'tsc']);
  const typecheck = tsconfig || typeScript
    ? check(tsconfig, typeScript || (deps.typescript ? 'npx tsc --noEmit' : null))
    : mypy ? check(mypy, 'mypy .')
      : at(/^pyrightconfig\.json$/) ? check(at(/^pyrightconfig\.json$/), 'pyright') : check();

  const pytest = at(/^pytest\.ini$/) || (/^\[tool\.pytest/m.test(pyproject) ? here('pyproject.toml') : null);
  const jsTest = script(['test:ci', 'test:unit', 'test']);
  const others = Object.keys(scripts).filter((n) => /^test(:|$)/.test(n));
  const unit = jsTest ? check(here('package.json'), jsTest, others.length > 1 ? 'test scripts in package.json: ' + others.join(', ') : null)
    : pytest ? check(pytest, 'python -m pytest')
      : pom ? check(here('pom.xml'), mvn + ' -B test')
        : gradle ? check(here(repo.set.has(here('build.gradle')) ? 'build.gradle' : 'build.gradle.kts'), gradlew + ' test')
          : go ? check(here('go.mod'), 'go test ./...')
            : check(null, null, others.length ? 'the "test" script is only a placeholder; other scripts: ' + others.filter((n) => n !== 'test').join(', ') : null);

  const build = script(['build']) || (pom ? mvn + ' -B package -DskipTests' : gradle ? gradlew + ' assemble' : go ? 'go build ./...' : null);
  const sonarFile = at(/^sonar-project\.properties$|^\.sonarcloud\.properties$/);
  const sonarCi = ciWith(/sonarsource\/|sonar-scanner|sonar:sonar/i);
  const sonar = check(sonarFile || sonarCi || (/sonar-maven-plugin|<sonar\./.test(pom) ? here('pom.xml') : null));
  const sonarTexts = own.filter((f) => /^sonar-project\.properties$|^\.sonarcloud\.properties$/.test(path.posix.basename(f))).map((f) => repo.read(f)).join('\n');
  sonar.project_key = first(sonarTexts, /^\s*sonar\.projectKey\s*=\s*(\S+)/m) || first(pom, /<sonar\.projectKey>\s*([^<\s]+)/);

  const secretsFile = at(/^\.?gitleaks\.toml$/) || (/gitleaks|detect-secrets|trufflehog/.test(precommitText) ? precommit : null) ||
    ciWith(/gitleaks|trufflehog|detect-secrets/i);
  const hooks = has(/(^|\/)\.husky\/[^/_.][^/]*$/) || at(/^lefthook\.ya?ml$/) || precommit || null;
  return {
    lint, format, typecheck, unit_tests: unit, build: check(null, build),
    sonar, secrets: check(secretsFile),
    git_hooks: Object.assign(check(hooks), hooks ? { installed: hooksInstalled(repo) } : {}),
    commit_style: check(at(/^commitlint\.config\.[cm]?[jt]s$|^\.commitlintrc(\..+)?$/) || (pkg.commitlint ? here('package.json') : null)),
    ci,
  };
}

function agentRules(repo) {
  const known = ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'CONTRIBUTING.md', '.github/CONTRIBUTING.md', '.github/copilot-instructions.md',
    '.github/PULL_REQUEST_TEMPLATE.md', '.github/pull_request_template.md', 'CODEOWNERS', '.github/CODEOWNERS', '.editorconfig'];
  const skills = repo.files.filter((f) => /^\.(claude|agents|codex|cursor|github)\/skills\/[^/]+\/SKILL\.md$/.test(f));
  return {
    files: known.filter((f) => repo.set.has(f)),
    skills: skills.map(posixDir),
    editor_rules: repo.files.filter((f) => /^\.cursor\/rules\//.test(f)),
  };
}

function gitInfo(repo) {
  if (!repo.isGit) return null;
  const git = (...a) => run('git', a, repo.root);
  const head = git('symbolic-ref', '--short', 'refs/remotes/origin/HEAD');
  const status = git('status', '--porcelain') || '';
  const remote = git('remote', 'get-url', 'origin');
  const behind = head ? git('rev-list', '--count', 'HEAD..' + head) : null;
  return {
    default_branch: head ? head.replace(/^origin\//, '') : null,
    current_branch: git('branch', '--show-current') || null,
    // Against the last fetch. More than 0: this checkout may declare old versions and checks.
    behind_default: behind === null ? null : Number(behind),
    uncommitted_files: status ? status.split('\n').length : 0,
    remote: remote ? remote.replace(/\/\/[^@/]+@/, '//') : null,
  };
}

function detect(folder) {
  const start = path.resolve(folder || '.');
  const top = run('git', ['rev-parse', '--show-toplevel'], start);
  const repo = new Repo(top || start);
  const { dirs, members } = findProjects(repo);
  const projects = dirs.slice(0, MAX_PROJECTS).map((dir) => {
    const files = filesFor(repo, dirs, dir);
    const pm = packageManager(repo, dir, files);
    return {
      path: dir || '.',
      runtimes: detectRuntimes(repo, files, dir),
      package_manager: pm,
      checks: detectChecks(repo, files, dir, pm || { name: 'npm' }),
    };
  });
  return {
    root: repo.root,
    git: gitInfo(repo),
    projects,
    workspace_members: members.length,
    projects_left_out: Math.max(0, dirs.length - MAX_PROJECTS),
    rules: agentRules(repo),
    options_file: fs.existsSync(path.join(repo.root, '.contextqa/factory.json')),
  };
}

module.exports = { detect, decide, satisfies, matchesPin, cleanVersion };

if (require.main === module) {
  process.stdout.write(JSON.stringify(detect(process.argv[2]), null, 2) + '\n');
}
