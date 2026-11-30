// WHICH ROOM, AND WHAT THE ADDRESS BAR SAYS AFTERWARDS. Pure (no DOM, no SDK import), so a unit test can read it.
//
// Two doors, and no lobby:
//   /game?room=<id>   join that room (a shared link, a portal Join, HOME's room list, a `test-` room in a check)
//   /game             quick join: the engine picks the fullest room with a free seat, else opens a new one
// Under `jx dev` the platform sends every join to the dev room: jx.config.js names it as "devRoom" (the room `jx dev`
// runs the room script in, test-<slug>-dev) and jx-sdk's client.connect joins that room, whatever this file asked for
// (platform 0.4.0). Nothing here reads it. A published host's jx.config.js never has one.
// Quick join is the default door on purpose: the engine budgets how many NAMED rooms a game may create by joining
// them, so "make up a room name per visit" would run out; a quick join cannot go stale either.

/** A room id as the platform accepts it in a link (the same shape jx-sdk-react checks before it forwards one). */
export const ROOM_ID_RE = /^[A-Za-z0-9_.:-]{1,96}$/;
/** The pages whose Play the player already pressed ('@jazaix/jx-sdk-react/game-home' JX_NAME_PAGES: the two lists must stay equal). */
export const PLAY_ORIGINS: readonly string[] = Object.freeze(['home', 'lobby', 'portal']);

export interface JoinArgs { name: string; roomId?: string; seat?: string; quickJoin?: boolean }

function qs(search: string | null | undefined): URLSearchParams {
  try { return new URLSearchParams(search || ''); } catch { return new URLSearchParams(); }
}

/** The room a link names, or null (no room, or not a room id: the visit quick-joins). */
export function roomFromSearch(search: string): string | null {
  const room = (qs(search).get('room') || '').trim();
  return ROOM_ID_RE.test(room) ? room : null;
}

/**
 * What to pass to `client.connect`. `seatFor(roomId)` is the seat this tab holds for that room (jx-sdk
 * getJxLaunchSeat: a portal launch or HOME's own hold, kept in session storage, never in the URL).
 */
export function joinArgs(search: string, name: string, seatFor: (roomId: string) => string | null | undefined = () => ''): JoinArgs {
  const roomId = roomFromSearch(search);
  if (!roomId) return { name, quickJoin: true };
  return { name, roomId, seat: seatFor(roomId) || '' };
}

/**
 * The game page's URL once it is in a room: `/game?room=<id>`, so the address bar is the link to share and a reload
 * comes back to the same room. A game URL carries the room id and nothing else: token, seat, name, launch and any
 * tag are gone.
 *
 * One thing waits for Play: `from`, when it names a platform page. The loading screen reads it live, up to the press
 * of Play, to know the name was already offered there; dropping it under the screen would send a guest back to HOME.
 * After Play (`played`) it goes too. Left in, the link a player copies would tell a friend's browser "the name was
 * already asked", and a guest with no name would walk in under the platform's guest name without ever being asked.
 */
export function roomUrl(roomId: string, search = '', pathname = '/game', played = false): string {
  const q = new URLSearchParams();
  q.set('room', roomId);
  const from = played ? '' : (qs(search).get('from') || '').trim().toLowerCase();
  if (PLAY_ORIGINS.includes(from)) q.set('from', from);
  return `${pathname}?${q.toString()}`;
}
