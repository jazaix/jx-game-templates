// THE GAME'S SOUNDS, REGISTERED ONCE AT IMPORT. No sound of its own: this game only makes the platform's cues audible.
//
// Two steps, both platform pieces:
//   1. `jxSoundManifest()` ('@jazaix/jx-sdk-react/sounds') is every sound the platform defines, in the form the sound
//      service takes. Importing that entry is what defines the platform's UI sounds;
//   2. `registerJxSounds` (jx-sdk) hands the service the ones this game plays (audio/cues.ts).
// The loading gate's sounds phase (useJxSoundsPhase in App.tsx) then downloads and decodes them before Play, so the
// first chime after Play costs no request. The footsteps are not here: they belong to the player's body.
import { registerJxSounds } from '@jazaix/jx-sdk-core';
import { jxSoundManifest } from '@jazaix/jx-sdk-react/sounds';
import { PLATFORM_CUES, missingSounds, pickSounds } from './cues.ts';

const manifest = jxSoundManifest();
// A cue the platform renamed or removed would be silence from here on: say so once, at load, by name.
const missing = missingSounds(manifest, PLATFORM_CUES);
if (missing.length) console.warn(`[audio] not in the platform's sound manifest: ${missing.join(', ')}`);
registerJxSounds(pickSounds(manifest, PLATFORM_CUES));
