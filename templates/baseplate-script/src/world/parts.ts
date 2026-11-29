// THE PARTS: the objects placed in the world, one line each. This is the file a game fills in.
// The starter has none.
//
// A part is a box or a ramp (a wall is a thin, tall block). What a part is, how it is drawn and what the player bumps
// into are the platform's (jx-sdk-react: JxPart, <JxParts>, jxPartColliders). The platform's rules for a list are
// jxPartsProblems in '@jazaix/jx-sdk-react/parts/part': it returns what is wrong with one, and nothing for a good one.
import type { JxPart } from '@jazaix/jx-sdk-react';
import { frozen } from './world.ts';

/** THIS GAME'S PARTS. */
export const PARTS: readonly JxPart[] = frozen<JxPart[]>([]);
