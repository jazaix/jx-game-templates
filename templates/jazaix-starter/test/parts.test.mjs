// THE PARTS (src/world/parts.ts): this game's list keeps the platform's rules, and the platform draws it and makes it
// solid. What a part is, its picture and its collider are jx-sdk-react's (src/parts, docs/parts.md) and are tested
// there, down to every drawn corner of the real meshes against the collider corners. How the starter wires the list
// (<JxParts>, jxPartColliders) is one of the platform's checks (`jx check`).
import test from 'node:test';
import assert from 'node:assert/strict';
// The platform's parts rules are pure (no three.js, no React): its public entry, by its package name.
import { JX_MAX_PARTS, jxPartsProblems, jxPartInstances } from '@jazaix/jx-sdk-react/parts/part';
import { jxGameFiles } from '@jazaix/jx-sdk-react/checks';
import { PARTS } from '../src/world/parts.ts';
import { BOUNDS, SPAWN_PAD } from '../src/world/world.ts';

const { read, code } = jxGameFiles(new URL('..', import.meta.url));

/** What this game's parts must keep: inside the play area, and off the spawn pad's area. */
const RULES = { bounds: BOUNDS, pads: [SPAWN_PAD] };

test('this game\'s parts are valid: the platform\'s rules, this world\'s play area and spawn pad', () => {
  assert.deepEqual(jxPartsProblems(PARTS, RULES), []);
  assert.ok(PARTS.length <= JX_MAX_PARTS);
  assert.ok(Object.isFrozen(PARTS) && PARTS.every((p) => Object.isFrozen(p) && Object.isFrozen(p.position) && Object.isFrozen(p.size)), 'frozen: every client builds the same level');
  assert.deepEqual(jxPartInstances(PARTS).map((i) => i.id), PARTS.map((p) => p.id), 'every part is drawn and solid: the platform leaves none out');
});

test('the rules are the platform\'s and they bite here: a part on the pad or past the walls is refused', () => {
  const part = (over) => ({ id: 'x', kind: 'block', position: [20, 0, 20], size: [4, 2, 4], colour: '#22c55e', ...over });
  assert.deepEqual(jxPartsProblems([part({})], RULES), []);
  assert.match(jxPartsProblems([part({ position: [1, 0, 1] })], RULES).join('\n'), /spawn pad/);
  assert.match(jxPartsProblems([part({ position: [BOUNDS.halfX, 0, 0] })], RULES).join('\n'), /outside the play area/);
  assert.match(jxPartsProblems([part({ kind: 'sphere' })], RULES).join('\n'), /unknown kind/);
});

test('parts.ts is the list and nothing else: the platform\'s part type, this world\'s freeze', () => {
  const imports = code(read('src/world/parts.ts')).split('\n').filter((l) => /^import /.test(l));
  assert.deepEqual(imports, ["import type { JxPart } from '@jazaix/jx-sdk-react';", "import { frozen } from './world.ts';"]);
  assert.match(code(read('src/world/parts.ts')), /export const PARTS: readonly JxPart\[\] = frozen<JxPart\[\]>\(\[/);
});
