// THE REPO OWNS THE GAME'S CONTENT (owner 2026-11-30): every setting, picture and level of the game lives here, in
// jx.json and the files it names. `jx publish` sends them; Studio shows them read-only (Name and slug are its only
// exceptions). These checks need nothing installed: plain Node, the files of this folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAME_SLUG } from '../src/shared/game.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const jx = JSON.parse(read('jx.json'));
const files = jx.files ?? {};
const PICTURE = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const MAX_BYTES = 100 * 1024;

/** A PNG's size and whether it has an alpha channel, from its header. */
function pngHeader(rel) {
  const b = readFileSync(join(root, rel));
  assert.deepEqual([...b.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], `${rel} is a PNG`);
  assert.equal(b.toString('ascii', 12, 16), 'IHDR', `${rel} starts with its header`);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha: b[25] === 6 || b[25] === 4 };
}
/** A path jx.json names: inside this folder, no "..", the picture kinds the platform takes, small, there. */
function picture(key, rel) {
  assert.equal(typeof rel, 'string', `files.${key} is a path`);
  assert.ok(!rel.split(/[\\/]/).includes('..') && !normalize(rel).startsWith(sep), `files.${key} is inside the game's folder`);
  assert.ok(PICTURE.has(extname(rel).toLowerCase()), `files.${key} is a PNG, JPEG, WebP or GIF`);
  assert.ok(existsSync(join(root, rel)), `files.${key} (${rel}) is there`);
  assert.ok(rel.startsWith(`${files.picturesDir}/`), `files.${key} is in files.picturesDir (${files.picturesDir}), where jx pictures puts it`);
  assert.ok(statSync(join(root, rel)).size <= MAX_BYTES, `${rel} is small (at most 100 KB)`);
}

test('jx.json settings: every setting the game page shows, in the repo', () => {
  const s = jx.settings;
  for (const k of ['name', 'tagline', 'description', 'emoji']) assert.ok(typeof s[k] === 'string' && s[k].trim(), `settings.${k}`);
  assert.ok(Array.isArray(s.tags) && s.tags.length <= 12 && s.tags.every((t) => typeof t === 'string' && t.length <= 24), 'settings.tags: at most 12 short words');
  assert.ok(['everyone', '9+', '13+'].includes(s.maturity), 'settings.maturity');
  assert.ok(['public', 'unlisted'].includes(s.visibility), 'settings.visibility');
  assert.ok(['everyone', 'friends'].includes(s.whoCanPlay), 'settings.whoCanPlay');
  assert.ok(Number.isInteger(s.roomSize) && s.roomSize >= 1, 'settings.roomSize');
  assert.ok(Number.isInteger(s.watchers) && s.watchers >= 0, 'settings.watchers');
  assert.equal(typeof s.keepPlaying, 'boolean', 'settings.keepPlaying');
  assert.ok(Array.isArray(s.howToPlay) && s.howToPlay.length >= 1 && s.howToPlay.length <= 6 && s.howToPlay.every((l) => typeof l === 'string' && l.length <= 160), 'settings.howToPlay: up to 6 short lines');
  assert.equal(s.leaderboard?.rank, 'seconds', 'settings.leaderboard ranks by the metric the room script reports');
  assert.equal(s.liveBranch, 'main');
});

test('jx.json files: the pictures, each a file of the repo in the platform\'s sizes', () => {
  assert.equal(files.picturesDir, 'jx/pictures', 'files.picturesDir: the jx/ folder (the build emits a picture a page shows)');
  picture('thumbnail', files.thumbnail);
  assert.deepEqual(pngHeader(files.thumbnail), { w: 1280, h: 720, alpha: false }, 'the thumbnail is 1280 x 720');
  picture('mark', files.mark);
  assert.deepEqual(pngHeader(files.mark), { w: 512, h: 512, alpha: true }, 'the mark is 512 x 512, with transparency');
  assert.ok(Array.isArray(files.hero) && files.hero.length >= 1 && files.hero.length <= 16, 'files.hero is a list of 1 to 16 pictures');
  files.hero.forEach((rel, i) => {
    picture(`hero[${i}]`, rel);
    if (rel.endsWith('.png')) assert.deepEqual(pngHeader(rel), { w: 1920, h: 1080, alpha: false }, `${rel} is 1920 x 1080`);
  });
  assert.equal(files.shareCard, undefined, 'no share card: the platform draws the link card');
});

test('jx.json files.levels: the level plan, and the levels the game has', () => {
  assert.equal(files.levels, 'jx/levels.json');
  const lv = JSON.parse(read(files.levels));
  assert.deepEqual(Object.keys(lv).sort(), ['levels', 'plan']);
  assert.ok(['order', 'random'].includes(lv.plan.mode), 'plan.mode');
  assert.deepEqual(Object.keys(lv.plan).sort(), ['first', 'mode', 'off', 'order']);
  // The starter declares no levels of its own (vite.config.ts passes no `levels`): its one level is the game itself,
  // named by its slug, as /jx-game.json lists it. A game with levels names each one here and in its build.
  assert.doesNotMatch(read('vite.config.ts'), /\blevels\s*:/);
  assert.deepEqual(lv.plan.order, [GAME_SLUG]);
  assert.deepEqual(Object.keys(lv.levels), [GAME_SLUG]);
  assert.ok(lv.plan.first === 'random' || lv.plan.order.includes(lv.plan.first), 'plan.first is "random" or a level');
  assert.ok(lv.plan.off.length < lv.plan.order.length, 'at least one level plays');
  for (const values of Object.values(lv.levels)) for (const n of Object.values(values)) assert.ok(Number.isInteger(n), 'a level\'s values are whole numbers');
  assert.equal(jx.settings.gameLoop?.levels ?? jx.settings.gameLoop?.plan, undefined, 'the levels live in the file only (settings.gameLoop keeps only values)');
});
