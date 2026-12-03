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
const VERSION = '0.2.0';
const NAME = 'jazaix-game-templates';
const TEXT = /\.(md|json|mjs|cjs|js|jsx|ts|tsx|html?|css|svg|txt|ya?ml)$|(^|\/)\.(gitignore|npmrc)$/i;
const PLATFORM_SCOPE = '@jazaix/';

/**
 * Web addresses a game template may hold: its own dev server on this computer, the SVG namespace, and an address
 * built from the page's own host at run time. Anything else is refused.
 */
const ALLOWED_URL = /^https?:\/\/(l[o]calhost(:\d+)?([/`'" )]|$)|www\.w3\.org\/2000\/svg|\$\{)/i;
const ALLOWED_DOMAIN = /^(w3\.org)$/i;
/**
 * THIS SET'S OWN PUBLIC ADDRESS: the Jazaix Starter's Fork link points at its folder here (owner 2026-11-29: "the idea
 * is that people fork it"). The one address outside this computer a template may name, and only under this repository.
 */
const OWN_SOURCE = /https:\/\/github\.com\/jazaix\/jx-game-templates(\/tree\/main\/templates\/[a-z0-9-]+)?(?=['"`)\s]|$)/g;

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
function addressProblems(raw) {
  const out = [];
  const line = raw.replace(OWN_SOURCE, 'OWN_SOURCE');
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

/**
 * THE GAME'S PICTURES are the one kind of file that is not text (owner 2026-11-30: "the game repo owns all game
 * content"): a PNG, JPEG, WebP or GIF in a template's jx/pictures/ (jx.json files.picturesDir; THE jx/ FOLDER, owner
 * 2026-11-30: jx.json stays at the root, every other file of jx's is in jx/), small, and what its name
 * says it is (the file's own first bytes).
 */
// the level cards are in jx/pictures/levels/ (jx pictures level <id> <file> puts one there), the tutorial's pictures
// (one per page: jx/tutorial.json `media`) in jx/pictures/tutorial/
const PICTURE_FILE = /^templates\/[a-z0-9-]+\/jx\/pictures\/((levels|tutorial)\/)?[a-z0-9_-]+\.(png|jpe?g|webp|gif)$/;
const PICTURE_MAX_BYTES = 100 * 1024;
function pictureProblem(file) {
  const b = readFileSync(join(ROOT, file));
  const ext = file.slice(file.lastIndexOf('.') + 1);
  const is = {
    png: b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    jpg: b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
    webp: b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
    gif: /^GIF8[79]a$/.test(b.toString('ascii', 0, 6)),
  };
  if (!is[ext === 'jpeg' ? 'jpg' : ext]) return `not a ${ext.toUpperCase()} file (its first bytes say otherwise)`;
  if (b.length > PICTURE_MAX_BYTES) return `${Math.ceil(b.length / 1024)} KB: a template's picture is at most ${PICTURE_MAX_BYTES / 1024} KB (plain shapes)`;
  return '';
}

// 1. Content rules, every text file. A file that is not text is refused (a template is code and words), except the
// game's pictures in jx/pictures/.
const files = walk(ROOT).map((p) => relative(ROOT, p).split('\\').join('/'));
for (const file of files) {
  if (PICTURE_FILE.test(file)) { const why = pictureProblem(file); if (why) report(file, 0, why); continue; }
  if (!TEXT.test(file)) { report(file, 0, 'not a text file this check reads (a template holds code and words, and its pictures in jx/pictures/)'); continue; }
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
    templateRules(name, shown, at, jx, pkg);
  }
}

/**
 * THE REFERENCE PATTERNS every template shows (owner 2026-11-29: "update the core base game we use for devs to use as a
 * reference"): jx.json as the one settings file, an icon the build inlines, the name read from virtual:jx-game, the
 * room script as a class with its board, the platform pinned by plain version, and the README's flow.
 */
