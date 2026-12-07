// THE WORLD: a sky, a big floor, one spawn pad and the parts. Every piece is a platform component; the numbers are
// world.ts and the parts are parts.ts.
// The sky and the floor are library pieces the game picks: these two lines ship them (the daylight sky, drawn
// procedurally with no image file, the plate and its texture). Without them <JxEnvironment> is the light only and
// <JxBaseplate> draws nothing. A game whose sky draws the default panorama image imports
// '@jazaix/jx-sdk-react/sky/panorama' instead of '/sky' (it ships a 1.1 MB file and loads it before Play).
import '@jazaix/jx-sdk-react/sky';
import '@jazaix/jx-sdk-react/baseplate';
import { JxEnvironment, JxBaseplate, JxPlayerSpawn, JxParts } from '@jazaix/jx-sdk-react';
import { FLOOR_SIZE, SPAWN_PAD } from './world.ts';
import { PARTS } from './parts.ts';

export function World() {
  return (
    <>
      {/* The sky and the light, as one named mood (sun, ambient, shadows, sky, haze). */}
      <JxEnvironment name="daylight" />
      {/* The floor, and the ground under the player: the plate hands its size to the player's own physics world, so
          the walkable ground is as large as the floor that is drawn. physics={false}: this game has no scene-wide
          physics world for the plate to join. */}
      <JxBaseplate size={FLOOR_SIZE} physics={false} />
      {/* The one spawn pad. The engine reads it and places every joiner inside its area. */}
      <JxPlayerSpawn id={SPAWN_PAD.id} position={SPAWN_PAD.position} width={SPAWN_PAD.width} depth={SPAWN_PAD.depth} />
      {/* The parts (world/parts.ts), drawn by the platform. Their colliders come from the same list, in
          player/Players.tsx. An empty list draws nothing. */}
      <JxParts parts={PARTS} />
    </>
  );
}
