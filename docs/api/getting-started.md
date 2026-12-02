---
title: Getting started
description: Make a key, make your first request, and learn the rules every request follows.
---

> [!preview]
> The API is in preview and answers 404 until it launches. Everything below describes v1 as it will ship.

## Quick start

1. [Make a key](#make-a-key) in Settings.
2. [Make your first request](#your-first-request) with `curl` or the SDK.
3. Read the [guides](/guides/your-shelf/) and the [API reference](/api/reference/me/).
4. Build something, and tell us about it at [hello@stoareads.app](mailto:hello@stoareads.app).

## Make a key

Signed in to Stoa, open **Settings › Developer keys**, name the key and choose **Make a key**.

- **Name it** after what will use it, like "Personal site" or "Reading dashboard", so you can tell keys apart later.
- **Scopes.** A key reads only what its scopes allow. Keys made in Settings have all three today; picking scopes per
  key is [on the roadmap](/roadmap/). See [Keys and scopes](/api/keys-and-scopes/).
- **Copy it now.** The key (`stoa_sk_` and 32 characters) is shown once. Stoa keeps only a hash of it, so it can't
  show it again. Lost a key? Revoke it and make a new one.

Making a key asks you to have signed in within the last 10 minutes. You can have up to 5 live keys.

> [!warning]
> A key reads your whole shelf, even when your reader page is private. Keep it in an environment variable on a
> server you trust. Never put it in a web page, a mobile app or a public repository.

## Your first request

Every request sends the key as a Bearer token. `/me` works with any key, so it's the call to check one with.

```sh
curl https://stoareads.app/api/v1/me \
  -H "Authorization: Bearer $STOA_API_KEY"
```

```json
{
  "reader": { "handle": "ana-lima", "public": true, "url": "https://stoareads.com/@ana-lima" },
  "key": { "id": "k7Qm2xTa9P", "name": "Personal site", "scopes": ["catalog:read", "shelf:read", "goal:read"] }
}
```

The same call with [the SDK](/sdk/getting-started/):

```js
import { Stoa } from '@stoa/sdk';

const stoa = new Stoa({ apiKey: process.env.STOA_API_KEY, userAgent: 'my-site/1.0' });
const me = await stoa.me.get();
console.log(me.reader.url);
```

## How the API works

| | |
|---|---|
| Base address | `https://stoareads.app/api/v1` |
| Format | JSON. Every answer carries `x-stoa-api: v1`. |
| Methods | `GET` and `HEAD` only. The API is read-only. |
| Auth | `Authorization: Bearer stoa_sk_...` on every request. Cookies are ignored. |
| Caching | `cache-control: private, no-store`. Cache on your side if you need to. |
| Browsers | Not served. v1 sends no CORS headers, so a page can't call it with a key. Use [embeds](/embed/) for pages. |
| Redirects | None. A redirect means something is wrong: don't follow it with your key. |

## Responses and errors

Errors are JSON with a human-readable `error` and, where your code can act on it, a `code`.

{{errors}}

## Limits

| Limit | Per |
|---|---|
| 60 requests a minute | key |
| 2,000 requests a day (rolling 24 hours) | key |
| 20 wrong keys every 10 minutes | address |

Over a limit, the API answers `429`. Wait a minute before trying again; the day limit frees up as the oldest
requests pass 24 hours. Stoa doesn't send `Retry-After` yet; the SDK retries once after a second and then gives up,
so a loop can't burn through your day. Need more? Write to [hello@stoareads.app](mailto:hello@stoareads.app) with
what you're building.

## Important notes

- **It's your data.** A key reads one reader: the one who made it. There is no way to read another member's shelf
  through a key. Public reader pages are available to [embeds](/api/reference/embeds/) instead.
- **What never leaves.** Ratings, notes, Did not finish books, reading progress, start dates, and Stoa's grades,
  scores and ranking signals. These are not in the API at any scope.
- **Buy links.** `amazonUrl` carries Stoa's Amazon Associates tag. Use it as given, or leave it out.
- **Preview.** v1 may still change before launch. Changes will be listed in the [changelog](/sdk/changelog/).
- **Erasing your account** revokes its keys at once.

## Getting help

Write to [hello@stoareads.app](mailto:hello@stoareads.app), or open an issue on
[GitHub](https://github.com/stoa-reads/stoa-sdk/issues) for anything about the SDK, the widgets or these docs.
Never paste a key into an issue or an email.