function templateRules(name, shown, at, jx, pkg) {
  const read = (p) => (existsSync(at(p)) ? readFileSync(at(p), 'utf8') : '');
  const bad = (file, why) => report(`${shown}/${file}`, 0, why);
  // jx.json
  const st = jx.settings;
  if (!st || typeof st !== 'object') bad('jx.json', 'needs a "settings" block (name, tagline, description, emoji, roomSize, watchers, keepPlaying, crewRoomAt, liveBranch)');
  else {
    for (const k of ['name', 'tagline', 'description']) if (typeof st[k] !== 'string' || !st[k].trim()) bad('jx.json', `settings.${k} is the game's own words: set it`);
    for (const k of ['emoji', 'roomSize', 'watchers', 'crewRoomAt']) if (!(k in st)) bad('jx.json', `settings.${k} is missing`);
    if (st.keepPlaying !== false) bad('jx.json', 'settings.keepPlaying must be false in a template (a game turns it on when it has crew)');
    if (st.liveBranch !== 'main') bad('jx.json', 'settings.liveBranch must be "main"');
    if (st.visibility !== undefined && !['public', 'unlisted'].includes(st.visibility)) bad('jx.json', 'settings.visibility is "public" or "unlisted"');
  }
  for (const old of ['entry', 'dir']) if (old in jx) bad('jx.json', `"${old}" is the older key: use files.${old === 'entry' ? 'page' : 'dist'}`);
  if ('$schema' in jx) bad('jx.json', '"$schema" names a platform\'s address: jx settings pull writes it for the platform a developer uses');
  const files = jx.files ?? {};
  if (files.page !== 'index.html' || files.dist !== 'dist' || files.icon !== 'jx/pictures/icon.svg') bad('jx.json', 'files must be { "page": "index.html", ["roomScript": "src/room-script/main.ts",] "icon": "jx/pictures/icon.svg", "dist": "dist" }');
  // THE jx/ FOLDER (owner 2026-11-30): nothing of jx's at the root but jx.json, and no pictures in public/jx/
  for (const old of ['jx-tasks.json', 'public/jx', 'src/shared/icon.svg']) if (existsSync(at(old))) bad(old, `the older place: it is in jx/ now (${old === 'jx-tasks.json' ? 'jx/tasks.json' : old === 'public/jx' ? 'jx/pictures/' : 'jx/pictures/icon.svg'})`);
  // the game's content in the repo (owner 2026-11-30): each picture and the levels file jx.json names is there, inside
  // the template, and a picture is in files.picturesDir (jx/pictures), where jx pictures puts it
  const named = [];
  for (const k of ['thumbnail', 'thumbnailLight', 'mark', 'shareCard']) if (files[k] !== undefined) named.push([`files.${k}`, files[k], true]);
  if (files.hero !== undefined) {
    const list = typeof files.hero === 'string' ? [files.hero] : Array.isArray(files.hero) ? files.hero : null;
    if (!list || list.length > 16) bad('jx.json', 'files.hero is one picture path or a list of at most 16');
    else list.forEach((h, i) => named.push([`files.hero[${i}]`, h, true]));
  }
  if (named.length && files.picturesDir !== 'jx/pictures') bad('jx.json', 'files.picturesDir is "jx/pictures" (where jx pictures puts a picture; the build emits one a page shows)');
  if (files.levels !== undefined) named.push(['files.levels', files.levels, false]);
  for (const [key, rel, isPicture] of named) {
    if (typeof rel !== 'string' || rel.split('/').includes('..') || rel.startsWith('/')) { bad('jx.json', `${key} is a path inside the template, with no ".."`); continue; }
    if (isPicture && !PICTURE_FILE.test(`${shown}/${rel}`)) bad('jx.json', `${key} names ${rel}: a picture is a .png, .jpg, .webp or .gif file in jx/pictures/`);
    else if (!isPicture && !/\.json$/.test(rel)) bad('jx.json', `${key} names ${rel}: the levels file is a .json file`);
    else if (!existsSync(at(rel))) bad('jx.json', `${key} names ${rel}, which is not there`);
  }
  // THE LEVELS FILE (owner 2026-11-30: every game has one, even with one level, each level with its own title,
  // description and card): jx/levels.json, { order, first, levels: [{ id, title, description, card }] }, each card a
  // 16:9 PNG, JPEG or WebP picture of at most 100 KB that is there
  const levelsRel = typeof files.levels === 'string' ? files.levels : 'jx/levels.json';
  if (!existsSync(at(levelsRel))) bad(levelsRel, 'every template has its levels file, even with one level: { "order": "in-order", "first": "main", "levels": [{ "id", "title", "description", "card" }] }');
  else {
    let lv = null;
    try { lv = JSON.parse(read(levelsRel)); } catch { lv = null; }
    const list = lv && typeof lv === 'object' && Array.isArray(lv.levels) ? lv.levels : null;
    if (!list || !list.length || 'plan' in lv) bad(levelsRel, 'the levels file is { "order": "in-order", "first": "<id>", "levels": [{ "id", "title", "description", "card" }] } with at least one level');
    else {
      if (lv.order !== undefined && !['in-order', 'random'].includes(lv.order)) bad(levelsRel, 'order is "in-order" or "random"');
      const ids = list.map((l) => l?.id);
      if (lv.first !== undefined && lv.first !== 'random' && !ids.includes(lv.first)) bad(levelsRel, 'first is "random" or one of the level ids');
      list.forEach((l, i) => {
        const where = `levels[${i}]`;
        if (!l || typeof l.id !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,39}$/.test(l.id) || ids.indexOf(l.id) !== i) bad(levelsRel, `${where}: an id of lower case letters, digits, - and _, used once`);
        if (typeof l?.title !== 'string' || !l.title.trim() || l.title.length > 60) bad(levelsRel, `${where}: a title of 1 to 60 characters`);
        if (typeof l?.description !== 'string' || !l.description.trim() || l.description.length > 200) bad(levelsRel, `${where}: a description of 1 to 200 characters`);
        const card = l?.card;
        if (typeof card !== 'string' || !/^jx\/pictures\/levels\/[a-z0-9_-]+\.(png|jpe?g|webp)$/.test(card)) { bad(levelsRel, `${where}: card is a picture in jx/pictures/levels/ (.png, .jpg or .webp)`); return; }
        if (!existsSync(at(card))) { bad(levelsRel, `${where}: card names ${card}, which is not there`); return; }
        const b = readFileSync(at(card));
        if (b.length > 100 * 1024) bad(card, 'a card is at most 100 KB in a template');
        const png = b.length >= 24 && b[0] === 0x89 && b.toString('ascii', 12, 16) === 'IHDR';
        const size = png ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;
        if (size && Math.abs(size[0] / size[1] - 16 / 9) > 0.02 * (16 / 9)) bad(card, `a card is 16:9 (it is ${size[0]}x${size[1]})`);
      });
    }
    if (st?.gameLoop?.levels !== undefined || st?.gameLoop?.plan !== undefined) bad('jx.json', 'the levels are said twice: files.levels and settings.gameLoop (which keeps only "values")');
  }
  const hasScript = existsSync(at('src/room-script/main.ts'));
  if (hasScript ? files.roomScript !== 'src/room-script/main.ts' : files.roomScript !== undefined) bad('jx.json', hasScript ? 'files.roomScript must name src/room-script/main.ts' : 'files.roomScript names a room script this template does not have');
  // the icon: square, small, plain shapes; and no icon written into a page by hand (the plugin inlines files.icon)
  const svg = read('jx/pictures/icon.svg');
  const box = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  if (!box || box[1] !== box[2]) bad('jx/pictures/icon.svg', 'the icon must be a square SVG (viewBox="0 0 64 64")');
  if (svg.length > 2048 || /<(script|style|image|text|foreignObject|a)\b/i.test(svg)) bad('jx/pictures/icon.svg', 'the icon is a few plain shapes, readable at 16 px (no text, script, style or image)');
  for (const page of ['index.html', 'game.html']) {
    const html = read(page).replace(/<!--[\s\S]*?-->/g, '');
    if (/rel="(icon|shortcut icon|apple-touch-icon)"/.test(html)) bad(page, 'an icon written by hand: the build inlines jx.json files.icon');
    if (!html.includes('<title>%GAME_TITLE%</title>')) bad(page, 'the title is <title>%GAME_TITLE%</title> (the build fills it from jx.json)');
  }
  // the name: jx.json's, read with virtual:jx-game; no constant of the game's own
  const src = walk(at('src')).map((p) => [relative(at(''), p).split('\\').join('/'), readFileSync(p, 'utf8')]);
  for (const [f, text] of src) if (/\bGAME_(TITLE|TAGLINE)\b/.test(text)) bad(f, 'names GAME_TITLE or GAME_TAGLINE: the name and tagline are jx.json settings, read with virtual:jx-game');
  for (const f of ['src/App.tsx', 'src/home/main.tsx']) if (!read(f).includes("import { game } from 'virtual:jx-game';")) bad(f, "reads the name with import { game } from 'virtual:jx-game'");
  // the room script: a JxRoomScript class with its declared board, reading keepPlaying
  if (hasScript) {
    const rs = read('src/room-script/main.ts');
    if (!/export default class \w+ extends JxRoomScript\b/.test(rs)) bad('src/room-script/main.ts', 'the room script is a class: export default class ... extends JxRoomScript');
    if (!/export const (BOARD|board) = defineJxBoard\(/.test(rs)) bad('src/room-script/main.ts', 'declares its board: export const BOARD = defineJxBoard({...}) (jx publish sends it)');
    if (!/this\.keepPlaying\(\)/.test(rs)) bad('src/room-script/main.ts', 'reads this.keepPlaying() (the crew example)');
    if (!st?.leaderboard) bad('jx.json', 'a game with a board names its columns in settings.leaderboard');
  }
  // the pins: plain versions, the CLI by alias, dev through the CLI
  if (pkg.devDependencies?.jazaix !== `npm:@jazaix/jazaix@${platform}`) bad('package.json', `devDependencies.jazaix must be "npm:@jazaix/jazaix@${platform}" (the jx command, from the same platform)`);
  const { dev: devScript } = pkg.scripts ?? {};
  const { dev: devCommand } = jx;
  if (devScript !== 'jazaix dev') bad('package.json', 'the dev script must be "jazaix dev" (and jx.json "dev": "vite")');
  if (devCommand !== 'vite') bad('jx.json', '"dev" must be "vite": the command jx dev runs (npm run dev is jazaix dev)');
  // the README: the short flow
  const readme = read('README.md');
  const flow = ['jx create', 'jx dev', 'jx publish preview', '--branch', 'jx publish live', 'jx settings set', 'jx settings pull', 'jx pictures', 'jx upgrade'];
  for (const cmd of flow) if (!readme.includes(cmd)) bad('README.md', `the flow names \`${cmd}\``);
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
    if (t?.aliases !== undefined && (!Array.isArray(t.aliases) || t.aliases.some((a) => !/^[a-z][a-z0-9-]*$/.test(a)))) report('manifest.json', 0, `${t?.name}: aliases must be a list of names (jx create --from <alias>)`);
  }
  const every = [...listed, ...list.flatMap((t) => (Array.isArray(t?.aliases) ? t.aliases : []))];
  if (new Set(every).size !== every.length) report('manifest.json', 0, 'a name or alias is used twice');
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
