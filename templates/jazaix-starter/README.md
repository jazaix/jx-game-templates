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

The game's repo owns all of the game's content: its settings, its pictures and its levels. `jx.json` holds the
settings and names the files, and the files are in the repo too. Every tool reads it: `jx dev`, the build, `jx check`,
`jx publish`. A publish carries them, and `jx publish live` makes them the game's. Studio shows them read-only, each
row saying where it lives in the repo. The two exceptions are Studio's: the **Name** can be changed in Studio (live at
once, and written back into `settings.name` by the next `jx publish` or `jx settings pull`), and the **slug** is the
game's id there.

| Key | What it is |
|---|---|
| `$schema` | The schema of this file, for completion in your editor. `jx settings pull` writes it for the platform you use (a template names no address) |
| `slug` | The game's permanent id: its address on the platform. Never change it after the first publish |
| `settings.name`, `tagline`, `description`, `emoji` | What players read. The build puts the name in the page title and the tagline in its description |
| `settings.tags`, `maturity` | Short words the playground finds the game by, and who it is for (`everyone`, `9+`, `13+`) |
| `settings.visibility` | `public` (listed on the playground) or `unlisted` (playable by link only) |
| `settings.whoCanPlay` | `everyone`, or `friends` |
| `settings.roomSize`, `watchers` | Players per room, and watchers per room |
| `settings.keepPlaying`, `crewRoomAt` | Keep a room playing with crew (off here), and the humans per room before a new crew room opens |
| `settings.leaderboard` | The board's columns on the game's page, and the column it ranks by |
| `settings.howToPlay` | The home's HOW TO PLAY: up to 6 short lines |
| `settings.liveBranch` | The branch `jx publish live` publishes from: `main` |
| `files.page` | The game's first page: `index.html` |
| `files.roomScript` | The room script: `src/room-script/main.ts` |
| `files.icon` | The icon: `jx/pictures/icon.svg` |
| `files.thumbnail`, `mark` | The playground's card (1280 x 720) and the game's mark (512 x 512, transparent): `jx/pictures/` |
| `files.hero` | The home's hero: a list of pictures (at most 16, GIFs too): `jx/pictures/hero-1.png`, `hero-2.png` |
| `files.levels` | The levels file: `jx/levels.json` (below) |
| `files.picturesDir` | Where `jx pictures` puts a picture: `jx/pictures` |
| `files.dist` | The built folder `jx publish` uploads: `dist` |

`src/shared/game.ts` holds only what the code needs before `jx.json` is read: `GAME_SLUG` (the same slug) and the dev
port. The code reads the name and the tagline with `import { game } from 'virtual:jx-game'`.

Change a setting by editing `jx.json`, or with `jx settings set <key> <value>`, which writes it. The next publish
sends it. A game made before this rule may still have values set in Studio: `jx settings pull` writes them into
`jx.json` (and the pictures and levels into the repo), showing the difference first. Commit the result.

## Pictures

The pictures are files of the repo, in `jx/pictures/` (`files.picturesDir`), named in `jx.json`. `jx.json` stays at the
root; every other file of jx's is in `jx/` (the pictures, the level plan, and `jx/tasks.json`, the checklist `jx init`
writes). `jx pictures` shows what is set. `jx pictures <kind> <file>` checks a picture, copies it into `jx/pictures/`
and names it in `jx.json`; the next publish sends it.

```bash
jx pictures thumbnail card.png       # the card on the playground (1280 x 720)
jx pictures thumbnail-light card.png # the card on a light page (optional)
jx pictures mark mark.png            # the game's mark, kept with its transparency
jx pictures hero add hero.gif        # one more picture for the home's hero (a list, GIFs too)
jx pictures share-card card.png      # the link card (1200 x 630, optional: the platform draws one)
jx pictures icon jx/pictures/icon.svg # the icon: tab, Studio, the playground's cards
```

A picture is a PNG, JPEG, WebP or GIF inside the game's folder. The build checks each one `jx.json` names and fails
with one sentence when one is missing or is the wrong kind of file. Nothing serves them from `public/`: the platform
gets them at publish. A page that shows one reads its address from `game.pictures` in `virtual:jx-game`
(`/jx/pictures/mark.png`), and the build then puts that file into its output.

The icon is also a file of the game (`files.icon`). Keep it square and simple enough to read at 16 px: a few plain
shapes, no text. The build inlines it into both pages, so the browser never fetches it after Play. Never write an icon
link in the HTML by hand.

## Levels

`jx/levels.json` (`files.levels`) is the game's levels file: every game has one, even with one level. Each level
has its own title, description and card (a 16:9 picture); Studio's Levels page and the lobby show them.

```json
{ "order": "in-order", "first": "main",
  "levels": [{ "id": "main", "title": "Jazaix Starter", "description": "A floor, a sky and a spawn pad...",
               "card": "jx/pictures/levels/main.png" }] }
```

