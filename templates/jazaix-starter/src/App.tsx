// THE GAME, as a shell: the platform provider, the loading gate, the canvas. No game logic lives here.
//
//   JxProvider            the platform HUD (top bar, chat, player list, join and leave feed, minimap and map, controls
//                         card, FPS meter), the join chime, and the move to a newer build
//     JxRemoteScriptNet   the bridge to this game's room script (src/room-script/main.ts), hosted by the platform
//     JxReadyProvider     the loading gate's phases
//       Canvas            JxWorld > JxScene > the world, the gate's canvas pieces, the players
//       JxLoadingScreen   the cover: everything is loaded, every shader compiled and the room script answered before Play
//
// What this starter leaves out, on purpose: tools, a lobby page, health.
import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { getJxLaunchSeat, jxLaunchReady, jxLobbyRoomFull, resolveJxPlayerName } from '@jazaix/jx-sdk-core';
import {
  JxProvider, JxWorld, JxScene, JxGraphicsQuality, JxSessionReport, JxDevConsole, JxRemoteScriptNet,
  JxReadyProvider, JxReadyFirstFrame, JxReadyGpuWarm, JxLoadingScreen, jxArrivedToPlay, jxFreshBuild,
  useJxAssetsThreePhase, useJxAppearancePhase, useJxPlayerReadyPhase, useJxNetworkPhase, useJxSoundsPhase, useJxState,
  exposeJxForChecks, markJxPlayedForChecks,
  useJxEventPhase,
} from '@jazaix/jx-sdk-react';
// The sounds the platform plays by name in this game, registered at import: before the gate's sounds phase mounts.
import './audio/sounds.ts';
// The name players read comes from jx.json (settings.name), built in by the platform's plugin: never a constant here.
import { game } from 'virtual:jx-game';
import { GAME_SLUG } from './shared/game.ts';
import { HOME_PATH } from './shared/routes.ts';
import { getClient } from './net/client.ts';
import { joinArgs } from './net/join.ts';
import { RoomLink } from './net/RoomLink.tsx';
import { ROOM_HANDSHAKE, ROOM_READY_EVENT, roomScript, roomScriptReady } from './net/room-script.ts';
import { World } from './world/World.tsx';
import { Players } from './player/Players.tsx';
import { JoinNotice } from './ui/JoinNotice.tsx';

// Read ONCE, at load, before anything rewrites the URL.
/** The name this player ASKS to join under: the account's, else the stored guest name, else the platform's guest
 *  name. The room has the last word (a launch code's account, a name typed at the gate): what is shown is the name
 *  the room answers with (player/Players.tsx, useJxMyName). */
const PLAYER_NAME: string = resolveJxPlayerName().name;
/** The player already pressed Play somewhere (a room link, HOME's PLAY, the portal): walk straight in. A cold visit
 *  to /game keeps the PLAY button. A constant: the room id this page adds to its own URL must not count. */
const ARRIVED: boolean = jxArrivedToPlay();
/** What the cover waits for. Assets, the player's look and every shader are behind 'gpu:warm'; 'assets:sounds' is
 *  every registered sound downloaded and decoded (audio/sounds.ts); 'script:catchup' is the room script's first
 *  answer (net/room-script.ts). */
const REQUIRED_PHASES = ['player:ready', 'render:firstFrame', 'gpu:warm', 'assets:sounds', 'network:connect', 'script:catchup'] as const;
/** The shader warm-up starts once the world's assets are in and the player's body exists. */
const GPU_WARM_AFTER = ['assets:three', 'player:ready'] as const;
/** This build's stamp on the session report: the page's jx-build meta (the publish step writes it), else 'dev'. */
const BUILD_ID: string = document.querySelector('meta[name="jx-build"]')?.getAttribute('content') || 'dev';

