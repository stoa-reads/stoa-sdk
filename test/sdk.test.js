import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Stoa, StoaError, VERSION } from '../src/index.js';
import { mockFetch, TEST_KEY } from '../src/testing.js';

const KEY = `stoa_sk_${'a'.repeat(32)}`;
const reply = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers });

test('sends the key as a Bearer header and reads the shelf', async () => {
  const seen = [];
  const stoa = new Stoa({ apiKey: KEY, fetch: async (url, init) => (seen.push([String(url), init.headers.authorization]), reply(200, { books: [{ id: 'b1' }] })) });
  assert.deepEqual(await stoa.shelf.list({ shelf: 'read' }), [{ id: 'b1' }]);
  assert.deepEqual(seen, [['https://stoareads.app/api/v1/me/shelf?shelf=read', `Bearer ${KEY}`]]);
});

test('typed errors carry status and code', async () => {
  const stoa = new Stoa({ apiKey: KEY, fetch: async () => reply(403, { error: 'nope', code: 'missing_scope' }) });
  await assert.rejects(stoa.goals.get(), (e) => e instanceof StoaError && e.status === 403 && e.code === 'missing_scope');
});

test('retries once on 429', async () => {
  let n = 0;
  const stoa = new Stoa({ apiKey: KEY, fetch: async () => (++n === 1 ? reply(429, { error: 'slow' }, { 'retry-after': '0' }) : reply(200, { book: { id: 'x' } })) });
  assert.deepEqual(await stoa.books.get('x'), { id: 'x' });
  assert.equal(n, 2);
});

test('refuses a missing or wrong-shaped key', () => {
  assert.throws(() => new Stoa({ apiKey: 'pk_123' }), StoaError);
});

test('refuses to run in a browser, a page or a worker', (t) => {
  const g = globalThis;
  const set = (k, v) => {
    const had = Object.getOwnPropertyDescriptor(g, k);
    Object.defineProperty(g, k, { value: v, configurable: true, writable: true });
    t.after(() => (had ? Object.defineProperty(g, k, had) : delete g[k]));
  };
  const browser = (e) => e instanceof StoaError && e.code === 'browser';
  set('window', {});
  set('document', {});
  assert.throws(() => new Stoa({ apiKey: KEY }), browser);
  delete g.window;
  delete g.document;
  set('WorkerGlobalScope', function WorkerGlobalScope() {});
  assert.throws(() => new Stoa({ apiKey: KEY }), browser);
  delete g.WorkerGlobalScope;
  set('importScripts', () => {});
  assert.throws(() => new Stoa({ apiKey: KEY }), browser);
});

test('baseUrl must be https, except localhost for tests', () => {
  for (const b of ['http://stoareads.app/api/v1', 'ftp://x/y', 'not a url'])
    assert.throws(() => new Stoa({ apiKey: KEY, baseUrl: b }), (e) => e.code === 'bad_base_url', b);
  for (const b of ['https://example.org/api/v1', 'http://localhost:8787/api/v1', 'http://127.0.0.1/api/v1'])
    assert.ok(new Stoa({ apiKey: KEY, baseUrl: b }), b);
});

test('never follows a redirect, and the key is never in an error', async () => {
  let init;
  const stoa = new Stoa({ apiKey: KEY, fetch: async (_u, i) => ((init = i), reply(500, { error: 'boom' })) });
  const err = await stoa.me.get().catch((e) => e);
  assert.equal(init.redirect, 'error');
  for (const s of [String(err), err.stack, JSON.stringify(err), JSON.stringify(stoa), String(stoa)]) assert.ok(!s.includes(KEY), s);
});