`order` is `in-order` or `random`, `first` is a level id or `random`, a description is at most 200 characters, and the
card is a PNG, JPEG or WebP at 16:9 (`jx pictures level main <file>` puts one there). A level may also say `values`
(its own game-loop values, whole numbers like `"roundMs": 90000`), `off: true`, and keys of the game's own. Add a
level with `jx levels add`. The game reads them with `import { levels } from 'virtual:jx-game'` (each card at its
address in the page). With a levels file, `settings.gameLoop` keeps only `values`.

## Keys and the tutorial

`jx/controls.json` is the game's keys. The platform has its own (move W A S D, jump Space, chat T, the shortcuts card
Shift + ?, ...); the file adds the game's actions and changes any platform key:

```json
{ "game": [{ "action": "kick", "keys": ["KeyF"], "label": "Kick", "group": "Ball", "mode": "tap" }],
  "overrides": { "jump": null },
  "hint": { "corner": "bottom-left" } }
```

Keys are `KeyboardEvent.code` names (`KeyF`, `Digit1`, `Space`, `ShiftLeft`, `Mouse0`); `null` turns a platform key
off; two actions on one key stop the build. The game listens through the same map (`useJxAction('kick', () => ...)`
from `@jazaix/jx-sdk-react`), so the shortcuts card (GAME and PLATFORM tabs) always shows the keys that work.
`jx controls` lists the merged map.

`jx/tutorial.json` is the tutorial: the pages a player reads before joining, in the middle of the screen over the
game's own world, which is dimmed and slowly circling behind them. **One big picture per page, the keys beside it**:
the picture on the left, and on the right the title in big type, a short body and the page's keys as large caps.
Any number of pages:

```json
{ "show": "first-visit", "essentials": "end",
  "view": { "center": [0, 0, 0], "radius": 16, "height": 7, "speed": 6 },
  "pages": [{ "title": "Kick", "body": "Run at the ball and kick it.", "keys": ["kick", "sprint"],
              "media": "jx/pictures/tutorial/kick.webp" }] }
```

`media` is the page's picture: a PNG, JPEG or WebP under `jx/pictures/tutorial/`, 16:9 (1280 x 720 or 1920 x 1080;
another shape is fitted whole, never cropped). **Make the pictures with screenshots of your game.** The three that
come with this starter (`welcome.webp`, `jump.webp`, `chat.webp`) are placeholder pictures of the platform's player: play the game, take a
screenshot of the moment each page is about, and put it in their place. A page with no `media` leaves the picture's
place clear, and the game's world shows there. A page's `keys` name control actions (a rebind in `jx/controls.json`
moves the caps) or keys; keep the body to a sentence or two. `view` is the circle the camera rides (leave it out and
it circles the spawn). The last page's button is Play. It shows once per browser (`show`), the shortcuts card opens
it again in the game (How to play), and the platform's own keys page comes last (`essentials`). The pages wear the
platform's look, and the game's theme (`defineJxGuiTheme`) re-themes them with the rest of the platform UI.
`jx tutorial` lists the pages, `jx tutorial add "Title" "Body" --keys kick --media shot.png` adds one, `jx help
tutorial` has every key.

## Keep it up to date

`jx upgrade` moves the game to the platform's newest version. It shows what changes first. The platform packages are
pinned by plain version in `package.json`: `@jazaix/jx-sdk`, `@jazaix/jx-sdk-react`, and the jx command itself as
`jazaix` (`npm:@jazaix/jazaix@<version>`). `.npmrc` says `omit-lockfile-registry-resolved=true`, so the lockfile names
no address. `jx login` tells npm where the platform is.

## The tree

```
jx.json                     The game's settings and key files.                      <- name it first
jx/pictures/                The pictures: icon, thumbnail, mark, hero (files.picturesDir).
jx/levels.json              The levels: title, description, card each (files.levels).
index.html                  HOME at /: the platform's landing page (PLAY, rooms, board). Forwards room links to /game.
game.html                   THE GAME at /game.
src/shared/game.ts          GAME_SLUG and the dev port.
jx/pictures/icon.svg        The icon (files.icon).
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
npm test             # the game's own tests: pages, routes, jx.json, its pictures and levels, the room script, the world
npm run typecheck
jx check             # the platform's checks, and the room script's bundle check
```

Each test is bounded and memory-capped (`node --max-old-space-size=2048 --test --test-concurrency=2`).

## For this repository

This folder is the room-script choice of `jx create` (`--from starter`, `--room-script`, or yes to its question). It
is the Baseplate (`../baseplate`) plus its own room script, its `src/App.tsx`, its home's Fork block, its name, its
pictures (`jx/pictures/`), its levels file and level card (`jx/levels.json`, `jx/pictures/levels/`) and their test
(`test/content.test.mjs`). The
CLI's kit check keeps every other file byte for byte the same as the Baseplate's. A fix goes into all three templates.

To publish the starter itself, run `jx publish preview` (then `live`) from this folder after `jx install`.
