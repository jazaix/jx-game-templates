// THE GAME'S WIRE PRECISION (src/shared/network.ts): the platform's default for a new game, read by the page before
// anything is sent. Rounding is lossy, so the keys a game must keep exact (seeds) are listed and stay untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { jxGameFiles } from '@jazaix/jx-sdk-react/checks';
import { NETWORK_PRECISION } from '../src/shared/network.ts';

const { read, code } = jxGameFiles(new URL('..', import.meta.url));

test('the wire precision: 3 decimals for every non-integer number, seeds kept exact', () => {
  assert.deepEqual(NETWORK_PRECISION, { precision: 3, exact: ['seed'] });
  assert.ok(Object.isFrozen(NETWORK_PRECISION) && Object.isFrozen(NETWORK_PRECISION.exact), 'one value for the whole game');
});

test('the page sets it before its client is made', () => {
  const client = code(read('src/net/client.ts'));
  assert.match(client, /configureJxNetPrecision\(NETWORK_PRECISION\);/);
  assert.ok(client.indexOf('configureJxNetPrecision(') < client.indexOf('createJxClient({'), 'before the client');
});
