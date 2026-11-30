# Jazaix game templates

The starter games for Jazaix, the browser-first multiplayer web game platform. `jx create` (the `jx` command line,
npm package `jazaix`) makes a new game from one of them. Each template is a complete, small, multiplayer game in its
own folder, with its own tests and README.

## The templates

| Template | `jx create` | What it is |
|---|---|---|
| `baseplate` | Baseplate (`--template baseplate`) | a floor, a sky and a spawn pad: walk around, see everyone else in the room and chat |
| `baseplate-parts` | Baseplate with parts (`--template baseplate-parts`) | the Baseplate with a few parts already placed in the world to build from |
| `baseplate-script` | Baseplate with a room script (`--template baseplate-script`) | the Baseplate with a room script: game code that runs once per room on the platform |

`manifest.json` lists them with this set's version, the platform version every template pins (`platform`), and each
one's name, label, description and variants (`parts`, `room-script`: what the template adds to the Baseplate). Every
template pins the platform packages (`@jazaix/jx-sdk`, `@jazaix/jx-sdk-react`) at exactly that version.

## How they get into a game

- **`jx create my-game`** asks which template to start from (on a terminal), or takes `--template <name>`. The `jx`
  you have carries a pinned copy of this set; `jx create` never downloads a template.
- **By hand:** copy a template's folder (its `.npmrc` too), rename it, set the name in its `package.json`, `jx.json`
  and `src/shared/game.ts`, then `npm install` (after `jx login`) and `npm test`.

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
without tests or a README, platform packages not pinned at the set's platform version, a package named by a path,
em and en dashes, web addresses other than the dev server on your own computer, IP addresses, internal host names,
paths on a machine, email addresses, game keys and anything that looks like a key or token. A publisher can add a
private list of extra banned patterns, kept out of this repo: put one regular expression per line in a file and pass
its path in `JX_CHECK_DENYLIST` (or keep it at `.private/denylist.txt`, which git ignores). Add `--require-denylist`
to fail when that list is missing.

## Licence

Licence: to be chosen by Jazaix
