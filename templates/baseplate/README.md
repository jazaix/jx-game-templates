# Baseplate

The Jazaix starter game without a room script: the smallest real multiplayer game on the platform. A big floor, a sky
and one spawn pad. You arrive on the pad, walk around, see everyone else in the room and chat with them.

The full reference game, with a room script and a board, is the Jazaix Starter (`../jazaix-starter`). Its README
explains every setting.

## Make a game from it

```bash
jx create mygame --template baseplate
cd mygame
jx dev                   # runs it on this computer and opens your browser
```

## The flow

1. **Make it.** `jx create mygame`.
2. **Run it.** `jx dev`. `npm test` runs the game's own tests, and `jx check` runs the platform's checks.
3. **Show it.** `jx publish preview` builds and uploads the game and gives you a link. `jx publish preview --branch
   <name>` previews a branch.
4. **Merge.** Merge your branch into `main`.
5. **Go live.** `jx publish live` publishes `main` (`settings.liveBranch`).

Settings: `jx settings set <key> <value>` writes `jx.json`; `jx settings pull` brings Studio's values back into it.
Pictures: `jx pictures thumb|hero|mark|icon <file>` (a hero can be a GIF). Updates: `jx upgrade`.

## Where each setting lives

| Where | What |
|---|---|
| `jx.json` | THE settings file: `slug` (the permanent id), `settings` (name, tagline, description, emoji, room size, watchers, keepPlaying, crewRoomAt, liveBranch), `files` (page, icon, levels, dist) |
| `src/shared/game.ts` | `GAME_SLUG` (the same slug) and the dev port. Nothing players read |
| `jx/pictures/icon.svg` | The icon (`files.icon`): square, a few plain shapes, readable at 16 px. The build inlines it |
| `jx/levels.json` | The levels (`files.levels`): one level here, its title, description and 16:9 card (`jx/pictures/levels/main.png`). `jx levels add` adds one, `jx pictures level <id> <file>` sets a card |
| `jx/controls.json` | The keys: the game's own actions (`game`), changes to the platform's keys (`overrides`: a new key, or `null` to turn one off) and the shortcuts hint's corner. `jx controls` lists the merged map, `jx help controls` the format |
| `jx/tutorial.json` | The tutorial (`files.tutorial`): the pages a player reads before joining, over the world with the camera circling it. One big picture per page (`media`: a screenshot of your game, 16:9, in `jx/pictures/tutorial/`; the three here are placeholder pictures of the platform's player to replace) with its title, a short body and the keys it is about (control actions) beside it. `jx tutorial` lists them, `jx tutorial add` adds one, `jx help tutorial` the format |
| `src/world/` | The world as data, and the parts placed in it |
| `src/home/home.css` | The home page's colours |

The code reads the name and the tagline with `import { game } from 'virtual:jx-game'`. The build fills
`%GAME_TITLE%` and `%GAME_TAGLINE%` in the pages from `jx.json`.

## This folder is the template of `jx create`

`jx create` makes a new project from THIS folder. The CLI copies it at pack time, as it is, and a test in the CLI
fails when its packed copy differs from what is here. So a change to a file below is a change to every new game.

| | |
|---|---|
| Copied as it is | the pages, `src/`, `test/` (the game's own tests), `vite.config.ts`, the tsconfig files, `.gitignore`, `.npmrc` |
| Copied, then the new game's name and pins are written in | `package.json`, `jx.json` (the slug, the name, `"starter": true`), `src/shared/game.ts` |
| Not copied | this README (a new game gets its own) |
| `--parts` | puts `../baseplate-parts/src/world/parts.ts` in place of `src/world/parts.ts` |
| `--room-script` (or `--from starter`) | takes the room script, its `src/App.tsx`, the Fork block and its test from `../jazaix-starter` |

**This folder holds only the game's own code.** The platform's rules, tooling and glue come from the packages and
update with them (`jx upgrade`): the platform checks (`@jazaix/jx-sdk-react/checks`, run by `jx check`), the boot
error overlay, the ambient types (`@jazaix/jx-sdk-react/client`), the local room-script runner (run by `jx dev`).
Nothing in the copied files may name a folder above this one, a machine, an address or a key.

## What it is, and what it is not

| It has | It does not have |
|---|---|
| A 200 m floor, a daylight sky, one spawn pad | Weapons or tools |
| Your saved avatar, walking, a look-around camera with zoom | A lobby page |
| Everyone else in the room, with nameplates and chat bubbles | A room script: nothing runs on a server for this game |
| The platform HUD: top bar, chat, player list, join and leave feed, minimap, the big map on M, controls card, FPS meter, settings | Health, scores, rounds |
| The platform's chime when someone joins | Sounds of its own |
| A home page with PLAY and the live room list | Any game code in the engine |

It is multiplayer with **no server-side code of its own**. The engine's built-in room does the work: it seats the
players, places each one on the spawn pad, relays positions and carries the chat (with history for late joiners).
The whole game is static files, which is exactly what `jx publish` uploads.

Every piece on screen is a platform component (`@jazaix/jx-sdk` and `@jazaix/jx-sdk-react`, which carries the avatar,
the sky and the sounds). The game's own code is wiring and data.

## Make it yours

1. `jx.json` `settings`: the name, the tagline, the description, the emoji. A new slug goes in `jx.json`,
   `package.json` and `src/shared/game.ts`, and the folder takes the same name. `jx check` tells you what you missed.
2. `jx/pictures/icon.svg`: your icon.
3. `src/world/world.ts`: the floor size, the spawn pad, how far inside the edge the invisible walls stand.
4. `src/world/parts.ts`: the objects in the world, one line each (a `block` or a `ramp`, with a position, a size, an
   optional turn and a colour). The platform draws each part and makes it solid from the same line. `npm test` checks
   the list against the platform's rules.

Keep the platform's pieces in place: `jx check` pins them. Some checks hold what only the empty starter leaves out (no
world built in code, no tools, no rounds). They are starter-only: set `"starter": false` in `jx.json` in the commit
that adds the first of those things, and pin what the game now has in a test of its own.

## Seams: where the next thing goes

| You want | Where |
|---|---|
| **Tools** (something in the hand) | `src/player/Players.tsx`: give `<JxPlayer>` a `loadout`, drop `civilian`, and turn the tool readout back on in `src/App.tsx` (`ammoHud`). Warm every effect the tool can play in `<JxReadyGpuWarm extras>`. |
| **A room script** (a clock, rounds, scores, pickups) | Start from the Jazaix Starter: `jx create my-game --from starter` (`../jazaix-starter`: a `src/room-script/main.ts` class, its board, `<JxRemoteScriptNet script serverHosted handshake>` and a `script:catchup` phase in `src/App.tsx`; `jx dev` runs it on this computer). By hand: the same files, and `files.roomScript` in `jx.json`. A game with rounds also mounts `useJxRoundReset`, and tells `jxFreshBuild.setSafe` when a reload is safe (not during a round) instead of `true`. `jx publish` publishes the room script with the page. |
| **Moving the player from game code** (a rope, a conveyor, a push) | The player's per-step velocity hook, `handle.setVelocityFilter`, is the supported way: it runs inside the player's own physics step, so the move is smooth and the ground check still holds. It is not released yet: until it is, a game cannot rely on it. |
| **A lobby** | A `lobby.html` page, or a second scene on the game page. Add it to `vite.config.ts` inputs and `src/shared/routes.ts`. |
| **Health** | `vitals` on `<JxProvider>` in `src/App.tsx`, and the platform's `kill` and `death-ring` cues in `src/audio/cues.ts`. |
| **A sound** | A platform cue: its name in `src/audio/cues.ts`. A registered sound is downloaded before Play, so list only what can be heard. |
| **No minimap** | `radar={false}` and `radarMap={false}` on `<JxProvider>`, together: the minimap is on unless a game turns it off. |
| **A different camera** | `VIEW` in `src/player/Players.tsx`. The platform's first and third person views are there too; keep the camera steady (it must not follow the walk bob). |
| **More spawn pads** | More `<JxPlayerSpawn>` in `src/world/World.tsx`, each with its own stable `id`, from constants in `world.ts`. Every client must declare exactly the same pads. |

## Tests

```bash
npm test                 # the game's own tests (node --test, memory-capped, two at a time)
npm run typecheck
jx check                 # the platform's checks (they come with @jazaix/jx-sdk-react) and the publish check
```

| Test (`npm test`) | What it holds |
|---|---|
| `routes`, `join` | The forward rule (and the copy `index.html` inlines), what is never in a link, quick join versus a room link, the pages (no icon by hand, the title from `jx.json`) |
| `settings` | `jx.json`: the slug, the settings players read, the key files, the icon, no name kept in the code, the platform pins and `.npmrc` |
| `audio` | The platform cues this game registers |
| `world` | The pad inside the play area, the play area inside the floor, the world frozen |
| `parts` | This game's list keeps the platform's parts rules |

### The room check

The CLI's `scripts/room-check/check-room.mjs` is the end to end proof, and the platform's standing check that a room
needs no script: one browser, three isolated guests, a fresh hidden `test-` room, on a local production build.

```bash
npx vite build --mode e2e                                   # the game plus read-only check records, into dist-e2e
node <jx-cli>/scripts/room-check/check-room.mjs --game .    # needs the local engine and this game's key in jx.config.js
```

It asserts that the room has no worker (`has_worker: false`), that both players see each other and each one's walk
reaches the other's screen, that chat arrives both ways and a late joiner gets the history, and that after Play there
are 0 requests and 0 shader programs linked, through the arrivals, the walking and the chat. The check's build goes to
`dist-e2e`, a folder `jx publish` never reads; the normal build contains none of the check's records.

## Performance defaults

The platform's performance defaults are all on, none is turned off: `JxScene` (static scene root), `JxGraphicsQuality`
before the shader warm-up, remote players through `JxRemotePlayers` (distance LOD, shadow policy, the join queue),
everything loaded, decoded and compiled before Play (sounds included), and the client session report from the first release. The round-end
reset (`useJxRoundReset`) does not apply: this game has no rounds.

## Status: what is proven, and the platform gaps

Proven here: the unit tests and source pins pass, and the game typechecks against the platform.

**Standalone, 2026-11-24:** a copy of this folder with nothing beside it installs from the two kit tarballs and public
npm, type-checks and builds. Its `dist` is 13,392,898 bytes against 13,358,983 before (the same 89 binaries, 34 KB
more script). Its dev server answers the pages, `/game`, the manifests, the decoder and all 95 of the package's
binaries as files. **No browser has run that build or that dev server yet.**

**Measured 2026-11-24, before the move to installed packages** (not run again since): the room check passes 16 of 16 on a local engine, with software
drawing: two guests join a room that has no room script, see each other, walk, chat both ways, a late joiner is sent
the chat history, and after Play there are 0 requests and 0 shader programs linked. Not measured yet: the look and the
frame rate on a real GPU, the engine's r17 session report at 1x and 4x CPU, and a join from a published address.

| # | Gap | Effect here | Canonical fix |
|---|---|---|---|
| P6 | With no room script, spawn pads are what the clients declare | One frozen constant, identical on every client | Pads from a static scene manifest in the push |
