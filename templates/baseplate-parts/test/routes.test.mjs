// The game's URLs (src/shared/routes.ts): HOME's forwarding rule, the secret keys, the host's page paths, and the
// copy of the forwarding rule that index.html inlines.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { jxGameFiles } from '@jazaix/jx-sdk-react/checks';
import { jxHostRoute, JX_GAME_PATH, JX_HOME_PATH } from '@jazaix/jx-sdk-react/vite';
import {
  GAME_PATH, HOME_PATH, GAME_QUERY_KEYS, SECRET_QUERY_KEYS, cleanSearch, gameHref, homeForward, homeCleanUrl,
} from '../src/shared/routes.ts';

const { read } = jxGameFiles(new URL('..', import.meta.url));

test('gameHref: /game, the room only, never a seat, a token or a name', () => {
  assert.equal(gameHref(), '/game');
  assert.equal(gameHref({ roomId: 'r1' }), '/game?room=r1');
  assert.equal(gameHref({ roomId: 'r1', from: 'home' }), '/game?room=r1&from=home');
  assert.equal(gameHref({ from: 'home' }), '/game?from=home', 'a quick join: no room yet');
  assert.doesNotMatch(gameHref({ roomId: 'a b', from: 'home' }), / /, 'encoded');
});

test('cleanSearch drops the secret keys and nothing else', () => {
  assert.equal(cleanSearch('?room=a&seat=s&token=t&name=n&x=1'), '?room=a&x=1');
  assert.equal(cleanSearch('?token=t'), '');
  assert.equal(cleanSearch('?room=a'), '?room=a', 'untouched when there is nothing to drop');
  assert.equal(cleanSearch(''), '');
});

// One table for the pure rule and for the copy index.html inlines: [search, hash, pathname, forward, rewrite].
const TABLE = [
  ['', '', '/', null, null],
  ['?utm_source=x', '', '/', null, null],
  ['?room=abc', '', '/', '/game?room=abc', null],
  ['?room=abc&from=portal', '#h', '/', '/game?room=abc&from=portal#h', null],
  ['?room=abc&launch=code1', '', '/', '/game?room=abc&launch=code1', null],
  ['?launch=code1', '', '/', '/game?launch=code1', null],
  ['?room=abc&seat=s1&token=t1&name=Ann', '', '/', '/game?room=abc', null],
  ['?join=abc', '', '/', null, null],
  ['?seat=s1', '', '/', null, '/'],
  ['?name=Ann&x=1', '#h', '/', null, '/?x=1#h'],
  ['?room=abc', '', '/game', null, null],
  ['?room=abc', '', '/game/', null, null],
  ['?room=abc&token=t', '', '/game', null, '/game?room=abc'],
];

test('homeForward: a game link goes to /game with the secrets dropped; anything else stays on HOME', () => {
  for (const [search, hash, pathname, forward, rewrite] of TABLE) {
    assert.equal(homeForward(search, hash, pathname), forward, `forward ${pathname}${search}`);
    if (forward === null) assert.equal(homeCleanUrl(search, hash, pathname), rewrite, `rewrite ${pathname}${search}`);
  }
  assert.deepEqual([...GAME_QUERY_KEYS], ['room', 'launch']);
  assert.deepEqual([...SECRET_QUERY_KEYS], ['token', 'seat', 'name']);
});

/** The first inline (non-module, no src) script of a page. */
function inlineScript(html) {
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m, 'an inline script');
  return m[1];
}

test('index.html inlines the same rule: its copy, run over the same table, gives the same answers', () => {
  const script = inlineScript(read('index.html'));
  for (const [search, hash, pathname, forward, rewrite] of TABLE) {
    const seen = { replace: null, rewrite: null };
    vm.runInNewContext(script, {
      URLSearchParams,
      location: { search, hash, pathname, replace: (u) => { seen.replace = u; } },
      history: { replaceState: (_s, _t, u) => { seen.rewrite = u; } },
    }, { timeout: 1000 });
    assert.equal(seen.replace, forward, `inline forward ${pathname}${search}`);
    assert.equal(seen.rewrite, forward === null ? rewrite : null, `inline rewrite ${pathname}${search}`);
  }
});

test('the host\'s page rules are the platform\'s: /game is game.html, the .html names 301 to the clean paths', () => {
  assert.deepEqual(jxHostRoute('/game?room=a'), { url: '/game.html?room=a' });
  assert.deepEqual(jxHostRoute('/game.html?room=a#x'), { redirect: '/game?room=a#x', url: '/game.html?room=a#x' });
  assert.deepEqual(jxHostRoute('/lobby'), { url: '/lobby' }, 'this game has no lobby page');
  assert.equal(JX_GAME_PATH, GAME_PATH, 'the game links to the path the host serves the game at');
  assert.equal(JX_HOME_PATH, HOME_PATH);
});

test('both pages: black first paint before any script, the config before the bundle, one inline icon, no SDK file', () => {
  const [home, game] = [read('index.html'), read('game.html')];
  for (const [name, html] of [['index.html', home], ['game.html', game]]) {
    const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
    const black = head.indexOf('background: #05070b');
    assert.ok(black > 0, `${name}: the inline black background is in <head>`);
    const firstScript = html.indexOf('<script');
    assert.ok(black < firstScript, `${name}: the background comes before the first script`);
    assert.match(html, /<meta name="color-scheme" content="dark" \/>/, name);
    assert.ok(html.indexOf('<script src="/jx.config.js"></script>') > 0, `${name}: loads /jx.config.js`);
    assert.ok(html.indexOf('<script src="/jx.config.js"></script>') < html.indexOf('<script type="module"'), `${name}: the config loads before the bundle`);
    assert.doesNotMatch(html.replace(/<!--[\s\S]*?-->/g, ''), /jx-sdk\.js/, `${name}: the SDK is bundled, never a separate file`);
    assert.match(html, /<title>%GAME_TITLE%<\/title>/, `${name}: the title comes from game.ts`);
    assert.doesNotMatch(html, /rel="icon"[^>]*href="\//, `${name}: no favicon file (it would be fetched after Play)`);
  }
  const icon = (html) => (html.match(/<link rel="icon"[^>]*href="(data:image\/svg\+xml;base64,[^"]+)"/) || [])[1];
  assert.ok(icon(home), 'an inline SVG icon');
  assert.equal(icon(home), icon(game), 'the same icon on both pages');
  assert.equal(Buffer.from(icon(home).split(',')[1], 'base64').toString('utf8'), read('src/shared/icon.svg').trim(), 'the inline icon is src/shared/icon.svg');
  assert.match(home, /src="\/src\/home\/main\.tsx"/);
  assert.match(game, /src="\/src\/main\.tsx"/);
});
