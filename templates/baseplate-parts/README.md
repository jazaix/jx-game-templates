# Baseplate Parts

The Jazaix starter game with a few parts on it: two boxes, a wall, and a ramp up to a platform. It is the second
bootstrap game: the one that shows how objects go into a world, and the one made to be published with `jx push`.

It is the starter (`../baseplate`) plus one filled-in file, `src/world/parts.ts`. Everything else is the starter's
code, byte for byte, and a test keeps it that way.

`src/world/parts.ts` here is also what `jx create` writes when the one question ("a few parts placed in the world?")
is answered yes: the CLI packs this file beside the starter.

## What it is, and what it is not

| It has | It does not have |
|---|---|
| Everything the starter has: a 200 m floor, a daylight sky, one spawn pad, your saved avatar, a look-around camera with zoom, everyone else in the room with nameplates and chat bubbles, the platform HUD (minimap and the big map on M included), the platform's chime when someone joins, a home page with PLAY | Weapons or tools |
| Five parts you can walk around, bump into and walk up | A lobby page |
| One collider per part, built from the same line of data as its picture | A room script: nothing runs on a server for this game |
| A publish file (`jx.json`) for `jx push` | Health, scores, rounds, or any game code in the engine |

Like the starter it is multiplayer with **no server-side code of its own**: the engine's built-in room seats the
players, places each one on the spawn pad, relays positions and carries the chat. The whole game is static files.

## The parts

`src/world/parts.ts` is the level, one line per part:

```ts
{ id: 'box-a',    kind: 'block', position: [-8, 0, -10],  size: [2, 2, 2],    colour: '#3b82f6' },
{ id: 'box-b',    kind: 'block', position: [-12, 0, -7],  size: [3, 1, 3],    rotationY: 0.5, colour: '#f59e0b' },
{ id: 'platform', kind: 'block', position: [10, 0, -14],  size: [8, 2, 8],    colour: '#94a3b8' },
{ id: 'ramp',     kind: 'ramp',  position: [10, 0, -7],   size: [4, 2, 6],    rotationY: Math.PI, colour: '#22c55e' },
{ id: 'wall',     kind: 'block', position: [0, 0, 12],    size: [12, 3, 0.5], colour: '#e2e8f0' },
```

| Field | Meaning |
|---|---|
| `id` | Unique and stable. It names the part in tools and tests |
| `kind` | `block` or `ramp`. A wall is a thin, tall block, so there are two kinds only |
| `position` | The centre of the part's **base**, in metres. `y = 0` stands it on the floor. The spawn pad is at the origin |
| `size` | Width (x), height (y), depth (z), in metres |
| `rotationY` | Optional turn about the vertical axis, in radians, about the centre of the base |
| `colour` | `#rrggbb` |

A ramp climbs along its depth, towards +z: its low edge is at -z and its high edge, the full height, at +z. Half a
turn (`Math.PI`) makes it climb towards -z, which is how the ramp above leads up onto the platform behind it.

How a line becomes something in the world. All of it is the platform's (jx-sdk-react, `docs/parts.md`); the game
only holds the list:

1. `<JxParts parts={PARTS} />` in `src/world/World.tsx` draws each part with the platform's box or ramp (the platform's
   `jx-block`, `jx-ramp`), as static scenery, and registers it with the scene.
2. `jxPartColliders(PARTS)` in `src/player/Players.tsx` gives the player one collider per part (a box, or the ramp's
   own six corners as a hull).

The picture and the collider are built from the same scene instance, so what you see is what you bump into. The
platform's own tests prove it against the real assets: every corner that is drawn is a collider corner, and back.

The rules a list must keep are the platform's `jxPartsProblems` (`npm test` reports each one by part id): unique ids,
a known kind, positive sizes, a `#rrggbb` colour, on or above the floor, wholly inside the play area, clear of the
spawn pad, at most 64 parts.

The floor is the same story: `<JxBaseplate size={FLOOR_SIZE} />` draws it and hands its size to the player, so the
ground you walk on is exactly the floor you see.

## The tree

```
src/world/parts.ts      THE PARTS, one line each.                                     <- the level
src/world/World.tsx     Sky, floor, spawn pad, parts: platform components only.
src/world/world.ts      The floor size, the spawn pad, the play area.
src/shared/game.ts      The game's identity: slug, title, tagline, dev port.
src/player/Players.tsx  You and everyone else.
src/net/                The platform client, which room to join, the room link in the address bar.
src/audio/              The platform sounds this game registers.
src/App.tsx             The shell: provider, loading gate, canvas.
index.html, game.html   HOME at / and THE GAME at /game.
vite.config.ts          The platform's Vite plugin with this game's identity. Nothing else.
test/                   The game's own unit tests; level is this game's own. The platform's checks run with `jx check`.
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
   jx game create baseplate-parts --name "Baseplate Parts" --port 5261
   jx games use baseplate-parts
   jx game keys write                        # writes jx.config.js: the dev key and the local stack's addresses
   ```
   `--port` is the game's dev port (`GAME_DEV_PORT` in `src/shared/game.ts`), stored as `http://localhost:5261`.
   `keys write` writes the key with the engine, portal and lobby addresses of the game's dev session (the same source
   `jx dev` uses). With no `jx.config.js` the page still loads, and the console says what to run. In dev the portal
   accepts sign-in from any loopback port.
3. **Run.**
   ```bash
   npm run dev                                # http://localhost:5261
   ```
4. **Play.** Open `http://localhost:5261/` and press PLAY. The boxes are ahead and to the left, the ramp and the
   platform ahead and to the right, the wall behind you. To see another player, open the same address in a second
   browser profile or a private window and press PLAY there too.

The starter runs on port 5260, so both games can run side by side.

