// THE ROOM SCRIPT (src/room-script/main.ts, a JxRoomScript class) and its wiring in the page. The script runs under
// the platform's own runner, the loop the room host uses: no engine, no worker and no browser here. On this computer
// `jx dev` runs it itself (the platform's local runner, @jazaix/jx-sdk-core/room-script/local), and `jx push` publishes it
// with the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createJxRemoteScriptRunner, jxBoardOf, jxRoomScriptShape } from '@jazaix/jx-sdk-core/room-script';
import { jxGameFiles } from '@jazaix/jx-sdk-react/checks';
import roomScript, { BOARD, JX_NET_PRECISION, SCRIPT_BUILD, STRETCH_SECONDS } from '../src/room-script/main.ts';
import { NETWORK_PRECISION } from '../src/shared/network.ts';
import { ROOM_EVENT_BYTES, ROOM_STATE, ROOM_SYNC } from '../src/shared/room-events.ts';

const { read, code } = jxGameFiles(new URL('..', import.meta.url));

function host({ pids = {}, keepPlaying = false } = {}) {
  let now = 1_700_000_000_000;
  const out = [];
  const errors = [];
  const runner = createJxRemoteScriptRunner(roomScript, {
    send: (to, name, data) => out.push({ to, name, data }),
    multicast: (name, data) => out.push({ to: 'all', name, data }),
    onError: (phase, err) => errors.push(`${phase}: ${err && err.message}`),
    now: () => now,
    playerIdOf: (id) => pids[id] ?? null,
    keepPlaying: () => keepPlaying,
  });
  runner.create();
  return { runner, out, errors, step(ms = 50) { now += ms; runner.step(ms / 1000); }, of: (name, to) => out.filter((m) => m.name === name && (to === undefined || m.to === to)) };
}

test('the script under the platform\'s runner: a joiner\'s catch-up, an ask answered, a leave counted', () => {
  const h = host();
  h.runner.playerJoined(1);
  h.runner.playerJoined(2);
  assert.deepEqual(h.of('catchup', 2).map((m) => m.data), [{ players: 2, build: SCRIPT_BUILD, kept: false }], 'onJoin\'s return value is the catch-up');
  h.runner.pushClientMessage(1, ROOM_SYNC, {});
  h.step();
  assert.deepEqual(h.of(ROOM_STATE).map((m) => [m.to, m.data]), [[1, { players: 2, build: SCRIPT_BUILD, kept: false }]], 'the asker alone is answered');
  h.runner.playerLeft(2);
  h.runner.pushClientMessage(1, ROOM_SYNC, null);
  h.runner.pushClientMessage(9, ROOM_SYNC, {});
  for (const junk of [null, 5, 'x', []]) h.runner.pushClientMessage(1, 'nope', junk);
  h.step();
  assert.deepEqual(h.of(ROOM_STATE).map((m) => [m.to, m.data.players]), [[1, 2], [1, 1]], 'nobody outside the room is answered');
  assert.deepEqual(h.errors, [], 'no hook threw');
  for (const m of h.out) assert.ok(m.name in ROOM_EVENT_BYTES, `${m.name} is in the event table`);
});

test('the board: declared once, and a stretch of room time posts the verified players\' time', () => {
  assert.deepEqual(jxBoardOf(BOARD), BOARD, 'BOARD is a board the platform reads (jx publish sends it)');
  assert.equal(BOARD.rank, 'seconds');
  const h = host({ pids: { 1: 'a'.repeat(24) } });
  h.runner.playerJoined(1);
  h.runner.playerJoined(2);   // a guest: plays, but has no board id
  const steps = Math.ceil(STRETCH_SECONDS / 0.5) + 2;
  for (let i = 0; i < steps; i++) h.step(500);
  const snap = h.runner.getSnapshot ? h.runner.getSnapshot() : null;
  const record = snap?.roundRecord ?? null;
  assert.ok(record, 'the stretch ended a round');
  assert.equal(record.rank, 'seconds');
  assert.deepEqual(record.players.map((p) => p.playerId), ['a'.repeat(24)], 'only the verified player is on the board');
  assert.ok(record.players[0].metrics.seconds >= STRETCH_SECONDS - 1 && record.players[0].metrics.seconds <= STRETCH_SECONDS + 1);
  assert.deepEqual(h.errors, []);
});

