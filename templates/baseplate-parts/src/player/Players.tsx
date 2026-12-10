// THE PLAYERS: you, and everyone else in the room. Both are platform components; this file only wires them.
//
// No tools, no weapons: the local player has no loadout and stands in the platform's civilian presentation
// (unarmed, the player's own saved avatar, free to walk). The seam for tools is the `loadout` prop below.
import { useCallback, useRef, useState } from 'react';
import { encodeJxPlayerInput, JX_INPUT } from '@jazaix/jx-sdk-core';
import {
  JxPlayer, JxRemotePlayers, JX_CIVILIAN, JX_INPUT_LOCK, createPosePacer, endJxBootErrorOverlay, jxPartColliders, useJx,
  useJxMyName, useJxState,
  type JxPlayerState,
} from '@jazaix/jx-sdk-react';
import { BOUNDS, SPAWN_PAD } from '../world/world.ts';
import { PARTS } from '../world/parts.ts';

/** THE CAMERA: the platform's look-around third person. Drag to look, wheel to zoom, W walks where the camera looks.
 *  It is a steady camera by construction: it follows the body's position and never the walk bob. */
const VIEW = Object.freeze({ mode: 'orbit' });

export function Players({ name, started }: { name: string; started: boolean }) {
  const client = useJx();
  const { playerId } = useJxState() as { playerId: number | null };
  // MY NAMEPLATE SAYS WHAT EVERYONE ELSE'S SCREEN SAYS: the name the room knows me by (an account's name after a
  // portal launch, a guest's name typed at the gate, a later rename). `name` is what the page resolved at load; it
  // only stands in until the join answers.
  const myName = useJxMyName() ?? name;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [handle, setHandle] = useState<any>(null);
  const pacer = useRef(createPosePacer());
  const last = useRef({ t: performance.now(), flags: -1, booted: false });

  // MY POSE GOES OUT: paced by the platform's pose pacer, flag edges (landed, started sprinting) at once, and the
  // body's facing rather than the camera's yaw, so nobody sees my body spin when I only look around.
  const sendPose = useCallback((s: JxPlayerState) => {
    if (!last.current.booted) { last.current.booted = true; endJxBootErrorOverlay(); }   // the first driven frame: boot is over
    const flags = (s.grounded ? JX_INPUT.GROUNDED : 0) | (s.sprint ? JX_INPUT.SPRINTING : 0) | (s.crouched ? JX_INPUT.CROUCHING : 0);
    const now = performance.now();
    const due = pacer.current.tick((now - last.current.t) / 1000);
    last.current.t = now;
    if (!due && flags === last.current.flags && !s.flush) return;
    last.current.flags = flags;
    client.sendInput(encodeJxPlayerInput({
      dx: s.vx, dz: s.vz, flags, angle: s.facing ?? s.yaw, x: s.x, y: s.y, z: s.z, pitch: s.pitch,
    }), s.sampleMs);
  }, [client]);

  return (
    <>
      <JxPlayer
        mode="local"
        selfId={playerId ?? 1}
        displayName={myName}
        // The engine decides where I arrive (it knows who else stands on the pad); the pad's centre is the fallback
        // for a join that never answers.
        spawnAuthority="engine"
        spawn={SPAWN_PAD.position}
        civilian={JX_CIVILIAN.LOBBY}
        view={VIEW}
        taunts={false}
        peekHint={false}
        chatBubbles
        bounds={BOUNDS}
        // One collider per part, from the same list that is drawn (the platform returns the same array for the same
        // list). The ground is the baseplate's: the platform hands it over by itself.
        staticColliders={jxPartColliders(PARTS)}
        // Built and spawned behind the loading cover, frozen until Play (the camera stays alive).
        inputLock={started ? null : JX_INPUT_LOCK.ARRIVAL}
        onState={sendPose}
        onReady={setHandle}
      />
      {/* Everyone else: bodies, saved avatars, nameplates, chat bubbles, distance LOD and the join queue. */}
      <JxRemotePlayers localHandle={handle} civilian={JX_CIVILIAN.LOBBY} chatBubbles />
    </>
  );
}
