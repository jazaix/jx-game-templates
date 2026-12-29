// THE ROOM SCRIPT: the game's code that runs once per room, on the platform's room host, beside the engine. It is the
// one authority for what every player must agree on (a clock, rounds, scores, pickups). This one is small but real:
//   - it answers the page's ask with a picture of the room, so the loading gate knows the script is there;
//   - it keeps the room's board: the time each player spends here, posted every STRETCH_SECONDS of room time.
// Grow it from here; src/shared/room-events.ts is the one table of what the page and the script say to each other.
//
// One class, at the path jx.json "files.roomScript" names (src/room-script/main.ts). The platform's runner calls:
//   onStart(room)           the room starts (a fresh instance after any restart)
//   onJoin(player)          a player joined; the return value is their catch-up
//   onLeave(player)         a player left
//   onMessage(player, msg)  a page sent { name, data }: check it, it is a player's input
//   onTick(dt)              the loop, tickHz times a second (dt in seconds)
//   onRoundEnd()            the round's record for the leaderboard (after this.endRound())
//   getSnapshot()           what a restarted room gets back (onRestore)
// Helpers: this.players, this.send(player, msg) (only that player), this.broadcast(msg), this.playerIdOf(player) (the
// verified account id, or null), this.keepPlaying(), this.log(...), this.endRound(), this.room.now() (room time).
// No Node API, no Date.now() (this.room.now()), no Math.random(), no timer: deadlines are numbers on `this`. A method
// that throws loses its own work, so bad input is dropped, never thrown on.
import { JxRoomScript, createJxMatchPhaseFramer, defineJxBoard, type JxRoundRecord } from '@jazaix/jx-sdk-core/room-script';
import { NETWORK_PRECISION } from '../shared/network.ts';
import { ROOM_STATE, ROOM_SYNC } from '../shared/room-events.ts';

/** The game's wire precision (src/shared/network.ts), read by the platform's room host from this export. */
export const JX_NET_PRECISION = NETWORK_PRECISION;

/** This script's build, compared by the page's handshake when it knows its own (null: no comparison). */
export const SCRIPT_BUILD = 'room-3';

/**
 * THE BOARD: what this game's round records carry, declared once. `jx publish` reads this export from the built script
 * and sends it with the publish, so Studio shows the board before any round is played. Its columns on the game's
 * page are jx.json settings.leaderboard (same key: seconds).
 */
export const BOARD = defineJxBoard({ metrics: [{ key: 'seconds', agg: 'sum', label: 'Time here', unit: 's' }], rank: 'seconds' });

/** One "round" of this starter: this much room time with somebody in it, then the board gets a record. */
export const STRETCH_SECONDS = 600;

/** The answer to an ask, and the joiner's catch-up: the same picture of the room. */
export function roomPicture(players: number, kept: boolean): { players: number; build: string; kept: boolean } {
  return { players, build: SCRIPT_BUILD, kept };
}

export default class StarterRoom extends JxRoomScript {
  static tickHz = 10;

  /** Seconds each connection has been here in this stretch. */
  seconds = new Map<number, number>();
  /** Room time in this stretch with somebody in it. */
  stretch = 0;
  /** True while the platform keeps this room playing with crew (jx.json settings.keepPlaying, off in this starter). */
  kept = false;
  /**
   * THE MATCH:PHASE FRAMER, for when this game grows rounds. A round game re-sends its whole `match:phase` frame every
   * couple of seconds so a late screen never misses the clock; sent through the framer, a frame that did not change
   * goes out as a tiny beat instead of the whole frame, and every change carries a higher `seq`. Add 'match:phase' to
   * src/shared/room-events.ts, then: this.sendPhase({ phase: 'playing', round: 1, endsAt }).
   */
  phaseFramer = createJxMatchPhaseFramer();

  /** Broadcast the round's `match:phase` frame through the framer (stamps serverNow, now and seq). */
  sendPhase(frame: Record<string, unknown>) {
    this.broadcast({ name: 'match:phase', data: this.phaseFramer.frame(frame, null, this.room.now()) });
  }

  onStart() {
    this.kept = this.keepPlaying();
    // CREW: with settings.keepPlaying on, the platform keeps one room playing with crew in every free seat, and a human
    // takes a crew seat at once. A game with rounds starts one straight away in such a room instead of waiting:
    // if (this.kept) this.log('kept room: crew are playing, a round can start now');
  }

  onJoin(player: number) {
    if (!this.seconds.has(player)) this.seconds.set(player, 0);
    return roomPicture(this.players.length, this.kept);
  }

  onLeave(_player: number) {
    // The time stays counted until the stretch ends: leaving and coming back never loses it.
  }

  onMessage(player: number, msg: { name: string; data: unknown }) {
    // Only a player in the room is answered; anything else is dropped.
    if (msg.name === ROOM_SYNC && this.players.includes(player)) this.send(player, { name: ROOM_STATE, data: roomPicture(this.players.length, this.kept) });
  }

  onTick(dt: number) {
    const here = this.players;
    if (here.length === 0 || !(dt > 0)) return;
    for (const p of here) this.seconds.set(p, (this.seconds.get(p) ?? 0) + dt);
    this.stretch += dt;
    if (this.stretch >= STRETCH_SECONDS) this.endRound();
  }

  onRoundEnd(): JxRoundRecord | null {
    // Only players with a verified account are on the board (a guest plays, but has no board id).
    const players: JxRoundRecord['players'] = [];
    for (const [conn, s] of this.seconds) {
      const playerId = this.playerIdOf(conn);
      if (playerId && s >= 1) players.push({ playerId, metrics: { seconds: Math.round(s) } });
    }
    const now = Math.round(this.room.now());
    this.seconds = new Map(this.players.map((p) => [p, 0]));
    this.stretch = 0;
    if (players.length === 0) return null;
    // the record the platform posts to the board: the board's metrics and rank, and each player's numbers
    return { roundId: `stretch-${now}`, endedAt: now, metrics: BOARD.metrics.map((m) => ({ ...m })), rank: BOARD.rank ?? 'seconds', players };
  }

  getSnapshot() {
    return undefined;   // nothing to keep across a restart: the roster comes back with the players
  }
}
