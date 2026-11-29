# Baseplate Script

The Jazaix starter with a room script: everything `../baseplate` is (a big floor, a sky, a spawn pad, everyone in the
room walking and chatting), plus the smallest real room script, the code that runs once per room on the platform's
room host and is the one authority for what every player must agree on.

## This folder is the room-script choice of `jx create`

`jx create my-game --room-script` (or yes to its question) makes a new game from `../baseplate` with these files
taken from here. Everything else is byte-identical to the starter (the CLI's kit check, `jx-cli scripts/build-kit.mjs`,
holds the two together). Like the starter, the folder holds only the game's own code: the platform's checks, its
tooling and its glue come from the packages (`../baseplate/README.md`).

| File | What it is |
|---|---|
| `src/room-script/main.ts` | The room script: one class, `export default class BaseplateRoom extends JxRoomScript` (`@jazaix/jx-sdk/room-script`). It answers the page's ask with a picture of the room. Grow it from here |
| `src/shared/room-events.ts` | The one table of what the page and the script say to each other (append-only bytes) |
| `src/net/room-script.ts` | The page's side: the handshake `<JxRemoteScriptNet>` runs, and when the loading gate may open |
| `src/App.tsx` | The starter's, plus `<JxRemoteScriptNet script serverHosted handshake>` and the `script:catchup` phase |
| `test/room-script.test.mjs` | The script under the platform's own runner, and its wiring |

## The room script is a class

```ts
import { JxRoomScript } from '@jazaix/jx-sdk/room-script';

export default class BaseplateRoom extends JxRoomScript {
  onStart(room) {}                  // the room starts (a fresh instance after any restart)
  onJoin(player) { return {}; }     // the return value is the joiner's catch-up
  onLeave(player) {}
  onMessage(player, msg) {}         // msg = { name, data } from a page: check it
  onTick(dt) {}                     // tickHz times a second (static tickHz = 10)
  onRoundEnd() { return null; }     // the round's record for the leaderboard: call this.endRound()
  getSnapshot() {}                  // what a restarted room gets back (onRestore)
}
```

On `this`: `this.players`, `this.send(player, { name, data })` (only that player), `this.broadcast({ name, data })`,
`this.playerIdOf(player)` (the verified account id, or null), `this.log(...)`, `this.room.now()`. The path is fixed
(`src/room-script/main.ts`, or `main.js`); `jx.json` `files.roomScript` names it. `jx check` names a missing or
misspelled lifecycle method in one line.

## Run it locally

`jx dev` runs the page AND the room script: it bundles `src/room-script/main.ts` with the platform's bundler
(`@jazaix/jx-sdk/room-script/bundle`), runs it with the platform's local runner (`@jazaix/jx-sdk/room-script/local`,
the room host's own runner) joined to the room `test-<slug>-dev` of the dev session's engine with the dev key, and
prints the address to open: `/game?room=test-<slug>-dev` on the dev server. The script runs beside the engine
(`serverHosted`): the page is only a bridge to it, never its host. In a room with no host for the script the loading
gate's `script:catchup` phase waits 15 seconds and says the room is not answering.

Inside the Jazaix repos (where `npm run dev` is plain Vite), the platform's own room worker can still host it: see the
runtime server's README.

## Publish it

`jx push` sends the room script with the page (`_jx/room-script.js`, bundled and checked: no Node API, no
`Date.now()`, no `Math.random()`, no timer, at most 512 kB). Published games run their room script, unlisted and
listed: a Dev publish's rooms run its script, and a listed (Prod) one runs after promote.

## Tests

```bash
npm test                 # the game's own tests
jx check                 # the platform's checks (with the room-script group) and the room script's bundle check
npm run typecheck
```

The starter's tests plus `room-script` (the script is a JxRoomScript class with every hook spelled right; it runs under the platform's runner: the joiner's catch-up, an ask
answered, a leave counted, junk dropped; the contract: no Node API, no wall clock, no randomness, no timer; the page's
bridge and the gate's phase).