**The room holds the parts and nothing else.** The engine can spawn pickups of its own (ammo boxes, health packs),
and whether it does is a switch on the game's key. A new game's key is created with it off, so nothing this game does
not draw exists in its rooms. `jx game keys pickups` shows the switch and `jx game keys pickups on` or `off` sets it;
a new room picks the change up.

## Publish it

`jx push` publishes the static build. Nothing else exists to publish: there is no room script.

```bash
free -g                  # at least 16 GB available before a build, one build at a time
jx push --dry-run        # builds, then lists and checks the files; sends nothing
jx dev                   # publish local: runs it here, opens your browser (jx publish local)
jx publish preview       # publish preview: builds, uploads dist/, prints its own link to check (jx push)
jx publish live          # publish live: the same, and the game's main address serves it (asks once)
jx promote <id>          # push to live: that preview becomes what the main address serves
jx promote --rollback    # put the previous live build back
```

- `jx.json` says what is published: the `dist` folder, built by `npm run build`, entry `index.html`, no per-game
  flags (`serverHosted` is a prop in code, never a jx.json field).
- `npm run build` typechecks and builds. The build is the platform's Vite plugin (`@jazaix/jx-sdk-react/vite`), which
  writes the decoder, the manifests and the build stamp, then checks the folder (both pages, `version.json`, the two
  manifests, `draco/`, no source maps) and fails the build when it is not publishable.
- An open tab moves to a newer build: the platform compares the stamp with the live build when the page loads and
  each time the tab comes back into view, and reloads at a moment the game calls safe. With no rounds, this game calls
  every moment safe (`jxFreshBuild.setSafe(true)` in `src/App.tsx`); the reload walks back into the same room.
- `jx.config.js` is never published and never in `dist`. The platform answers `/jx.config.js` for each host with that
  host's key and addresses, which is why both pages load it as a plain script before their bundle.
- The SDK is bundled with the game, so no `jx-sdk.js` is shipped either.
- A preview runs on the game's dev key and the live build on its live key. Push to a preview first (see P9 below
  before promoting for real players).

## Make it yours

1. Copy this folder, rename it to your slug, and change `src/shared/game.ts`, `jx.json` and `package.json` to match.
   `jx check` tells you what you missed. The game manifest and the web-app manifest are written from `game.ts` at
   build time.
2. Rewrite `test/level.test.mjs` for your level. (That this folder is the starter plus its parts is held by the CLI's
   kit check, `jx-cli scripts/build-kit.mjs`, not by a file here.)
3. Edit `src/world/parts.ts`. Add, move, resize, recolour; `npm test` checks the list.
4. `src/world/world.ts` for the floor, the spawn pad and the play area; `src/home/home.css` for the home page.

Where tools, a room script, a lobby, health or another camera go is in the starter's README, under "Seams". The
seams are the same files here.

## Tests

```bash
npm test                 # the game's own unit tests (node --test, memory-capped)
jx check                 # the platform's checks and the publish check
npm run typecheck
```

| Test (`npm test`) | What it holds |
|---|---|
| `parts` | This game's list keeps the platform's parts rules, inside this world's play area and off its spawn pad |
| `level` | This level: two boxes, a wall, a ramp and a platform; the ramp's high edge is the platform's top edge; the ramp is a gentle walk; no part stands inside another; everything is near the pad |
| `routes`, `join` | The forward rule, what is never in a link, quick join versus a room link, the room link before and after Play |
| `audio` | The platform cues this game registers; that the platform still defines each one, with a file behind it (skipped where the platform package is linked as source) |
| `world` | The pad inside the play area, the play area inside the floor, the world frozen |

The platform's checks (`jx check`, from `@jazaix/jx-sdk-react/checks`) hold the rest, as for the starter (its README,
"Tests").

The room check (the CLI's `scripts/room-check/check-room.mjs`, on `npx vite build --mode e2e`) is the starter's, unchanged: two players and a late
joiner in a fresh hidden `test-` room with no worker, chat both ways, 0 requests and 0 shader programs after Play.
Here the parts are in the scene while it runs, so "0 shader programs after Play" covers their materials too.

## Performance defaults

The platform's performance defaults are all on, as in the starter. The parts add to them, they do not turn one off:
each part is static scenery (`jxStatic`), drawn with a plain platform material that needs no download, and mounted
behind the loading cover so its shader is compiled before Play. Five parts are five draws. A level with many blocks
should draw them merged (the platform's `mountJxBlockBatch`); that belongs inside the platform's `JxParts`, not in a game.

## Status: what is proven, and the platform gaps

Proven here: the unit tests and source pins pass and the game typechecks against the platform. That the real
platform meshes land on the colliders corner for corner is proven in jx-sdk-react (`src/parts/part.test.ts`).

**Standalone, 2026-11-24:** the starter (`../baseplate`), copied to a folder with nothing beside it, installs from
the two kit tarballs and public npm, type-checks and builds; this game is the same files plus its parts. **No browser
has run a build made from the installed packages yet.**

**Measured 2026-11-24, before the move to installed packages** (not run again since): the room check passes 16 of 16 on a local engine, with software
drawing: two guests join a room that has no room script, see each other, walk, chat both ways, a late joiner is sent
the chat history, and after Play there are 0 requests and 0 shader programs linked. Not measured yet: the look and the
frame rate on a real GPU, the engine's r17 session report at 1x and 4x CPU, and a join from a published address.

| # | Gap | Effect here | Canonical fix |
|---|---|---|---|
| P6 | With no room script, spawn pads are what the clients declare; the engine holds the parts the clients register (class `JxPart`) but does not collide with them | One frozen constant, identical on every client. A player's height on the ramp and the platform is the client's own physics, relayed as it is | Pads (and later parts) from a static scene manifest in the push |
