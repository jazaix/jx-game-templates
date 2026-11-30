import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { jazaix } from '@jazaix/jx-sdk-react/vite';
import { GAME_DEV_PORT } from './src/shared/game.ts';

// THE GAME'S BUILD is the platform's plugin. It reads jx.json, the game's one settings file (the slug, the settings,
// files.icon), and takes only the dev port from here. The name and tagline fill the page title and description,
// files.icon is inlined into both pages, and `virtual:jx-game` gives the code the same values; a setting the platform
// would refuse stops the build (a warning in dev). It also makes the two pages (HOME at /, the game at /game), one
// copy of three / react / rapier, the draco decoder, /jx-game.json and /manifest.webmanifest, /jx.config.js in dev
// and preview (never in a build), the build stamp, no source maps, loopback only, and `--mode e2e` (a check build)
// into dist-e2e. Nothing here names a folder outside this one: the platform comes from the installed packages.
export default defineConfig({
  plugins: [jazaix({ devPort: GAME_DEV_PORT }), react()],
});
