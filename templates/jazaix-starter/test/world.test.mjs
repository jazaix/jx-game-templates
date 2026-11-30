// The world's numbers (src/world/world.ts): the floor, the pad and the play area. The ground under the player is the
// platform's: the baseplate hands its size to the player (jx-sdk-react docs/parts.md; the starter's wiring of it is
// one of the platform's checks, `jx check`).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as world from '../src/world/world.ts';

const { FLOOR_SIZE, BOUNDS_INSET, SPAWN_PAD, BOUNDS } = world;

test('the floor is big and the play area sits inside it', () => {
  assert.equal(FLOOR_SIZE, 200);
  assert.equal(BOUNDS.shape, 'rect');
  assert.equal(BOUNDS.halfX, FLOOR_SIZE / 2 - BOUNDS_INSET);
  assert.equal(BOUNDS.halfZ, FLOOR_SIZE / 2 - BOUNDS_INSET);
  assert.ok(BOUNDS.halfX < FLOOR_SIZE / 2 && BOUNDS.halfZ < FLOOR_SIZE / 2, 'the walls stand on the floor, not past its edge');
  assert.ok(BOUNDS.floorY < 0, 'a body that falls is put back on the pad');
});

test('one spawn pad, with a stable id, wholly inside the play area', () => {
  assert.equal(SPAWN_PAD.id, 'spawn');
  assert.deepEqual(SPAWN_PAD.position, [0, 0, 0]);
  assert.ok(SPAWN_PAD.width > 0 && SPAWN_PAD.depth > 0, 'an AREA: joiners are spread inside it');
  assert.ok(Math.abs(SPAWN_PAD.position[0]) + SPAWN_PAD.width / 2 < BOUNDS.halfX);
  assert.ok(Math.abs(SPAWN_PAD.position[2]) + SPAWN_PAD.depth / 2 < BOUNDS.halfZ);
});

test('the world is frozen: every client declares the same pad, byte for byte, for the whole session', () => {
  for (const v of [SPAWN_PAD, SPAWN_PAD.position, BOUNDS]) assert.ok(Object.isFrozen(v));
  assert.throws(() => { 'use strict'; SPAWN_PAD.width = 9; }, TypeError);
});
