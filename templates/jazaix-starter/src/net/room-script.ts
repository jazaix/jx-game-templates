// THE PAGE'S SIDE OF THE ROOM SCRIPT: what <JxRemoteScriptNet> is given, and when the loading gate may open.
//
// The room's script runs on the platform's room host (serverHosted): the page never runs it, it is a bridge. After each
// join the page asks (ROOM_SYNC) until the script answers (ROOM_STATE); the platform announces every status of that
// handshake (asking, ready, stalled). 'ready' opens the gate's 'script:catchup' phase (src/App.tsx).
import { eventBus } from '@jazaix/jx-sdk-core';
import { onJxRoomScriptStatus, type JxRemoteScriptNetHandshake } from '@jazaix/jx-sdk-react';
import roomScript from '../room-script/main.ts';
import { ROOM_STATE, ROOM_SYNC } from '../shared/room-events.ts';

export { roomScript };

/** The handshake: a module constant (a new object would restart it). */
export const ROOM_HANDSHAKE: JxRemoteScriptNetHandshake = Object.freeze({ ask: ROOM_SYNC, answers: [ROOM_STATE] });

/** Said on the platform's bus once the room script first answers. */
export const ROOM_READY_EVENT = 'game:room-script-ready';

let ready = false;
onJxRoomScriptStatus((s) => {
  if (s.state !== 'ready' || ready) return;
  ready = true;
  eventBus.emit(ROOM_READY_EVENT, null);
});

/** True once the room script has answered on this page. */
export function roomScriptReady(): boolean {
  return ready;
}
