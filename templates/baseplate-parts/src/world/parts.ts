// THE PARTS: the objects placed in the world, one line each. This is the file a game fills in, and the one file
// of code where this game differs from the empty starter.
//
// A part is a box or a ramp (a wall is a thin, tall block). What a part is, how it is drawn and what the player bumps
// into are the platform's (jx-sdk-react: JxPart, <JxParts>, jxPartColliders). The platform's rules for a list are
// jxPartsProblems in '@jazaix/jx-sdk-react/parts/part': it returns what is wrong with one, and nothing for a good one.
//
//   position   the centre of the part's BASE, metres. The spawn pad is at the origin; -z is ahead of a new arrival.
//   size       width (x), height (y), depth (z), metres.
//   rotationY  a turn about the vertical axis, radians. A ramp climbs towards +z; half a turn makes it climb towards -z.
import type { JxPart } from '@jazaix/jx-sdk-react';
import { frozen } from './world.ts';

/** THIS GAME'S PARTS: two boxes, a wall, and a ramp up to a platform. */
export const PARTS: readonly JxPart[] = frozen<JxPart[]>([
  // Two boxes to walk around.
  { id: 'box-a', kind: 'block', position: [-8, 0, -10], size: [2, 2, 2], colour: '#3b82f6' },
  { id: 'box-b', kind: 'block', position: [-12, 0, -7], size: [3, 1, 3], rotationY: 0.5, colour: '#f59e0b' },
  // A platform, and the ramp that leads up to it: the ramp's high edge meets the platform's near face, at its top.
  { id: 'platform', kind: 'block', position: [10, 0, -14], size: [8, 2, 8], colour: '#94a3b8' },
  { id: 'ramp', kind: 'ramp', position: [10, 0, -7], size: [4, 2, 6], rotationY: Math.PI, colour: '#22c55e' },
  // A wall: a thin, tall block.
  { id: 'wall', kind: 'block', position: [0, 0, 12], size: [12, 3, 0.5], colour: '#e2e8f0' },
]);
