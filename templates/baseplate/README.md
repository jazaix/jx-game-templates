# Baseplate

The Jazaix starter game: the smallest real multiplayer game on the platform, and the one a new game starts from.

A big floor, a sky and one spawn pad. You arrive on the pad, walk around, see everyone else in the room and chat
with them. Other players arrive on the same pad.

## This folder is the template of `jx create`

`npm create jazaix@latest my-game` (which is `npx jazaix create my-game`) makes a new project from THIS folder. The
CLI copies it at pack time, as it is, with no edit on the way, and a test in the CLI fails when its packed copy
differs from what is here. So a change to a file below is a change to every new game.

| | |
|---|---|
| Copied as it is | the pages, `src/`, `test/` (the game's own unit tests), `vite.config.ts`, the tsconfig files, `.gitignore` |
| Copied, then the new game's name and package specs are written in | `package.json` (scripts `dev`, `build`, `typecheck`, `test`), `jx.json` (with `"starter": true`), `src/shared/game.ts` |
| Not copied | this README (a new game gets its own) |
| The parts question of `create` (`--parts`) | yes puts `../baseplate-parts/src/world/parts.ts` in place of `src/world/parts.ts` |
| The room-script question of `create` (`--room-script`, default no) | yes takes the room script from `../baseplate-script`: `src/remote-script/`, `src/shared/room-events.ts`, `src/net/room-script.ts`, its `src/App.tsx` and its test |

**This folder holds only the game's own code**, so the platform's files can be updated without touching it. The platform's rules, tooling and glue come from the packages and update with
them (`npm install --save-exact @jazaix/jx-sdk@latest @jazaix/jx-sdk-react@latest jazaix@latest`: the pins are exact,
so `npm update` does not move them): the platform checks (`@jazaix/jx-sdk-react/checks`, run by `jx check`), the boot error overlay
(`@jazaix/jx-sdk-react/boot-error-overlay-install`), the room check's records (`exposeJxForChecks`), the ambient types
(`@jazaix/jx-sdk-react/client` in `tsconfig.app.json`), the local room-script runner (`@jazaix/jx-sdk/room-script/local`,
run by `jx dev`), and the two-player room check (the CLI's own `scripts/room-check/`).

Keep it that way: nothing in the copied files may name a folder above this one, a machine, an address or a key. A new
project runs `npm run build`, `npm test` and `npm run typecheck` green on the first try: the CLI's pack check proves
it in a folder with nothing beside it.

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
The whole game is static files, which is exactly what `jx push` publishes.

Every piece on screen is a platform component (`@jazaix/jx-sdk` and `@jazaix/jx-sdk-react`, which carries the avatar,
the sky and the sounds). The game's own code is wiring and data.

## The tree

```
index.html              HOME at /: the platform's landing page (PLAY, rooms). Forwards room links to /game.
game.html               THE GAME at /game.
src/shared/game.ts      The game's identity: slug, title, tagline, dev port.          <- change first
src/world/world.ts      The world as data: floor size, spawn pad, play area.          <- make it yours
src/world/parts.ts      The objects placed in the world, one line each (empty).       <- make it yours
src/world/World.tsx     Sky, floor, spawn pad, parts: platform components only.
src/player/Players.tsx  You and everyone else.
src/net/client.ts       The platform client, from /jx.config.js.
src/net/join.ts         Which room to join, and the room link in the address bar (pure).
src/audio/              The platform sounds this game registers (cues.ts, pure) and their registration.
src/shared/routes.ts    The URLs: /, /game, what is never in a link (pure).
src/App.tsx             The shell: provider, loading gate, canvas.
src/main.tsx            The game page's entry.        src/home/main.tsx   HOME's entry.
vite.config.ts          The platform's Vite plugin with this game's identity. Nothing else.
test/                   The game's own unit tests (`npm test`). The platform's checks run with `jx check`.
jx.json                 What `jx push` publishes; "starter": true turns on the starter-only checks.
```

## Run it locally

The game is a standalone project: its only link to the platform is two installed packages, `@jazaix/jx-sdk` and
`@jazaix/jx-sdk-react`, at one version. Nothing in it names a folder outside this one. You need Node
`^22.18.0 || >=23.6.0` (`engines` in `package.json`: the tests import the game's TypeScript files as they are, which
older Nodes cannot do) and a Jazaix engine and portal to connect to (`jx dev` gives a game both).

1. **Install.** One heavy job at a time on a shared machine.
   ```bash
   npm install
   ```
   The two platform packages are pinned at one exact version; `npm install --save-exact @jazaix/jx-sdk@<version>
   @jazaix/jx-sdk-react@<version>` moves them together. `@types/react` and `csstype` in `devDependencies` are pinned
   to the versions the platform resolves (two versions are two unrelated types to TypeScript); `jx check` says which
   version to pin when they drift.
2. **Register the game and write its local config.** `jx.config.js` is git-ignored and never committed.
   ```bash
   jx login
   jx game create baseplate --name "Baseplate" --port 5260
   jx games use baseplate
   jx game keys write                        # writes jx.config.js: the dev key and the local stack's addresses
   ```
   `--port` is the game's dev port (`GAME_DEV_PORT` in `src/shared/game.ts`); the game's local address is stored as
   `http://localhost:5260`. `keys write` asks the portal for the game's dev session, the same source `jx dev` uses, and
   writes the key with the engine, portal and lobby addresses (without the portal's address the page makes no session
   report and has no portal to fall back to). With no `jx.config.js` the page still loads, and the console says what
   to run. In dev the portal accepts sign-in from any loopback port.
3. **Run.**
   ```bash
   npm run dev                                # http://localhost:5260
   ```
4. **Play.** Open `http://localhost:5260/` and press PLAY. To see another player, open the same address in a second
   browser profile or a private window (two tabs of one profile are the same guest) and press PLAY there too: both
   land in the same room. Or copy the first window's address: once you are in (after PLAY) it reads
   `/game?room=<id>` and nothing else, and that is the link to share.

**The room is an empty floor.** The engine can spawn pickups of its own (ammo boxes, health packs), and whether it
does is a switch on the game's key. A new game's key is created with it off, so nothing this game does not draw
exists in its rooms. `jx game keys pickups` shows the switch and `jx game keys pickups on` or `off` sets it; a new
room picks the change up.

## Make it yours

1. `src/shared/game.ts`: the slug, the title, the tagline, the dev port. Use the same slug in `jx.json` and
   `package.json`, and rename the folder to it. `jx check` tells you what you missed. The game manifest and the web-app
   manifest are written from this file at build time.
2. `src/world/world.ts`: the floor size, the spawn pad, how far inside the edge the invisible walls stand. The floor
   is the platform's baseplate, and the ground you walk on is as large as the floor that is drawn.
3. `src/world/parts.ts`: the objects in the world, one line each. A part is a `block` or a `ramp` (a wall is a thin,
   tall block) with a position (the centre of its base), a size (width, height, depth), an optional turn and a
   colour. The platform draws each part (`JxParts`) and makes it solid (`jxPartColliders`) from the same line, so
   what you see is what you bump into (jx-sdk-react `docs/parts.md`). `npm test` checks the list against the
   platform's rules (unique ids, sizes, inside the play area, clear of the spawn pad). The sibling game
   `baseplate-parts` is this starter with five parts filled in.
4. `src/home/home.css`: the home page's colours.

**A world above y = 0, or without the baseplate**, needs its own net: the platform's default ground is one 120 m slab
at y = 0, and nothing catches a body that falls past it unless the player has `bounds` with a `floorY` below your
lowest ground (`BOUNDS` in `src/world/world.ts`).

Keep the platform's pieces in place. The platform's checks (`jx check`, from `@jazaix/jx-sdk-react/checks`) pin them,
so removing one is a decision you make on purpose. Some checks hold what only the empty starter leaves out (no world
built in code with three.js, meshes or hand-mounted assets, no asset-layer import, no tools, no rounds) and the
starter's own world (the baseplate, the parts, the daylight sky). Nearly every real game outgrows them, so they are
starter-only and ONE switch turns them all off: set `"starter": false` in `jx.json` in the commit that adds the first
of those things, and pin what the game now has in a test of its own. The platform checks keep running.

## Publish it

`jx push` publishes the static build. This game has no room script; a game with one (`../baseplate-script`) publishes
it with the page.

```bash
jx dev                   # publish local: runs it here, opens your browser (jx publish local)
jx publish preview       # publish preview: runs `npm run build`, uploads dist/, prints its own link to check (jx push)
jx publish live          # publish live: the same, and the game's main address serves it (asks once)
jx promote <id>          # push to live: that preview becomes what the main address serves
```

- `jx.json` says what is published: the `dist` folder, built by `npm run build`.
- `npm run build` typechecks and builds. The build is the platform's Vite plugin (`@jazaix/jx-sdk-react/vite`): it
  writes both pages, the Draco decoder, `/jx-game.json`, `/manifest.webmanifest` and the build stamp, then checks the
  folder as a publish ships it (`jxDistProblems`) and fails the build when it is not publishable.
- **An open tab moves to a newer build.** The stamp is what the platform compares: it checks the live build when the
  page loads and each time the tab comes back into view, and reloads onto a newer one at a moment the game calls
  safe. This game has no rounds, so it calls every moment safe (`jxFreshBuild.setSafe(true)` in `src/App.tsx`), and
  the reload walks back into the same room.
- `jx.config.js` is never published. The platform answers `/jx.config.js` for each host with that host's key and
  addresses, which is why both pages load it as a plain script before their bundle.
- Run a build with at least 16 GB of memory free (`free -g`), one build at a time.

## Seams: where the next thing goes

| You want | Where |
|---|---|
| **Tools** (something in the hand) | `src/player/Players.tsx`: give `<JxPlayer>` a `loadout`, drop `civilian`, and turn the tool readout back on in `src/App.tsx` (`ammoHud`). Warm every effect the tool can play in `<JxReadyGpuWarm extras>`. |
| **A room script** (a clock, rounds, scores, pickups) | Start from it: `jx create my-game --room-script` takes `../baseplate-script` (a `src/remote-script/` module, `<JxRemoteScriptNet script serverHosted handshake>` and a `script:catchup` phase in `src/App.tsx`, `jx dev` runs it on this computer). By hand: the same files. A game with rounds also mounts `useJxRoundReset`, and tells `jxFreshBuild.setSafe` when a reload is safe (not during a round) instead of `true`. `jx push` publishes the room script with the page. |
| **Moving the player from game code** (a rope, a conveyor, a push) | The player's per-step velocity hook, `handle.setVelocityFilter`, is the supported way: it runs inside the player's own physics step, so the move is smooth and the ground check still holds. It is not released yet: until it is, a game cannot rely on it. |
| **A lobby** | A `lobby.html` page, or a second scene on the game page. Add it to `vite.config.ts` inputs and `src/shared/routes.ts`. |
| **Health** | `vitals` on `<JxProvider>` in `src/App.tsx`, and the platform's `kill` and `death-ring` cues in `src/audio/cues.ts`. |
| **A sound** | A platform cue: its name in `src/audio/cues.ts`. A registered sound is downloaded before Play, so list only what can be heard. |
| **No minimap** | `radar={false}` and `radarMap={false}` on `<JxProvider>`, together: the minimap is on unless a game turns it off. |
| **A different camera** | `VIEW` in `src/player/Players.tsx`. The platform's first and third person views are there too; keep the camera steady (it must not follow the walk bob). |
| **More spawn pads** | More `<JxPlayerSpawn>` in `src/world/World.tsx`, each with its own stable `id`, from constants in `world.ts`. Every client must declare exactly the same pads. |

## Tests

```bash
npm test                 # the game's own unit tests (node --test, memory-capped)
jx check                 # the platform's checks (they come with @jazaix/jx-sdk-react) and the publish check
npm run typecheck
```

| Test (`npm test`) | What it holds |
|---|---|
| `routes`, `join` | The forward rule (and the copy `index.html` inlines), what is never in a link, quick join versus a room link, the room link before and after Play |
| `audio` | The platform cues this game registers; that the platform still defines each one, with a file behind it (skipped where the platform package is linked as source) |
| `world` | The pad inside the play area, the play area inside the floor, the world frozen |
| `parts` | This game's list keeps the platform's parts rules, inside this world's play area and off its spawn pad |

The platform's checks (`jx check`; groups `platform`, `starter` while `"starter": true`, `room-script` when the game
has one) hold what used to be copied into every game as `test/canon`, `identity`, `build` and `sdk-storage-keys`: the
platform pieces every multiplayer game mounts, the identity, no committed key, standalone (pinned versions, no path
outside this folder), the type packages pinned to the platform's, `build` is the publish build, a built folder is
publishable, no SDK storage key, and no platform file in the game folder.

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
`dist-e2e`, a folder `jx push` never reads; the normal build contains none of the check's records.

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
