import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { jazaix } from '@jazaix/jx-sdk-react/vite';
import { GAME_DEV_PORT, GAME_SLUG, GAME_TAGLINE, GAME_TITLE } from './src/shared/game.ts';

// THE GAME'S BUILD is the platform's plugin, given this game's identity (src/shared/game.ts). The plugin does the rest:
// the two pages (HOME at /, the game at /game), the page title, one copy of three / react / rapier, the draco decoder,
// /jx-game.json and /manifest.webmanifest, /jx.config.js in dev and preview (never in a build), the build stamp, no
// source maps, loopback only, and `--mode e2e` (a check build) into dist-e2e. Nothing here names a folder
// outside this one: the platform comes from the installed packages.
export default defineConfig({
  plugins: [jazaix({ slug: GAME_SLUG, title: GAME_TITLE, tagline: GAME_TAGLINE, devPort: GAME_DEV_PORT }), react()],
});
