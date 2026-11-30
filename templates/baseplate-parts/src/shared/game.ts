// THIS GAME'S CODE IDENTITY: the two values the code needs before jx.json is read. Everything players read (the name,
// the tagline, the description, the emoji, the icon) is in jx.json "settings" and "files", and the code reads it with
// `import { game } from 'virtual:jx-game'` (the platform's Vite plugin builds that module from jx.json).
//
// Pure data, no imports: vite.config.ts and the game's code read it from here.

/** The slug: the game's permanent id, the folder name and the slug in jx.json. Keep the three equal. */
export const GAME_SLUG = 'baseplate-parts';
/** The local dev server's port. Signing in from the page works only on an address the portal accepts. */
export const GAME_DEV_PORT = 5261;