test('at most one retry, never after a long wait or the day limit', async () => {
  for (const retries of [5, Infinity]) {
    let n = 0;
    const stoa = new Stoa({ apiKey: KEY, retries, fetch: async () => (++n, reply(429, { error: 'slow' }, { 'retry-after': '0' })) });
    await assert.rejects(stoa.me.get(), (e) => e.status === 429);
    assert.equal(n, 2, `retries: ${retries}`);
  }
  for (const [body, headers] of [
    [{ error: 'slow' }, { 'retry-after': '3600' }],
    [{ error: 'This key has used its requests for today.' }, { 'retry-after': '0' }],
  ]) {
    let n = 0;
    const stoa = new Stoa({ apiKey: KEY, fetch: async () => (++n, reply(429, body, headers)) });
    const t0 = Date.now();
    await assert.rejects(stoa.me.get(), (e) => e.status === 429);
    assert.equal(n, 1);
    assert.ok(Date.now() - t0 < 500);
  }
  let n = 0;
  const off = new Stoa({ apiKey: KEY, retries: 0, fetch: async () => (++n, reply(429, { error: 'slow' })) });
  await assert.rejects(off.me.get());
  assert.equal(n, 1);
});

test('names the app and the SDK in the user-agent; refuses one that could add a header', async () => {
  const fetch = mockFetch({ '/me': { reader: {}, key: {} } });
  await new Stoa({ apiKey: KEY, fetch }).me.get();
  await new Stoa({ apiKey: KEY, fetch, userAgent: 'shelf-bot/1.2' }).me.get();
  assert.deepEqual(fetch.calls.map((c) => c.headers['user-agent']), [`stoa-sdk/${VERSION}`, `shelf-bot/1.2 stoa-sdk/${VERSION}`]);
  for (const ua of ['a\r\nx-evil: 1', 'x'.repeat(101), 42])
    assert.throws(() => new Stoa({ apiKey: KEY, userAgent: ua }), (e) => e.code === 'bad_user_agent');
});

test('books.getMany sends one request for up to 50 unique ids and refuses more without a call', async () => {
  const fetch = mockFetch({ '/books': (url) => ({ books: url.searchParams.get('ids').split(',').map((id) => ({ id })) }) });
  const stoa = new Stoa({ apiKey: KEY, fetch });
  assert.deepEqual(await stoa.books.getMany(['a', 'b', 'a']), [{ id: 'a' }, { id: 'b' }]);
  assert.deepEqual(await stoa.books.getMany([]), []);
  const many = Array.from({ length: 51 }, (_, i) => `b${i}`);
  await assert.rejects(stoa.books.getMany(many), (e) => e.code === 'too_many_ids');
  for (const bad of ['deep-work', 42, null, [1, 2]]) await assert.rejects(stoa.books.getMany(bad), (e) => e.code === 'bad_ids');
  assert.equal(fetch.calls.length, 1);
});

test('the client and its resources are frozen', () => {
  const stoa = new Stoa({ apiKey: KEY, fetch: mockFetch() });
  assert.ok(Object.isFrozen(stoa) && Object.isFrozen(stoa.books));
  assert.throws(() => { stoa.books.get = () => {}; }, TypeError);
});

test('mockFetch answers routes, statuses and 404 like the API, and keeps every call', async () => {
  const fetch = mockFetch({
    '/me/goal': { goal: { year: 2026, target: 24, read: 9 } },
    '/me/shelf': { status: 403, body: { error: 'no scope', code: 'missing_scope' } },
  });
  const stoa = new Stoa({ apiKey: TEST_KEY, fetch, retries: 0 });
  assert.deepEqual(await stoa.goals.get({ year: 2026 }), { year: 2026, target: 24, read: 9 });
  await assert.rejects(stoa.shelf.list(), (e) => e.status === 403 && e.code === 'missing_scope');
  await assert.rejects(stoa.books.get('nope'), (e) => e.status === 404 && e.code === 'not_found');
  assert.deepEqual(fetch.calls.map((c) => [c.path, c.query]), [['/me/goal', { year: '2026' }], ['/me/shelf', {}], ['/books/nope', {}]]);
  assert.ok(fetch.calls.every((c) => c.headers.authorization === 'Bearer [redacted]'), 'the key is never kept in calls');
});
