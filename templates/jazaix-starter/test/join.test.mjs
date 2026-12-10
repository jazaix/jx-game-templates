// Which room a visit joins, and what the address bar says afterwards (src/net/join.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { jxPlatformEntry } from '@jazaix/jx-sdk-react/checks';

const NEEDS_BUNDLER = 'this platform entry needs a bundler here (the package is linked as source)';
import { joinArgs, roomFromSearch, roomUrl, PLAY_ORIGINS } from '../src/net/join.ts';
import { getJxDevRoom, jxDevRoomJoin } from '@jazaix/jx-sdk-core';

test('no room in the link: a quick join (the engine picks the room)', () => {
  assert.deepEqual(joinArgs('', 'Ann'), { name: 'Ann', quickJoin: true });
  assert.deepEqual(joinArgs('?from=home', 'Ann'), { name: 'Ann', quickJoin: true });
  assert.deepEqual(joinArgs('?room=', 'Ann'), { name: 'Ann', quickJoin: true });
});

test('a room in the link: that room, with the seat this tab holds for it', () => {
  assert.deepEqual(joinArgs('?room=abc', 'Ann'), { name: 'Ann', roomId: 'abc', seat: '' });
  const asked = [];
  const seatFor = (room) => { asked.push(room); return 'seat.token'; };
  assert.deepEqual(joinArgs('?room=test-baseplate-1&from=portal', 'Ann', seatFor), { name: 'Ann', roomId: 'test-baseplate-1', seat: 'seat.token' });
  assert.deepEqual(asked, ['test-baseplate-1'], 'the seat is looked up for the room that is joined');
  assert.deepEqual(joinArgs('?room=abc', 'Ann', () => null), { name: 'Ann', roomId: 'abc', seat: '' });
});

test('under jx dev the PLATFORM joins the dev room: whatever this file asks for, jx-sdk\'s connect goes to jx.config.js "devRoom"', () => {
  // The page passes joinArgs(...) to client.connect, and jx-sdk's connect applies jxDevRoomJoin to it (platform 0.4.0).
  const cfg = { gameSlug: 'g', devRoom: 'test-g-dev' };
  assert.equal(getJxDevRoom(cfg), 'test-g-dev');
  for (const none of [null, {}, { devRoom: '' }, { devRoom: 'a b' }, { devRoom: 7 }, 'x']) assert.equal(getJxDevRoom(none), null, JSON.stringify(none));
  const joined = (search, seatFor) => {
    const j = jxDevRoomJoin(joinArgs(search, 'Ann', seatFor), getJxDevRoom(cfg));
    return { roomId: j.roomId, quickJoin: j.quickJoin, seat: j.seat };
  };
  assert.deepEqual(joined(''), { roomId: 'test-g-dev', quickJoin: false, seat: '' }, 'the plain address: the dev room, not a quick join');
  assert.deepEqual(joined('?from=home'), { roomId: 'test-g-dev', quickJoin: false, seat: '' });
  assert.deepEqual(joined('?room=abc', () => 'seat.for.abc'), { roomId: 'test-g-dev', quickJoin: false, seat: '' }, 'a link to another room: the dev room, never that room\'s seat');
  assert.deepEqual(joined('?room=test-g-dev', () => 's'), { roomId: 'test-g-dev', quickJoin: false, seat: 's' }, 'a link to the dev room keeps its seat');
  const published = jxDevRoomJoin(joinArgs('', 'Ann'), getJxDevRoom({ gameSlug: 'g' }));
  assert.equal(published.quickJoin, true, 'a published page: no devRoom, a quick join');
});

test('a seat, a token or a name in the URL is never read', () => {
  assert.deepEqual(joinArgs('?room=abc&seat=evil&token=t&name=Bob', 'Ann'), { name: 'Ann', roomId: 'abc', seat: '' });
});

test('something that is not a room id quick-joins instead of naming a room', () => {
  for (const bad of ['a b', 'x/y', '<script>', 'a'.repeat(97), '?', 'room%00']) {
    assert.equal(roomFromSearch(`?room=${encodeURIComponent(bad)}`), null, bad);
  }
  assert.equal(roomFromSearch('?room=Abc_1.2:3-4'), 'Abc_1.2:3-4');
});

test('roomUrl before Play: the room id, plus `from` when it names a platform page (the loading screen still reads it)', () => {
  assert.equal(roomUrl('abc'), '/game?room=abc');
  assert.equal(roomUrl('abc', '?room=old&seat=s&token=t&name=n&launch=l&utm=x'), '/game?room=abc');
  assert.equal(roomUrl('abc', '?from=home'), '/game?room=abc&from=home');
  assert.equal(roomUrl('abc', '?from=PORTAL&returnUrl=x'), '/game?room=abc&from=portal');
  assert.equal(roomUrl('abc', '?from=elsewhere'), '/game?room=abc', 'an unknown origin is dropped');
  assert.equal(roomUrl('abc', '', '/game/'), '/game/?room=abc');
});

test('roomUrl after Play: the room id and nothing else, so the link that is shared never says "the name was asked"', () => {
  for (const from of PLAY_ORIGINS) assert.equal(roomUrl('abc', `?room=abc&from=${from}`, '/game', true), '/game?room=abc', from);
  assert.equal(roomUrl('abc', '?from=HOME&seat=s&token=t&name=n&launch=l', '/game', true), '/game?room=abc');
  assert.equal(roomUrl('abc', '', '/game/', true), '/game/?room=abc');
  // What a friend's browser makes of the shared link: a plain room link, with no page named as the one that asked.
  assert.equal(new URLSearchParams(roomUrl('abc', '?from=home', '/game', true).split('?')[1]).has('from'), false);
});

// The platform's list of pages that already had the player press Play ('@jazaix/jx-sdk-react/game-home').
const home = await jxPlatformEntry('game-home');
test('PLAY_ORIGINS equals the platform\'s list', { skip: !home && NEEDS_BUNDLER }, () => {
  assert.deepEqual([...PLAY_ORIGINS], [...home.JX_NAME_PAGES]);
});
