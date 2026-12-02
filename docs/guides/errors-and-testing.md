---
title: Handle errors and test your app
description: What can go wrong, how the SDK tells you, and how to test your code without a network or a key.
---

## Errors

Every failed call throws a `StoaError` with:

| Field | Meaning |
|---|---|
| `status` | The HTTP status, or `0` for a mistake the SDK caught before calling Stoa. |
| `code` | A word your code can act on, or `null`. |
| `message` | A sentence a person can read. |
| `retryAfter` | Seconds to wait, when Stoa says. |

```js
import { Stoa, StoaError } from '@stoa/sdk';

try {
  await stoa.shelf.list();
} catch (err) {
  if (!(err instanceof StoaError)) throw err;
  if (err.code === 'invalid_key') return askForANewKey();
  if (err.code === 'missing_scope') return explainScopes();
  if (err.status === 429) return showCachedShelf();
  throw err;
}
```

| `code` | Status | What to do |
|---|---|---|
| `invalid_key` | 401 | The key is wrong or revoked. Make a new one. |
| `missing_scope` | 403 | The key can't read this. See [Keys and scopes](/api/keys-and-scopes/). |
| `not_found` | 404 | No such book, or no such route. Before launch, every call answers 404. |
| `too_many_ids` | 0 | More than 50 ids in `books.getMany`. Split the list. |
| `bad_ids` | 0 | `books.getMany` needs a list of id strings, not one string. |
| `no_key`, `bad_base_url`, `bad_user_agent`, `browser` | 0 | A setup mistake, thrown by `new Stoa()`. |

## Retries

On a `429` the SDK waits a second and tries once more, then throws. It never retries a day limit or a wait longer
than a minute. `retries: 0` turns the retry off.

## Testing without a network

`@stoa/sdk/testing` gives you a stand-in for `fetch` that answers like the API, and a key that has the right shape
but works nowhere:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Stoa } from '@stoa/sdk';
import { mockFetch, TEST_KEY } from '@stoa/sdk/testing';

test('shows the goal', async () => {
  const fetch = mockFetch({
    '/me/goal': { goal: { year: 2026, target: 24, read: 19 } },
    '/me/shelf': { status: 403, body: { error: 'No scope', code: 'missing_scope' } },
  });
  const stoa = new Stoa({ apiKey: TEST_KEY, fetch });

  assert.equal((await stoa.goals.get()).read, 19);
  await assert.rejects(stoa.shelf.list(), { code: 'missing_scope' });
  assert.equal(fetch.calls[0].path, '/me/goal');
});
```

A route is a path under `/api/v1`, without the query string. It answers with a body (status 200), with
`{ status, body, headers }`, or with a function of the request URL that returns either. A path with no route answers
`404 not_found`. `fetch.calls` keeps every request, with its path, query and headers (the `authorization` header redacted).

## Testing against a local server

`baseUrl` accepts `http://localhost` and `http://127.0.0.1` for tests. Every other address must be `https://`.

```js
const stoa = new Stoa({ apiKey: TEST_KEY, baseUrl: 'http://localhost:8787/api/v1' });
```
