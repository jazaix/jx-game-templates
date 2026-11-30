// THE GAME'S NAME IS IN jx.json ONLY (settings.name, settings.tagline). The pages read it from `virtual:jx-game`
// (game.name, game.tagline), the HTML pages say %GAME_TITLE% and %GAME_TAGLINE% (the plugin fills them), and
// vite.config.ts gives the plugin only the dev port. So renaming the game is one edit in jx.json, and a game made from
// this one never carries this one's name. Plain Node: nothing installed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const settings = JSON.parse(read('jx.json')).settings ?? {};
/** Code without its comments (a comment may say what the game is; the code never names it). */
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const walk = (dir) => readdirSync(join(root, dir)).flatMap((n) => {
  const rel = `${dir}/${n}`;
  return statSync(join(root, rel)).isDirectory() ? walk(rel) : /\.(tsx?|mjs|js|css)$/.test(n) ? [rel] : [];
});
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test('no page code names the game: not its name, not its tagline, no GAME_TITLE or GAME_TAGLINE', () => {
  assert.ok(settings.name?.trim() && settings.tagline?.trim(), 'jx.json settings.name and settings.tagline');
  const name = new RegExp(`\\b${escape(settings.name.trim())}\\b`);
  const files = [...walk('src'), 'index.html', 'game.html', 'vite.config.ts'];
  assert.ok(files.length > 3);
  for (const f of files) {
    const text = code(read(f));
    assert.doesNotMatch(text, name, `${f} names the game ("${settings.name}"): read game.name from virtual:jx-game`);
    assert.ok(!text.includes(settings.tagline.trim()), `${f} carries the tagline: read game.tagline from virtual:jx-game`);
    assert.doesNotMatch(text, /(?<!%)\bGAME_(TITLE|TAGLINE)\b(?!%)/, `${f}: the name and tagline are jx.json's (the pages' %GAME_TITLE% is the plugin's)`);
  }
});

test('the pages take the name from jx.json: %GAME_TITLE% in the HTML, game.name in the code, only the dev port in vite.config.ts', () => {
  for (const page of ['index.html', 'game.html']) assert.match(read(page), /<title>%GAME_TITLE%<\/title>/, page);
  assert.match(read('src/home/main.tsx'), /import \{ game \} from 'virtual:jx-game';/);
  assert.match(read('src/home/main.tsx'), /tagline=\{game\.tagline\}/);
  const v = code(read('vite.config.ts'));
  assert.match(v, /plugins: \[jazaix\(\{ devPort: GAME_DEV_PORT \}\), react\(\)\]/, 'jazaix({ devPort }) only: the plugin reads the slug and the settings from jx.json');
  assert.match(v, /import \{ GAME_DEV_PORT \} from '\.\/src\/shared\/game\.ts';/);
  assert.doesNotMatch(code(read('src/shared/game.ts')), /\bGAME_(TITLE|TAGLINE)\b/, 'game.ts keeps the slug and the dev port only');
});