export default function App() {
  const client = useMemo(() => { const c = getClient(); exposeJxForChecks(c); return c; }, []);
  const [started, setStarted] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  // THE JOIN. After the portal's launch code (if any) is redeemed: the room the link names, else a quick join.
  useEffect(() => {
    let disposed = false;
    jxLaunchReady()
      .then(() => (disposed ? undefined : client.connect(joinArgs(window.location.search, PLAYER_NAME, getJxLaunchSeat))))
      .then(() => { if (!disposed) setJoinError(null); })
      .catch((e: unknown) => {
        if (disposed) return;
        setJoinError(jxLobbyRoomFull(e) ? 'This room is full.' : 'The room could not be joined.');
        console.error(`[${GAME_SLUG}] join failed:`, (e as Error)?.message ?? e);
      });
    // Leave the room when the page lets go of the client (and on Fast Refresh: no ghost players).
    return () => { disposed = true; client.disconnect(); };
  }, [client]);

  // AN OPEN TAB MOVES TO A NEWER BUILD. The provider checks the live build once at load and each time the tab comes
  // back into view, and reloads onto a newer one only at a moment the game calls safe. This game has no rounds and
  // nothing to lose (a reload walks back into the same room, by the link in the address bar), so every moment is
  // safe, and it says so once. A game with rounds passes a real answer instead: false while a round runs.
  useEffect(() => { jxFreshBuild.setSafe(true); }, []);

  const play = () => { markJxPlayedForChecks(); setStarted(true); };

  return (
    // The platform HUD shows from Play. Off, because this game has none of what they describe: the tool readout
    // (ammoHud) and the store panel (inventory). Health is off by default. The minimap (radar) and the big map on M
    // (radarMap) are left on, as a pair: on a floor this size they are how you find the others.
    <JxProvider client={client} hud={started} ammoHud={false} inventory={false}>
      {/* The room script runs on the platform's room host: this page is a bridge to it, never its host. */}
      <JxRemoteScriptNet script={roomScript} serverHosted handshake={ROOM_HANDSHAKE} />
      <RoomLink started={started} />
      <JxReadyProvider>
        <GatePhases />
        <Canvas shadows>
          <JxWorld>
            <JxScene placeId={GAME_SLUG}>
              <World />
              <JxReadyFirstFrame />
              {/* The quality tier is on before the warm-up renders, so the first tier is the one that gets compiled. */}
              <JxGraphicsQuality />
              <JxReadyGpuWarm after={GPU_WARM_AFTER} />
              <SessionReport started={started} />
              <Players name={PLAYER_NAME} started={started} />
            </JxScene>
          </JxWorld>
        </Canvas>
        <JxLoadingScreen
          title={game.name}
          requiredPhases={REQUIRED_PHASES}
          autoStart={ARRIVED}
          // A guest who opens a room link with no name picks one on HOME, then comes back into the same room.
          homeHref={HOME_PATH}
          onPlay={play}
        />
        {/* The platform's console on the ` key: always in a dev build, platform admins only in a published one. */}
        <JxDevConsole bareHotkey="`" layout="strip" position="bottom" played={started} />
      </JxReadyProvider>
      <JoinNotice message={joinError} />
    </JxProvider>
  );
}

/** The loading gate's phases. Each hook registers one phase with the JxReadyProvider above. */
function GatePhases() {
  useJxAssetsThreePhase();    // 'assets:three'      the sky, the floor and the avatar finished loading
  useJxAppearancePhase();     // 'assets:appearance' the player's look is downloaded and decoded
  useJxPlayerReadyPhase();    // 'player:ready'      my body is built and holds the camera
  useJxSoundsPhase();         // 'assets:sounds'     every registered sound is downloaded and decoded
  useJxNetworkPhase();        // 'network:connect'   the client is in a room
  // 'script:catchup' the room script answered. With no room host for the room (locally `jx dev` runs it in its own room) it
  // times out and the cover says so.
  useJxEventPhase({ id: 'script:catchup', label: 'Joining the room...', readyEvent: ROOM_READY_EVENT, isReady: roomScriptReady, timeoutMs: 15_000, startNow: true });
  return null;
}

/** The client session report (frame times, long frames, the graphics tier) from the first release: one small beacon
 *  every five minutes of play and when the tab is hidden. Inside the canvas, where the frames are. */
function SessionReport({ started }: { started: boolean }) {
  const { roomId, playerId } = useJxState() as { roomId: string | null; playerId: number | null };
  return (
    <JxSessionReport
      game={GAME_SLUG}
      enabled={started}
      buildId={BUILD_ID}
      context={() => ({ room: roomId, conn: playerId, phase: 'playing' })}
    />
  );
}
