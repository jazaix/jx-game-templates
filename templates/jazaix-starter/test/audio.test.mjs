// Which platform sounds this game registers (src/audio/cues.ts), and that the platform still has them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PLATFORM_CUES, missingSounds, pickSounds } from '../src/audio/cues.ts';
import { jxPlatformEntry } from '@jazaix/jx-sdk-react/checks';

const NEEDS_BUNDLER = 'this platform entry needs a bundler here (the package is linked as source)';

test('the cues: the join chime, and nothing this game cannot play', () => {
  assert.deepEqual([...PLATFORM_CUES], ['player-join']);
  assert.ok(Object.isFrozen(PLATFORM_CUES));
});

test('pickSounds: only the named sounds, in the list\'s order; an unknown name is left out', () => {
  const chime = { url: 'a' };
  const kill = { url: 'b' };
  const manifest = { kill, 'player-join': chime, collect: { url: 'c' } };
  const picked = pickSounds(manifest, ['player-join', 'kill', 'nope']);
  assert.deepEqual(Object.keys(picked), ['player-join', 'kill']);
  assert.equal(picked['player-join'], chime, 'the manifest\'s own entry, not a copy');
  assert.deepEqual(pickSounds(manifest, []), {});
  assert.deepEqual(pickSounds({}, ['player-join']), {});
});

test('pickSounds and missingSounds never read an inherited name', () => {
  assert.deepEqual(pickSounds({}, ['toString', 'constructor', '__proto__']), {});
  assert.deepEqual(missingSounds({}, ['toString']), ['toString']);
});

test('missingSounds: the cues the manifest does not have', () => {
  assert.deepEqual(missingSounds({ 'player-join': { url: 'a' } }, ['player-join']), []);
  assert.deepEqual(missingSounds({ 'player-join': null }, ['player-join', 'kill']), ['player-join', 'kill']);
});

// THE PLATFORM'S OWN SOUNDS ('@jazaix/jx-sdk-react/sounds', the entry src/audio/sounds.ts registers from). Nothing is
// downloaded or decoded: a sound is a name and a URL.
const sounds = await jxPlatformEntry('sounds');
test('every cue is a sound the platform defines, with a file behind it', { skip: !sounds && NEEDS_BUNDLER }, () => {
  const manifest = sounds.jxSoundManifest();
  assert.deepEqual(missingSounds(manifest, PLATFORM_CUES), []);
  for (const [name, entry] of Object.entries(pickSounds(manifest, PLATFORM_CUES))) {
    assert.match(String(entry.url), /^file:.*\.mp3$/, `${name} has one file`);
    assert.ok(existsSync(fileURLToPath(entry.url)), `${name}: ${entry.url} exists`);
  }
});
