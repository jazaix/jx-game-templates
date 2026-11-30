// WHICH PLATFORM SOUNDS THIS GAME PLAYS. Pure (no SDK, no asset import), so a unit test can read it.
//
// The platform plays its 2D cues by NAME through the sound service, and the service only knows the names a game
// registered: a cue nobody registered is silence, plus one console line. A registered sound is also a download before
// Play. So this is a list, and it holds exactly what can be heard in this game.

/**
 * The platform cues heard here, by the names the platform gives them ('@jazaix/jx-sdk-react/sounds'):
 *   'player-join'   the chime when someone else walks into the room (<JxProvider joinSound>, on by default)
 *
 * What a game adds when it adds the feature: 'crew-join' with a crew, 'kill' and 'death-ring' with health (`vitals`),
 * 'countdown-tick' and 'countdown-go' with a round countdown.
 */
export const PLATFORM_CUES: readonly string[] = Object.freeze(['player-join']);

/** `manifest` has a sound under `name` (its own entry: never a name an object inherits, like 'toString'). */
function has(manifest: Readonly<Record<string, unknown>>, name: string): boolean {
  return Object.prototype.hasOwnProperty.call(manifest, name) && !!manifest[name];
}

/** The entries of `manifest` named in `names`, in that order. A name the manifest does not have is left out. */
export function pickSounds<T>(manifest: Readonly<Record<string, T>>, names: readonly string[]): Record<string, T> {
  const out: Record<string, T> = {};
  for (const n of names) if (has(manifest, n)) out[n] = manifest[n];
  return out;
}

/** The names in `names` that `manifest` does not have ([] = every cue will be heard). */
export function missingSounds(manifest: Readonly<Record<string, unknown>>, names: readonly string[]): string[] {
  return names.filter((n) => !has(manifest, n));
}