test('keepPlaying: the script reads the platform\'s word once, at start, and tells joiners', () => {
  const h = host({ keepPlaying: true });
  h.runner.playerJoined(1);
  assert.equal(h.of('catchup', 1)[0].data.kept, true);
  assert.match(code(read('src/room-script/main.ts')), /this\.kept = this\.keepPlaying\(\);/);
  assert.equal(JSON.parse(read('jx.json')).settings.keepPlaying, false, 'off in the starter (jx.json settings.keepPlaying)');
});

test('the script is a JxRoomScript class with every lifecycle method spelled right (the publish check)', () => {
  const shape = jxRoomScriptShape(roomScript);
  assert.equal(shape.style, 'class');
  assert.deepEqual(shape.lines, [], 'nothing missing, nothing misspelled');
  assert.equal(roomScript.tickHz, 10);
});

test('the event table: append-only bytes, the platform\'s catch-up byte, one byte per name', () => {
  assert.equal(ROOM_EVENT_BYTES.catchup, 0x42);
  const bytes = Object.values(ROOM_EVENT_BYTES);
  assert.equal(new Set(bytes).size, bytes.length);
  assert.ok(Object.isFrozen(ROOM_EVENT_BYTES));
});

test('the page is a bridge to the script the platform hosts, and the gate waits for its first answer', () => {
  const app = code(read('src/App.tsx'));
  assert.match(app, /<JxRemoteScriptNet script=\{roomScript\} serverHosted handshake=\{ROOM_HANDSHAKE\} \/>/);
  assert.match(app, /REQUIRED_PHASES = \[[^\]]*'network:connect', 'script:catchup'\]/);
  assert.match(app, /useJxEventPhase\(\{ id: 'script:catchup', [^}]*readyEvent: ROOM_READY_EVENT, isReady: roomScriptReady/);
  const net = code(read('src/net/room-script.ts'));
  assert.match(net, /ROOM_HANDSHAKE: JxRemoteScriptNetHandshake = Object\.freeze\(\{ ask: ROOM_SYNC, answers: \[ROOM_STATE\] \}\)/, 'a module constant: a new object restarts the handshake');
  // serverHosted is a prop, never a jx.json field: the room host is the platform's.
  assert.deepEqual(JSON.parse(read('jx.json')).config ?? {}, {});
});

test('the script obeys the room-script contract: no Node API, no wall clock, no randomness, no timer', () => {
  const s = code(read('src/room-script/main.ts'));
  assert.doesNotMatch(s, /from 'node:|require\(|Date\.now\(|Math\.random\(|setTimeout|setInterval/);
});

test('the wire: the room host rounds with the page\'s precision, and a round\'s match:phase goes through the framer', () => {
  assert.equal(JX_NET_PRECISION, NETWORK_PRECISION, 'the export the room host reads is the game\'s one value');
  const room = new roomScript();
  const sent = [];
  let now = 1_700_000_000_000.4;
  Object.defineProperty(room, 'room', { value: { now: () => now } });
  room.broadcast = (m) => sent.push(m);
  room.sendPhase({ phase: 'playing', round: 1 });
  now += 2000;
  room.sendPhase({ phase: 'playing', round: 1 });
  room.sendPhase({ phase: 'roundOver', round: 1 });
  assert.deepEqual(sent.map((m) => [m.name, m.data.phase, m.data.seq]), [['match:phase', 'playing', 1], ['match:phase', 'playing', 1], ['match:phase', 'roundOver', 2]], 'seq moves only on a change');
  assert.ok(sent.every((m) => Number.isInteger(m.data.now) && m.data.now === m.data.serverNow), 'one integer clock');
});
