// THIS GAME'S LEVEL (src/world/parts.ts): the five parts are what the game says they are, and they fit together.
// The rules every parts list keeps are the platform's (test/parts.test.mjs runs them); this file is about THIS list.
import test from 'node:test';
import assert from 'node:assert/strict';
// The platform's pure parts code (no three.js, no React), by its public entry: the same instances and colliders the
// game runs on.
import { jxPartInstances, jxPartCollidersFrom } from '@jazaix/jx-sdk-react/parts/part';
import { PARTS } from '../src/world/parts.ts';
import { SPAWN_PAD } from '../src/world/world.ts';

/** The ramp's six corners in the asset's own frame. In the game the platform hands in its own ramp's `rampVerts`
 *  (jxPartColliders); this copy is the same six corners. */
const rampVerts = (width, rise, run) => [0, 0, 0, 0, rise, 0, run, 0, 0, 0, 0, width, 0, rise, width, run, 0, width];
const COLLIDERS = jxPartCollidersFrom(jxPartInstances(PARTS), rampVerts);
const byId = (id) => { const i = PARTS.findIndex((p) => p.id === id); assert.ok(i >= 0, `no part "${id}"`); return { part: PARTS[i], collider: COLLIDERS[i] }; };

/** A collider's corners in the world (a turn about +y, then the move). */
function worldPoints(c) {
  const local = [];
  if (c.verts) for (let i = 0; i < c.verts.length; i += 3) local.push([c.verts[i], c.verts[i + 1], c.verts[i + 2]]);
  else for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) local.push([sx * c.size[0], sy * c.size[1], sz * c.size[2]]);
  const a = 2 * Math.atan2(c.rotation[1], c.rotation[3]), cos = Math.cos(a), sin = Math.sin(a);
  return local.map(([x, y, z]) => [c.pos[0] + x * cos + z * sin, c.pos[1] + y, c.pos[2] - x * sin + z * cos]);
}
/** The axis-aligned box around a collider: [[minX, minY, minZ], [maxX, maxY, maxZ]]. */
function box(c) {
  const pts = worldPoints(c);
  const along = (pick) => [0, 1, 2].map((k) => pick(...pts.map((p) => p[k])));
  return [along(Math.min), along(Math.max)];
}
const EPS = 1e-9;
const near = (got, want, what) => assert.ok(Math.abs(got - want) < EPS, `${what}: ${got} is not ${want}`);

test('the level: two boxes, a wall, and a ramp up to a platform', () => {
  assert.deepEqual(PARTS.map((p) => p.id), ['box-a', 'box-b', 'platform', 'ramp', 'wall']);
  assert.deepEqual(PARTS.map((p) => p.kind), ['block', 'block', 'block', 'ramp', 'block'], 'a wall is a block: two kinds only');
  assert.equal(COLLIDERS.length, PARTS.length, 'one collider per part');
  const { part: wall } = byId('wall');
  assert.ok(Math.min(wall.size[0], wall.size[2]) <= 1 && wall.size[1] >= 2 && Math.max(wall.size[0], wall.size[2]) >= 4, 'thin, tall and long');
});

test('the ramp leads onto the platform: its high edge is the platform\'s top edge, on the platform\'s near face', () => {
  const { part: ramp, collider: rampC } = byId('ramp');
  const { part: platform, collider: platformC } = byId('platform');
  assert.equal(ramp.size[1], platform.size[1], 'the ramp is as tall as the platform');
  const [pMin, pMax] = box(platformC);
  const top = worldPoints(rampC).filter((p) => Math.abs(p[1] - pMax[1]) < EPS);
  assert.equal(top.length, 2, 'the ramp\'s high edge');
  for (const p of top) {
    near(p[2], pMax[2], 'the high edge lies on the platform\'s near (+z) face');
    assert.ok(p[0] >= pMin[0] - EPS && p[0] <= pMax[0] + EPS, 'within the platform\'s width');
  }
  const [rMin] = box(rampC);
  near(rMin[1], 0, 'the ramp starts on the floor');
  assert.ok(rMin[2] >= pMax[2] - EPS, 'the ramp lies wholly in front of the platform, not inside it');
});

test('the ramp is a gentle walk: no steeper than 25 degrees, and wide enough for a body', () => {
  const { part: ramp } = byId('ramp');
  const degrees = Math.atan2(ramp.size[1], ramp.size[2]) * 180 / Math.PI;
  assert.ok(degrees <= 25, `${degrees.toFixed(1)} degrees`);
  assert.ok(ramp.size[0] >= 2);
});

test('no part stands inside another (the ramp only touches the platform)', () => {
  // Footprints as circles (rotation-proof, as in the parts rules): two parts are apart when their circles are.
  const circle = (p) => [p.position[0], p.position[2], Math.hypot(p.size[0], p.size[2]) / 2];
  for (let i = 0; i < PARTS.length; i++) for (let j = i + 1; j < PARTS.length; j++) {
    const a = PARTS[i], b = PARTS[j];
    if ([a.id, b.id].sort().join() === 'platform,ramp') continue;   // the test above places these two exactly
    const [ax, az, ar] = circle(a), [bx, bz, br] = circle(b);
    assert.ok(Math.hypot(ax - bx, az - bz) >= ar + br, `${a.id} and ${b.id} overlap`);
  }
});

test('everything is near the spawn pad, where a new arrival sees it', () => {
  for (const p of PARTS) {
    const d = Math.hypot(p.position[0] - SPAWN_PAD.position[0], p.position[2] - SPAWN_PAD.position[2]);
    assert.ok(d <= 30, `${p.id} is ${d.toFixed(1)} m from the pad`);
  }
});

test('colours: every part has its own', () => {
  assert.equal(new Set(PARTS.map((p) => p.colour.toLowerCase())).size, PARTS.length);
});
