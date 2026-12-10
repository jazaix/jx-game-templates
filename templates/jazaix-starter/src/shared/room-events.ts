// THE ROOM SCRIPT'S EVENTS: one table for the page and the room script (src/room-script/main.ts). APPEND ONLY: a
// byte is also the field number of a later wire schema, so a name keeps its byte for ever and a byte is never reused.
// 0x42 is the platform's catch-up (onJoin's return value), named here as the platform names it.
//
// The SDK comes from the package name on purpose: the page's bridge reads the registry of the ONE SDK instance the
// build uses, and the room script's bundle and the node tests resolve the same name.
import { defineJxRemoteScriptEvents } from '@jazaix/jx-sdk-core';

/** name -> type byte. C = the page, S = the room script. */
export const ROOM_EVENT_BYTES = Object.freeze({
  catchup: 0x42,         // S -> C   { players, build, kept }   the joiner's catch-up (platform)
  'room:sync': 0x60,     // C -> S   {}                   ask for the room's state (the loading gate asks until answered)
  'room:state': 0x70,    // S -> one { players, build, kept }   the answer
} as const);

export type RoomEventName = keyof typeof ROOM_EVENT_BYTES;

/** The page's ask and the script's answers that end the loading gate's wait (<JxRemoteScriptNet handshake>). */
export const ROOM_SYNC = 'room:sync';
export const ROOM_STATE = 'room:state';

/** The registry both sides share. Declared at import: before the bridge or the script sends anything. */
export const ROOM_EVENTS = defineJxRemoteScriptEvents(ROOM_EVENT_BYTES);
