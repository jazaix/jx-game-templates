// THE ROOM SCRIPT: the game's code that runs once per room, on the platform's room host, beside the engine. It is the
// one authority for what every player must agree on (a clock, rounds, scores, pickups). This one is the smallest that
// is real: it answers the page's ask with a picture of the room, so the loading gate knows the script is there. Grow it
// from here; src/shared/room-events.ts is the one table of what the page and the script say to each other.
//
// One class, at this fixed path (src/room-script/main.ts). The platform's runner calls its lifecycle methods:
//   onStart(room)           the room starts (a fresh instance after any restart)
//   onJoin(player)          a player joined; the return value is their catch-up
//   onLeave(player)         a player left
//   onMessage(player, msg)  a page sent { name, data }: check it, it is a player's input
//   onTick(dt)              the loop, tickHz times a second (dt in seconds)
//   onRoundEnd()            the round's record for the leaderboard (call this.endRound() when a round ends)
//   getSnapshot()           what a restarted room gets back (onRestore)
// Helpers: this.players, this.send(player, msg) (only that player), this.broadcast(msg), this.playerIdOf(player) (the
// verified account id, or null), this.log(...), this.room.now() (room time).
// No Node API, no Date.now() (this.room.now()), no Math.random(), no timer: deadlines are numbers on `this`. A method
// that throws loses its own work, so bad input is dropped, never thrown on.
import { JxRoomScript } from '@jazaix/jx-sdk/room-script';
import { ROOM_STATE, ROOM_SYNC } from '../shared/room-events.ts';

/** This script's build, compared by the page's handshake when it knows its own (null: no comparison). */
export const SCRIPT_BUILD = 'room-2';

/** The answer to an ask, and the joiner's catch-up: the same picture of the room. */
export function roomPicture(players: number): { players: number; build: string } {
  return { players, build: SCRIPT_BUILD };
}

export default class BaseplateRoom extends JxRoomScript {
  static tickHz = 10;

  onStart() {}

  onJoin(_player: number) {
    return roomPicture(this.players.length);
  }

  onLeave(_player: number) {}

  onMessage(player: number, msg: { name: string; data: unknown }) {
    // Only a player in the room is answered; anything else is dropped.
    if (msg.name === ROOM_SYNC && this.players.includes(player)) this.send(player, { name: ROOM_STATE, data: roomPicture(this.players.length) });
  }

  onTick(_dt: number) {}

  onRoundEnd() {
    return null;   // this starter has no rounds: nothing for the leaderboard
  }

  getSnapshot() {
    return undefined;   // nothing to keep across a restart: the roster comes back with the players
  }
}
