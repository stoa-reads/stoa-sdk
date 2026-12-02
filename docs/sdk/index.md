---
title: JavaScript SDK
description: "@stoa/sdk: the Stoa API for Node and other servers, with types, typed errors and careful retries."
---

`@stoa/sdk` is a small client for the [Stoa API](/api/getting-started/). It has no dependencies, ships its own
TypeScript types, and runs on Node 18 or later, Deno and Bun.

```js
import { Stoa } from '@stoa/sdk';

const stoa = new Stoa({ apiKey: process.env.STOA_API_KEY, userAgent: 'my-site/1.0' });

const me = await stoa.me.get();
const reading = await stoa.shelf.list({ shelf: 'reading' });
const goal = await stoa.goals.get();
const book = await stoa.books.get('deep-work-newport');
```

## Resources

The client has one resource for each part of the API, named as the [API reference](/api/reference/me/) names them.

| Resource | Methods | Scope |
|---|---|---|
| [`stoa.me`](/api/reference/me/) | `get()` | any |
| [`stoa.shelf`](/api/reference/shelf/) | `list({ shelf })` | `shelf:read` |
| [`stoa.goals`](/api/reference/goals/) | `get({ year })` | `goal:read` |
| [`stoa.books`](/api/reference/books/) | `get(id)`, `getMany(ids)` | `catalog:read` |

## Built to keep your key safe

- **Server only.** `new Stoa()` throws in a browser, a page or a web worker, where a key would be visible to anyone.
- **HTTPS only.** `baseUrl` must be `https://`, except `localhost` for tests.
- **No redirects.** The SDK never follows one, so your key never goes to another address.
- **Never printed.** The key is a private field: it isn't in errors, logs or `JSON.stringify(stoa)`.
- **Gentle retries.** At most one retry on a `429`, never for a day limit or a long wait.

## Versions

| Version | Status | Notes |
|---|---|---|
| {{version}} | Preview | The current version. See the [changelog](/sdk/changelog/). |

Before 1.0, a minor version (0.2 to 0.3) may rename things. Pin `~0.2` to stay on 0.2.x until you choose to update.

## Next

- [Getting started](/sdk/getting-started/): install it and make your first call.
- [Client and options](/sdk/client/): every option and method.
- [Handle errors and test your app](/guides/errors-and-testing/).
