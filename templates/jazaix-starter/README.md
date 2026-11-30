# Jazaix Starter

The game every Jazaix game starts from. A big floor, a sky and a spawn pad. You walk around, see everyone else in the
room and chat. A small room script keeps the room and its board. It is also published on the playground, unlisted:
play it by its link, then fork it.

It shows every canonical pattern of the platform in one small game. Change what you like. Keep the patterns.

## Make a game from it

```bash
jx create mygame --from starter     # a new folder, installed, ready to run
cd mygame
jx dev                              # runs it on this computer and opens your browser
```

`jx create` copies this folder and writes your game's name in. Forking it on GitHub works too: copy
`templates/jazaix-starter` from the public templates repository, rename it, set the slug (below), then `jx install`.

## The flow

1. **Make it.** `jx create mygame --from starter`.
2. **Run it.** `jx dev`. The page and the room script both run on this computer. `npm test` runs the game's own
   tests, and `jx check` runs the platform's checks.
3. **Show it.** `jx publish preview` builds the game and uploads it. You get a link anyone can open. Everyone who
   opens it shares one preview room. To preview a branch, run `jx publish preview --branch <name>`.
4. **Merge.** Merge your branch into `main`.
5. **Go live.** `jx publish live` publishes `main` (the branch in `settings.liveBranch`). The game's own address
   serves it.

## Where each setting lives

`jx.json` is the game's one settings file. Every tool reads it: `jx dev`, the build, `jx check`, `jx publish`.

| Key | What it is |
|---|---|
| `$schema` | The schema of this file, for completion in your editor. `jx settings pull` writes it for the platform you use (a template names no address) |
| `slug` | The game's permanent id: its address on the platform. Never change it after the first publish |
| `settings.name`, `tagline`, `description`, `emoji` | What players read. The build puts the name in the page title and the tagline in its description |
| `settings.visibility` | `public` (listed on the playground) or `unlisted` (playable by link only) |
| `settings.roomSize`, `watchers` | Players per room, and watchers per room |
| `settings.keepPlaying`, `crewRoomAt` | Keep a room playing with crew (off here), and the humans per room before a new crew room opens |
| `settings.leaderboard` | The board's columns on the game's page, and the column it ranks by |
| `settings.liveBranch` | The branch `jx publish live` publishes from: `main` |
| `files.page` | The game's first page: `index.html` |
| `files.roomScript` | The room script: `src/room-script/main.ts` |
| `files.icon` | The icon: `src/shared/icon.svg` |
| `files.dist` | The built folder `jx publish` uploads: `dist` |

`src/shared/game.ts` holds only what the code needs before `jx.json` is read: `GAME_SLUG` (the same slug) and the dev
port. The code reads the name and the tagline with `import { game } from 'virtual:jx-game'`.

Change a setting with `jx settings set <key> <value>`. It writes `jx.json`, and the next publish sends it. Studio can
change the same settings. `jx settings pull` writes Studio's values back into `jx.json` and shows the difference first.
`jx publish` checks the two before it builds and asks which one wins.

## Pictures

`jx pictures` shows what is set. Each picture is checked first and goes live at once.

```bash
jx pictures thumb card.png           # the card on the playground
jx pictures hero add hero.gif        # the home page's hero: pictures, a GIF or a video
jx pictures mark mark.png            # the game's mark, kept with its transparency
jx pictures icon src/shared/icon.svg # the icon: browser tab, Studio, the playground's cards
```

The icon is also a file of the game (`files.icon`). Keep it square and simple enough to read at 16 px: a few plain
shapes, no text. The build inlines it into both pages, so the browser never fetches it after Play. Never write an icon
link in the HTML by hand.

## Keep it up to date

`jx upgrade` moves the game to the platform's newest version. It shows what changes first. The platform packages are
pinned by plain version in `package.json`: `@jazaix/jx-sdk`, `@jazaix/jx-sdk-react`, and the jx command itself as
`jazaix` (`npm:@jazaix/jazaix@<version>`). `.npmrc` says `omit-lockfile-registry-resolved=true`, so the lockfile names
no address. `jx login` tells npm where the platform is.

## The tree

```
jx.json                     The game's settings and key files.                      <- name it first
index.html                  HOME at /: the platform's landing page (PLAY, rooms, board). Forwards room links to /game.
game.html                   THE GAME at /game.
src/shared/game.ts          GAME_SLUG and the dev port.
src/shared/icon.svg         The icon (files.icon).
src/world/world.ts          The world as data: floor size, spawn pad, play area.    <- make it yours
src/world/parts.ts          The objects placed in the world, one line each.         <- make it yours
src/room-script/main.ts     The room script: one class, runs once per room.         <- your game's rules
src/shared/room-events.ts   What the page and the room script say to each other.
src/net/room-script.ts      The page's side of the room script.
src/home/main.tsx           HOME: <JxGameHome> with the platform's values.  fork.tsx: the Fork block.
src/App.tsx                 The game page: provider, loading gate, canvas.
test/                       The game's own tests (npm test).
```

## The room script

`src/room-script/main.ts` is one class that extends `JxRoomScript` (`@jazaix/jx-sdk/room-script`). The platform runs
it once per room, beside the engine. It is the one place for what every player must agree on: a clock, rounds,
scores. This one answers the page's ask (so the loading gate knows it is there) and keeps a board: the time each
signed-in player spends in the room, posted every ten minutes of room time.

- `export const BOARD = defineJxBoard({...})` declares the board. `jx publish` sends it, so Studio shows the board
  before any round is played. `settings.leaderboard` in `jx.json` names the same column.
- `this.keepPlaying()` says whether the platform keeps this room playing with crew (`settings.keepPlaying`). The crew
  example in `onStart` is commented out.
- No Node API, no `Date.now()` (use `this.room.now()`), no `Math.random()`, no timers. `jx check` names a missing or
  misspelled method.

## Tests

```bash
npm test             # the game's own tests: pages, routes, jx.json, the room script, the world
npm run typecheck
jx check             # the platform's checks, and the room script's bundle check
```

Each test is bounded and memory-capped (`node --max-old-space-size=2048 --test --test-concurrency=2`).

## For this repository

This folder is the room-script choice of `jx create` (`--from starter`, `--room-script`, or yes to its question). It
is the Baseplate (`../baseplate`) plus its own room script, its `src/App.tsx`, its home's Fork block and its name. The
CLI's kit check keeps every other file byte for byte the same as the Baseplate's. A fix goes into all three templates.

To publish the starter itself, run `jx publish preview` (then `live`) from this folder after `jx install`.
