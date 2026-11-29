// THE GAME'S URLS (the platform page layout: / is HOME, /game is the game; no .html in any link).
//
//   /        index.html   HOME: the platform's 2D landing page (JxGameHome). No WebGL, no engine connection.
//   /game    game.html    THE GAME. With ?room=<id> it joins that room; with no room the engine picks one (quick join).
//
// There is no lobby page. Nothing personal ever rides in a URL: no seat, no token, no name. A portal Play arrives as
// ?room=<id>&launch=<one-time code>; the SDK redeems the code and rewrites the URL to the room alone.
//
// The host's side of this (/game answers with game.html, the .html names 301 to the clean paths) is the platform's:
// jxHostRoute in '@jazaix/jx-sdk-react/vite', applied by the dev server, the preview server and every host that serves a built game.
//
// Pure functions (no DOM at import), so a unit test can read them. index.html inlines the forward rule, because it
// must run before any script loads: that inlined copy and homeForward are one rule, so change one, change the other.

export const HOME_PATH = '/';
export const GAME_PATH = '/game';
/** Query keys that mean "this visit is for the game, not HOME": a room link, a portal launch code. */
export const GAME_QUERY_KEYS: readonly string[] = Object.freeze(['room', 'launch']);
/** Query keys that must never ride along: dropped from every forward and from HOME's own URL. */
export const SECRET_QUERY_KEYS: readonly string[] = Object.freeze(['token', 'seat', 'name']);

function qs(search: string | null | undefined): URLSearchParams {
  try { return new URLSearchParams(search || ''); } catch { return new URLSearchParams(); }
}

/** The query without the secret keys ('' or '?...'). The same string back when there is nothing to drop. */
export function cleanSearch(search: string): string {
  const q = qs(search);
  if (!SECRET_QUERY_KEYS.some((k) => q.has(k))) return search || '';
  SECRET_QUERY_KEYS.forEach((k) => q.delete(k));
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** `/game[?room=<id>][&from=<page>]`: where HOME's PLAY and a room row's Join go. Never a seat, a token or a name. */
export function gameHref({ roomId = null, from = null }: { roomId?: string | null; from?: string | null } = {}): string {
  const q = new URLSearchParams();
  if (roomId) q.set('room', String(roomId));
  if (from) q.set('from', String(from));
  const s = q.toString();
  return s ? `${GAME_PATH}?${s}` : GAME_PATH;
}

/**
 * index.html's forwarding rule, run before HOME renders anything. null = stay on HOME.
 * - A game link (a room, a launch code) goes to /game with the same query and hash, the secret keys dropped.
 * - HOME served AT /game (a host whose game.html is missing falls back to index.html) never forwards: it would loop.
 */
export function homeForward(search: string, hash = '', pathname = '/'): string | null {
  if (/^\/game\/*$/.test(pathname || '/')) return null;
  const q = qs(search);
  if (!GAME_QUERY_KEYS.some((k) => q.has(k))) return null;
  return `${GAME_PATH}${cleanSearch(search)}${hash || ''}`;
}

/** The URL HOME rewrites itself to when it stays but a secret key was in the query; null = nothing to rewrite. */
export function homeCleanUrl(search: string, hash = '', pathname = '/'): string | null {
  const clean = cleanSearch(search);
  return clean === (search || '') ? null : `${pathname || '/'}${clean}${hash || ''}`;
}
