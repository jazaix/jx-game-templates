// THIS GAME'S IDENTITY, in one place. A game made from this starter changes this file first. The slug is also the
// name in package.json and, once the game has a name on the platform, the slug in jx.json: keep them equal.
//
// Pure data, no imports: vite.config.ts, the pages (through the title placeholder), the home page, the session report
// and the scripts all read it from here.

/** The slug: the folder name, the portal's game id and the key's game. */
export const GAME_SLUG = 'baseplate-script';
/** The name players read: the page title, the home page, the loading screen. */
export const GAME_TITLE = 'Baseplate Script';
/** One short line for the home page and the page description. */
export const GAME_TAGLINE = 'The starter with a room script: a big floor, a sky, a spawn pad, and a script that keeps the room.';
/** The local dev server's port. Signing in from the page works only on an address the portal accepts. */
export const GAME_DEV_PORT = 5262;
