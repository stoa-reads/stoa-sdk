---
title: Client and options
description: Every option of new Stoa(), every method, and the helpers the package exports.
---

## new Stoa(options)

| Option | Type | Default | |
|---|---|---|---|
| `apiKey` | `string` | required | Your key, `stoa_sk_...`. |
| `userAgent` | `string` | none | Your app's name and version, like `my-site/1.0`. Up to 100 printable characters. |
| `retries` | `0 \| 1` | `1` | Retry once on a `429`. `0` turns it off. Anything above 1 counts as 1. |
| `baseUrl` | `string` | `https://stoareads.app/api/v1` | For tests: `https://` anywhere, or `http://localhost`. |
| `fetch` | `typeof fetch` | `globalThis.fetch` | Your own `fetch`, such as [`mockFetch`](/guides/errors-and-testing/#testing-without-a-network). |

`new Stoa()` throws a `StoaError` with `status: 0` for a missing key (`no_key`), a bad address (`bad_base_url`), a
bad `userAgent` (`bad_user_agent`), or when it runs in a browser (`browser`). The client and its resources are frozen.

## Methods

| Method | Returns | API | Scope |
|---|---|---|---|
| `stoa.me.get()` | `Me` | [`GET /me`](/api/reference/me/) | any |
| `stoa.shelf.list({ shelf? })` | `ShelfBook[]` | [`GET /me/shelf`](/api/reference/shelf/) | `shelf:read` |
| `stoa.goals.get({ year? })` | `Goal` | [`GET /me/goal`](/api/reference/goals/) | `goal:read` |
| `stoa.books.get(id)` | `Book` | [`GET /books/:id`](/api/reference/books/) | `catalog:read` |
| `stoa.books.getMany(ids)` | `Book[]` | [`GET /books?ids=`](/api/reference/books/#get-books) | `catalog:read` |

Methods return the data itself: `shelf.list()` returns the array of books, not `{ books }`. `me.get()` returns the
whole answer, `{ reader, key }`.

## Exports

| From | Export | |
|---|---|---|
| `@stoa/sdk` | `Stoa` | The client. |
| | `StoaError` | Every error the SDK throws. |
| | `VERSION` | This SDK's version. |
| | `DEFAULT_BASE_URL`, `MAX_IDS`, `MAX_RETRY_WAIT_S` | The defaults above. |
| | `Me`, `ShelfBook`, `Goal`, `Book`, `Shelf`, `Scope`, `StoaOptions` | Types. |
| `@stoa/sdk/testing` | `mockFetch`, `TEST_KEY` | See [testing](/guides/errors-and-testing/#testing-without-a-network). |
