# Jazaix game templates

The starter games for Jazaix, the browser-first multiplayer web game platform. `jx create` (the `jx` command line,
npm package `jazaix`) makes a new game from one of them. Each template is a complete, small, multiplayer game in its
own folder, with its own tests and README.

## The templates

| Template | `jx create` | What it is |
|---|---|---|
| `jazaix-starter` | Jazaix Starter (`--from starter`) | **the reference game**: the Baseplate with a room script that keeps the room and its board, and every canonical pattern of the platform. Also published on the playground, unlisted, to be forked |
| `baseplate` | Baseplate (`--template baseplate`) | a floor, a sky and a spawn pad: walk around, see everyone else in the room and chat |
| `baseplate-parts` | Baseplate with parts (`--template baseplate-parts`) | the Baseplate with a few parts already placed in the world to build from |

`manifest.json` lists them with this set's version, the platform version every template pins (`platform`), and each
one's name, label, description, aliases (`starter` and the older `baseplate-script` name the Jazaix Starter) and
variants (`parts`, `room-script`: what the template adds to the Baseplate). Every template pins the platform packages
(`@jazaix/jx-sdk`, `@jazaix/jx-sdk-react`, and the jx command as `jazaix`, `npm:@jazaix/jazaix@<version>`) at
exactly that version.

## What every template shows

- `jx.json` is the one settings file: `slug` (the permanent id), `settings` (name, tagline, description, emoji, room
  size, watchers, keepPlaying, crewRoomAt, howToPlay, the board's columns, liveBranch) and `files` (page, room script,
  icon, built folder). Every template sets the five that `jx checklist` asks for ("Game settings in jx.json": name,
  tagline, roomSize, watchers, howToPlay), so a new game starts with that item done (`test/settings.test.mjs`). `$schema` is a platform's address, so no template has it: `jx settings pull` writes it.
- The game's repo owns all of its content (owner 2026-11-30): settings, pictures and levels. The Jazaix Starter shows
  the whole rule: the full `settings` block (tags, maturity, whoCanPlay too), its pictures as files in
  `jx/pictures/` (`files.thumbnail`, `files.mark`, `files.hero` as a list, `files.picturesDir`) and its levels in
  `jx/levels.json` (`files.levels`). Studio shows them read-only; the Name (and the slug, the game's id) are Studio's.
  `jx pictures <kind> <file>` puts a picture in the repo, and `jx settings pull` moves an existing game's values in.
- An icon at `jx/pictures/icon.svg`, square and readable at 16 px. The build inlines it: no icon in the HTML by hand.
- Every template has its levels file (owner 2026-11-30: "even for level 1, it should have an image card, a
  description, title"): `jx/levels.json`, `{ "order": "in-order", "first": "main", "levels": [{ "id": "main",
  "title", "description", "card": "jx/pictures/levels/main.png" }] }`, one level whose card is a 16:9 picture in
  `jx/pictures/levels/` (at most 100 KB here). `jx create` gives the one level the new game's name. The checklist item
  "Levels in jx/levels.json" is then done in a new game.
- Every template has its tutorial file (owner 2026-12-03: "just images, nice big images and something on the side
  with the keyboard shortcuts"): `jx/tutorial.json`, three pages (move, jump and sprint, chat), each one big picture
  with its keys beside it. The pictures are 1280 x 720 WebP drawings in `jx/pictures/tutorial/` (at most 100 KB
  here): placeholders a new game replaces with screenshots of itself. No `demo`, no video.
- The `jx/` folder (owner 2026-11-30): `jx.json` stays at the root, like `package.json`; every other file of jx's is in
  `jx/`: `jx/pictures/` (the icon, the pictures, the level cards in `jx/pictures/levels/`, the tutorial's pictures in
  `jx/pictures/tutorial/`), `jx/levels.json`, `jx/tutorial.json` and `jx/tasks.json`
  (the checklist `jx init` writes in a new game). Nothing of jx's is in `public/`. `.jx/` is another folder: local
  state, git-ignored.
- The name and tagline come from `jx.json` through `import { game } from 'virtual:jx-game'`, and `%GAME_TITLE%` in
  the pages is filled by the platform's Vite plugin. No constant holds them, and no page code names the game
  (`test/names.test.mjs`): `vite.config.ts` gives the plugin only the dev port, `jazaix({ devPort: GAME_DEV_PORT })`.
  A setting the platform would refuse (a tagline over 90 characters...) stops `vite build` at its start.
- The room script (Jazaix Starter) is a `JxRoomScript` class at `src/room-script/main.ts` that exports its `BOARD` and
  reads `this.keepPlaying()`.
- HOME is `<JxGameHome>`: the platform's values (name, mark, hero, board, room size) first, the game's own as the
  fallback.
- The README's flow: `jx create`, `jx dev`, `jx publish preview` (and `--branch`), merge to `main`, `jx publish live`;
  `jx settings set` and `pull`; `jx pictures`; `jx upgrade`.

## How they get into a game

- **`jx create my-game`** asks which template to start from (on a terminal), or takes `--template <name>`. The `jx`
  you have carries a pinned copy of this set; `jx create` never downloads a template.
- **By hand:** copy a template's folder (its `.npmrc` too), rename it, set the slug in its `package.json`, `jx.json`
  and `src/shared/game.ts` (and the name in `jx.json` settings), then `npm install` (after `jx login`) and `npm test`.

## How the platform packages install

`package.json` pins `@jazaix/jx-sdk` and `@jazaix/jx-sdk-react` by plain version, the same text on every machine and
every platform: never a path, never an address. npm finds them on the platform you use: `jx login` (and `jx use`)
writes one line in your npm config, `@jazaix:registry=<your platform>/api/npm/`, so switching platforms never changes a
game's pins. Each template's `.npmrc` says `omit-lockfile-registry-resolved=true`, so `package-lock.json` names no
address either. `jx install` does the same install and says what is wrong when it cannot (a version only a local
platform has, a platform that does not answer).

## Running a template's tests

```bash
cd templates/baseplate
npm install        # after jx login (or: jx install)
npm test
```

## Checking a change

```bash
node scripts/check.mjs
```

It needs no dependencies and fails on a template missing from the manifest (or listed without a folder), a template
without tests or a README, a file that is not text (except a template's small PNG, JPEG, WebP or GIF pictures in
`jx/pictures/`, checked by their first bytes, at most 100 KB), a picture or levels file `jx.json` names that is not there, a file of jx's in its older place (`jx-tasks.json`, `public/jx/`, `src/shared/icon.svg`), platform packages not pinned at the set's platform version, a package named by a path,
em and en dashes, web addresses other than the dev server on your own computer (and this repository's own public
address, for the Jazaix Starter's Fork link), IP addresses, internal host names,
paths on a machine, email addresses, game keys and anything that looks like a key or token. A publisher can add a
private list of extra banned patterns, kept out of this repo: put one regular expression per line in a file and pass
its path in `JX_CHECK_DENYLIST` (or keep it at `.private/denylist.txt`, which git ignores). Add `--require-denylist`
to fail when that list is missing.

It also holds the reference patterns above in every template: the `jx.json` settings and files blocks (no older
`entry` or `dir`, no `$schema` address), a square icon and no icon in the HTML by hand, `%GAME_TITLE%` in both pages,
no `GAME_TITLE` or `GAME_TAGLINE` constant and `virtual:jx-game` in the two entries, the room script as a class with
its board and `this.keepPlaying()`, the jx command pinned by alias, and the flow in each README.

## Licence

Licence: to be chosen by Jazaix
