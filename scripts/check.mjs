#!/usr/bin/env node
// Checks this templates repo before it is published. No dependencies: `node scripts/check.mjs`.
// Exit 0 when every rule passes, 1 otherwise (each problem printed as file:line: reason).
//
// Only generic rules live here. A publisher can add private patterns (names that must never appear) without
// committing them: one regular expression per line (case-insensitive, `#` starts a comment line) in a file named
// by the JX_CHECK_DENYLIST environment variable, or at .private/denylist.txt (ignored by git).
// Pass --require-denylist to fail when no such file is found. Every text file is scanned, this one included.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_LINES = 250;
const VERSION = '0.1.0';
const NAME = 'jazaix-game-templates';
const TEXT = /\.(md|json|mjs|cjs|js|jsx|ts|tsx|html?|css|svg|txt|ya?ml)$|(^|\/)\.(gitignore|npmrc)$/i;
const PLATFORM_SCOPE = '@jazaix/';

/**
 * Web addresses a game template may hold: its own dev server on this computer, the SVG namespace, and an address
 * built from the page's own host at run time. Anything else is refused.
 */
const ALLOWED_URL = /^https?:\/\/(l[o]calhost(:\d+)?([/`'" )]|$)|www\.w3\.org\/2000\/svg|\$\{)/i;
const ALLOWED_DOMAIN = /^(w3\.org)$/i;

/** Each rule: a pattern tried on every line, and the reason printed when it matches. */
const RULES = [
  [/\u2014/, 'em dash'],
  [/\u2013/, 'en dash'],
  [/\b127\.0\.0\.1\b|\b0\.0\.0\.0\b|\[::1\]/, 'a loopback address'],
  [/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/, 'an IP address'],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/, 'an email address'],
  [/(^|[^\w.\/])\/(home|Users|root|data|srv|mnt|opt|var)\//, 'a path on a machine'],
  [/(^|[\s`("'])~\//, 'a path on a machine'],
  [/\b[A-Za-z]:\\(Users|Documents)/i, 'a path on a machine'],
  [/\.\.\/\.\.\//, 'reaches above the template folder'],
  [/\b[a-z0-9-]+\.(internal|local|lan|corp|intranet|home\.arpa)\b(?![-\w])/i, 'an internal host name'],
  // Keys and tokens.
  [/\bgk_[A-Za-z0-9_]{4,}/, 'a game key'],
  [/\b[a-z]{2,4}_[a-z]{3,5}_[A-Za-z0-9]{12,}/, 'a key-looking string'],
  [/\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{10,}|github_pat_[A-Za-z0-9_]{10,}/, 'a token-looking string'],
  [/\bsk-[A-Za-z0-9_-]{16,}/, 'a token-looking string'],
  [/\bxox[abposr]-[A-Za-z0-9-]{10,}/, 'a token-looking string'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'a cloud key-looking string'],
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, 'a JWT-looking string'],
  [/-{5}BEGIN [A-Z ]*PRIVATE KEY-{5}/, 'a private key'],
  [/\bBearer\s+[A-Za-z0-9._~+/-]{16,}/, 'a bearer token'],
  [/\b(api[_-]?key|secret|password|passwd|token)\s*[:=]\s*['"][^'"\s]{8,}['"]/i, 'a secret written into the code'],
];

/** Web addresses and domain names, with the few a template may hold let through. */
function addressProblems(line) {
  const out = [];
  for (const m of line.matchAll(/https?:\/\/\S*/gi)) if (!ALLOWED_URL.test(m[0])) out.push('a web address (only the dev server on this computer)');
  if (/\bwww\.[a-z0-9-]+\./i.test(line.replace(/www\.w3\.org\/2000\/svg/g, ''))) out.push('a web address');
  for (const m of line.matchAll(/\b([a-z0-9-]+\.(com|io|net|org|dev|app|ai|co|sh|gg|xyz|cloud))\b(?![-\w]|\.\w)/gi)) {
    if (!ALLOWED_DOMAIN.test(m[1])) out.push(`a domain name (${m[1]})`);
  }
  return out;
}

/** Optional private patterns, never committed. */
const requireDenylist = process.argv.includes('--require-denylist');
const denyPath = process.env.JX_CHECK_DENYLIST ? resolve(process.env.JX_CHECK_DENYLIST) : join(ROOT, '.private', 'denylist.txt');
let privateCount = 0;
if (existsSync(denyPath)) {
  for (const raw of readFileSync(denyPath, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    RULES.push([new RegExp(line, 'i'), 'a private name from the denylist']);
    privateCount++;
  }
}

/** A long run of letters and digits that mixes both, like a token or a hash (sha256 hex included). */
function tokenLike(line) {
  for (const m of line.matchAll(/[A-Za-z0-9_+/=-]{32,}/g)) {
    const s = m[0];
    if (/[0-9]/.test(s) && /[A-Za-z]/.test(s) && !/^[a-z-]+$/.test(s) && !/^[A-Za-z0-9_/.-]*\/[A-Za-z0-9_/.-]*$/.test(s)) return true;
  }
  return false;
}

/** Never part of the published tree, whatever is on disk: what is installed, built or local to one machine. */
const LOCAL = new Set(['.git', 'node_modules', '.private', 'dist', 'dist-e2e', '.vite', '.jx']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (LOCAL.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const problems = [];
const report = (file, line, why) => problems.push(`${file}${line ? `:${line}` : ''}: ${why}`);

// 1. Content rules, every text file. A file that is not text is refused: a template is code and words.
const files = walk(ROOT).map((p) => relative(ROOT, p).split('\\').join('/'));
for (const file of files) {
  if (!TEXT.test(file)) { report(file, 0, 'not a text file this check reads (a template holds code and words only)'); continue; }
  const lines = readFileSync(join(ROOT, file), 'utf8').split('\n');
  lines.forEach((line, i) => {
    // An inline picture (a data: address in base64) is read as what it holds, not as a long string.
    const decoded = [];
    const text = line.replace(/data:[a-z]+\/[a-z0-9.+-]+;base64,([A-Za-z0-9+/=]+)/gi, (_, b64) => { decoded.push(Buffer.from(b64, 'base64').toString('utf8')); return 'data:'; });
    for (const part of [text, ...decoded]) {
      for (const [re, why] of RULES) if (re.test(part)) report(file, i + 1, why);
      for (const why of addressProblems(part)) report(file, i + 1, why);
    }
    if (tokenLike(text)) report(file, i + 1, 'a token-looking string');
    if (basename(file) === 'package.json' && /"(file|workspace|link|git\+?[a-z]*|https?):/.test(text)) report(file, i + 1, 'a package named by a path or an address (every dependency is a version)');
  });
  if (file.endsWith('.md') && lines.length > MAX_LINES) report(file, 0, `${lines.length} lines (at most ${MAX_LINES})`);
  if (/(^|\/)(jx\.config\.js|\.env(\..*)?)$/.test(file)) report(file, 0, 'a local config file (jx dev writes it; it is never published)');
}

// 2. Every template folder: a package.json at the platform version, a jx.json naming it, a README and tests.
const templatesDir = join(ROOT, 'templates');
const names = existsSync(templatesDir) ? readdirSync(templatesDir).filter((n) => statSync(join(templatesDir, n)).isDirectory()).sort() : [];
if (names.length === 0) report('templates', 0, 'no templates found');

let manifest = null;
try { manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8')); } catch (e) { report('manifest.json', 0, `not valid JSON (${e.message})`); }
const platform = manifest?.platform;

for (const name of names) {
  const at = (p) => join(templatesDir, name, p);
  const shown = `templates/${name}`;
  if (!/^[a-z][a-z0-9-]*$/.test(name)) report(shown, 0, 'a template folder name is lowercase letters, digits and dashes');
  for (const need of ['package.json', 'jx.json', 'README.md', 'index.html', 'src/shared/game.ts', '.npmrc']) if (!existsSync(at(need))) report(`${shown}/${need}`, 0, 'missing');
  // .npmrc: no tarball address in package-lock.json, and no registry named here (the user's npm config names the
  // platform for @jazaix: `jx login` writes it), so the game installs the same way on every machine and platform
  if (existsSync(at('.npmrc'))) {
    const rc = readFileSync(at('.npmrc'), 'utf8');
    if (!/^\s*omit-lockfile-registry-resolved\s*=\s*true\s*$/m.test(rc)) report(`${shown}/.npmrc`, 0, 'must say omit-lockfile-registry-resolved=true (no address in the lockfile)');
    if (/registry\s*=/.test(rc)) report(`${shown}/.npmrc`, 0, 'names a registry: the platform comes from the user\'s npm config, never from the game');
  }
  const tests = existsSync(at('test')) ? readdirSync(at('test')).filter((f) => f.endsWith('.test.mjs')) : [];
  if (tests.length === 0) report(`${shown}/test`, 0, 'no tests (test/*.test.mjs)');
  let pkg = null;
  try { pkg = JSON.parse(readFileSync(at('package.json'), 'utf8')); } catch { pkg = null; }
  if (!pkg) { report(`${shown}/package.json`, 0, 'not valid JSON'); continue; }
  if (pkg.name !== name) report(`${shown}/package.json`, 0, `name is "${pkg.name}", expected "${name}"`);
  if (pkg.private !== true) report(`${shown}/package.json`, 0, 'must be "private": true (a template is never published to npm)');
  if (!pkg.scripts?.test) report(`${shown}/package.json`, 0, 'no test script');
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const pins = Object.entries(deps).filter(([n]) => n.startsWith(PLATFORM_SCOPE));
  if (pins.length === 0) report(`${shown}/package.json`, 0, 'names no platform package');
  for (const [n, spec] of pins) if (spec !== platform) report(`${shown}/package.json`, 0, `${n} is "${spec}", the platform version of this set is "${platform}" (exact pins)`);
  let jx = null;
  try { jx = JSON.parse(readFileSync(at('jx.json'), 'utf8')); } catch { jx = null; }
  if (!jx) report(`${shown}/jx.json`, 0, 'not valid JSON');
  else {
    if (jx.slug !== name) report(`${shown}/jx.json`, 0, `slug is "${jx.slug}", expected "${name}"`);
    if (jx.starter !== true) report(`${shown}/jx.json`, 0, 'must say "starter": true');
  }
}

// 3. The manifest lists exactly the templates, at this set's version.
if (manifest) {
  if (manifest.name !== NAME) report('manifest.json', 0, `name is ${manifest.name}, expected ${NAME}`);
  if (manifest.version !== VERSION) report('manifest.json', 0, `version is ${manifest.version}, expected ${VERSION}`);
  if (!/^\d+\.\d+\.\d+$/.test(String(platform ?? ''))) report('manifest.json', 0, 'platform must be the exact platform version the templates pin');
  const list = Array.isArray(manifest.templates) ? manifest.templates : [];
  const listed = list.map((t) => t?.name);
  for (const n of names) if (!listed.includes(n)) report('manifest.json', 0, `template ${n} is not listed`);
  if (new Set(listed).size !== listed.length) report('manifest.json', 0, 'a template is listed twice');
  const bases = list.filter((t) => Array.isArray(t?.variants) && t.variants.length === 0);
  if (bases.length !== 1) report('manifest.json', 0, 'exactly one template is the base (variants: [])');
  for (const t of list) {
    if (!names.includes(t?.name)) report('manifest.json', 0, `lists ${t?.name}, which has no folder`);
    if (t?.path !== `templates/${t?.name}`) report('manifest.json', 0, `${t?.name}: path must be templates/${t?.name}`);
    if (typeof t?.label !== 'string' || !t.label) report('manifest.json', 0, `${t?.name}: no label`);
    if (typeof t?.description !== 'string' || !t.description) report('manifest.json', 0, `${t?.name}: no description`);
    else if ((t.description.match(/[.!?](\s|$)/g) || []).length > 1) report('manifest.json', 0, `${t?.name}: the description is one sentence`);
    if (!Array.isArray(t?.variants) || t.variants.some((v) => !/^[a-z][a-z0-9-]*$/.test(v))) report('manifest.json', 0, `${t?.name}: variants must be a list of variant names`);
  }
}

// 4. The README carries the licence line, unchosen, as the skills set does.
if (!existsSync(join(ROOT, 'README.md'))) report('README.md', 0, 'missing');
else if (!readFileSync(join(ROOT, 'README.md'), 'utf8').includes('Licence: to be chosen by Jazaix')) report('README.md', 0, 'missing the line "Licence: to be chosen by Jazaix"');
if (files.some((f) => /^(LICEN[CS]E|COPYING)/i.test(basename(f)))) report('LICENSE', 0, 'no licence file: the licence is to be chosen by Jazaix');

// 5. The private list itself must never be committed.
if (files.some((f) => /denylist/i.test(f))) report('denylist', 0, 'a denylist file is inside the published tree; keep it in .private/ or outside the repo');
if (privateCount === 0) {
  if (requireDenylist) report('denylist', 0, 'no private denylist found (set JX_CHECK_DENYLIST)');
  else console.warn('Note: no private denylist found; only the generic rules ran.');
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s).`);
  process.exit(1);
}
console.log(`OK: ${names.length} templates, ${files.length} files checked, ${privateCount} private patterns.`);
