// THE WORLD AS DATA: the floor, the spawn pad, the play area. Pure (no three.js, no SDK), so the scene, the player
// and the tests all read the same numbers. Frozen: nothing changes these while the game runs.
//
// Units are metres. The floor's top is y = 0 and it is centred on the origin.

type Vec3 = [number, number, number];

/** Runtime-frozen, typed as written (the platform's props take plain tuples, not readonly ones). */
export function frozen<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const v of Object.values(value as Record<string, unknown>)) frozen(v);
    Object.freeze(value);
  }
  return value;
}

/** The side of the square floor. The platform's baseplate draws it, and the player's ground is built from it. */
export const FLOOR_SIZE = 200;
/** How far inside the floor's edge the invisible walls stand. */
export const BOUNDS_INSET = 2;

/**
 * THE ONE SPAWN PAD. Every client declares exactly this pad, from this one constant, so what each client tells the
 * engine is identical (with no room script the pads are what the clients declare). The engine places every joiner at
 * a point inside the pad's `width` x `depth` area, away from whoever already stands there, so "everyone spawns in the
 * same place" without two bodies landing inside each other. The visible pad is the platform's own (1.8 m, centred).
 */
export const SPAWN_PAD: { id: string; position: Vec3; width: number; depth: number } = frozen({
  id: 'spawn',
  position: [0, 0, 0] as Vec3,
  width: 4,
  depth: 4,
});

/** THE PLAY AREA: tall invisible walls just inside the floor's edge, and a net that puts a fallen body back on the pad. */
export const BOUNDS: { shape: 'rect'; halfX: number; halfZ: number; floorY: number } = frozen({
  shape: 'rect' as const,
  halfX: FLOOR_SIZE / 2 - BOUNDS_INSET,
  halfZ: FLOOR_SIZE / 2 - BOUNDS_INSET,
  floorY: -6,
});
