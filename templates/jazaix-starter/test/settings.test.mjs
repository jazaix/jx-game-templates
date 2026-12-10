// jx.json, THE GAME'S ONE SETTINGS FILE: the slug, the settings players read (name, tagline, ...), the key files (page,
// room script, icon, built folder). The code never keeps a second copy of the name: it reads virtual:jx-game, which the
// platform's plugin builds from jx.json. And the platform pins: plain versions, no address in the lockfile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { jxGameFiles } from '@jazaix/jx-sdk-react/checks';
import { GAME_SLUG } from '../src/shared/game.ts';

const { root, read, code, filesUnder } = jxGameFiles(new URL('..', import.meta.url));
const jx = JSON.parse(read('jx.json'));

test('jx.json: the slug, the settings players read, the key files', () => {
  assert.equal(jx.slug ?? GAME_SLUG, GAME_SLUG, 'jx.json slug and GAME_SLUG (src/shared/game.ts) are one name');
  assert.ok(jx.settings?.name?.trim(), 'settings.name: the name players read (the page title)');
  assert.ok(jx.settings?.tagline?.trim(), 'settings.tagline: one line under the name');
  // the settings every game sets (jx checklist "Game settings in jx.json": name, tagline, roomSize, watchers, howToPlay)
  assert.ok(Number.isInteger(jx.settings.roomSize) && jx.settings.roomSize > 0, 'settings.roomSize: players in one room');
  assert.ok(Number.isInteger(jx.settings.watchers) && jx.settings.watchers >= 0, 'settings.watchers: watchers in one room');
  assert.ok(Array.isArray(jx.settings.howToPlay) && jx.settings.howToPlay.length > 0 && jx.settings.howToPlay.length <= 6, 'settings.howToPlay: one to six lines, the game page\'s How to play');
  for (const line of jx.settings.howToPlay) assert.ok(typeof line === 'string' && line.trim() && line.length <= 160, `settings.howToPlay: "${line}" is one line of at most 160 characters`);
  assert.equal(jx.settings.keepPlaying, false, 'settings.keepPlaying: off until the game has crew to keep a room playing');
  assert.equal(jx.settings.liveBranch, 'main', 'settings.liveBranch: jx publish live publishes main');
  assert.equal(jx.entry, undefined, 'files.page, not the older entry');
  assert.equal(jx.dir, undefined, 'files.dist, not the older dir');
  assert.equal(jx.files?.dist, 'dist');
  for (const key of ['page', 'icon']) assert.ok(existsSync(join(root, jx.files?.[key] ?? '')), `files.${key} (${jx.files?.[key]}) is there`);
  const hasScript = existsSync(join(root, 'src/room-script/main.ts'));
  assert.equal(jx.files.roomScript, hasScript ? 'src/room-script/main.ts' : undefined, 'files.roomScript names the room script when there is one');
});

test('the icon: a small square SVG, plain shapes, readable at 16 px', () => {
  assert.equal(jx.files.icon, 'jx/pictures/icon.svg');
  const svg = read(jx.files.icon);
  const box = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  assert.ok(box && box[1] === box[2], 'square (viewBox="0 0 64 64")');
  assert.ok(svg.length < 2048, 'small: a few plain shapes');
  assert.doesNotMatch(svg, /<(script|style|image|foreignObject|a)\b|\son\w+=|href="http/i, 'nothing the platform refuses');
  assert.doesNotMatch(svg, /<text\b/, 'shapes, not text: text is unreadable at 16 px');
});

test('the name is jx.json\'s: the code reads virtual:jx-game and keeps no constant of its own', () => {
  for (const f of filesUnder('src', (n) => /\.(tsx?|mjs)$/.test(n))) assert.doesNotMatch(code(read(f)), /\bGAME_(TITLE|TAGLINE)\b/, `${f}: the name and tagline come from jx.json`);
  for (const f of ['src/App.tsx', 'src/home/main.tsx']) assert.match(read(f), /import \{ game \} from 'virtual:jx-game';/, f);
  assert.match(read('src/home/main.tsx'), /title=\{game\.name\.toUpperCase\(\)\}/);
  assert.match(read('src/home/main.tsx'), /tagline=\{game\.tagline\}/);
});

test('the platform pins: plain versions, one platform version, the CLI by alias, no address in the lockfile', () => {
  const pkg = JSON.parse(read('package.json'));
  const sdk = pkg.dependencies['@jazaix/jx-sdk-core'];
  assert.match(sdk, /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/, '@jazaix/jx-sdk-core by plain version');
  assert.equal(pkg.dependencies['@jazaix/jx-sdk-react'], sdk, 'one platform version');
  assert.equal(pkg.devDependencies.jazaix, `npm:@jazaix/jazaix@${sdk}`, 'the jx command, from the same platform');
  assert.equal(pkg.scripts['dev'], 'jazaix dev', 'npm run dev starts jx dev');
  assert.match(read('.npmrc'), /^omit-lockfile-registry-resolved=true$/m);
  assert.doesNotMatch(read('.npmrc'), /registry\s*=/, 'the platform comes from your npm config (jx login), never from the game');
});
