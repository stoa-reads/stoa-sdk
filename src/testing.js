// @stoa/sdk/testing: test your code against Stoa without a network or a real key.
//
//   import { Stoa } from '@stoa/sdk';
//   import { mockFetch, TEST_KEY } from '@stoa/sdk/testing';
//
//   const fetch = mockFetch({ '/me/goal': { goal: { year: 2026, target: 24, read: 9 } } });
//   const stoa = new Stoa({ apiKey: TEST_KEY, fetch });
//
// A route is a path under /api/v1 (the query string is ignored) and answers with a body (200), with
// { status, body, headers } for anything else, or with a function of the URL that returns either.
// A path with no route answers 404 not_found, as the API does. Every request is kept in fetch.calls, with the
// authorization header redacted.

/** A key with the right shape that no Stoa server will ever accept. */
export const TEST_KEY = `stoa_sk_${'0'.repeat(32)}`;

const isReply = (v) => v && typeof v === 'object' && Number.isInteger(v.status);

export function mockFetch(routes = {}) {
  const calls = [];
  const fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    const path = url.pathname.replace(/^.*?\/api\/v1(?=\/|$)/, '').replace(/\/+$/, '') || '/';
    const headers = { ...(init.headers || {}) };
    // Never keep a key in calls: a test that snapshots or logs them would print it (Forge on #2).
    if (headers.authorization) headers.authorization = 'Bearer [redacted]';
    calls.push({ url: url.href, path, query: Object.fromEntries(url.searchParams), headers });
    let answer = Object.hasOwn(routes, path) ? routes[path] : undefined;
    if (typeof answer === 'function') answer = await answer(url);
    const reply = answer === undefined ? { status: 404, body: { error: 'Not found', code: 'not_found' } } : isReply(answer) ? answer : { status: 200, body: answer };
    return new Response(JSON.stringify(reply.body ?? {}), {
      status: reply.status,
      headers: { 'content-type': 'application/json', 'x-stoa-api': 'v1', ...(reply.headers || {}) },
    });
  };
  fetch.calls = calls;
  return fetch;
}
