# @stoa/sdk

Read your Stoa shelf, your reading goal and Stoa's public books from your own code.

> Draft. Lives in the project folder until Seph OKs the `stoa-sdk` repo. The API is off in production until `DEV_API=on`.

## Get a key

Settings › Developer keys › New key. The key is shown once. Keep it on a server; never put it in a web page.

## Use it

```js
import { Stoa } from '@stoa/sdk';

const stoa = new Stoa({ apiKey: process.env.STOA_API_KEY });
const reading = await stoa.shelf({ shelf: 'reading' });
const { target, read } = await stoa.goal();
console.log(`${read} of ${target} books this year`);
```

| Method | Scope | Returns |
|---|---|---|
| `me()` | any | your reader page handle, address, visibility; the key's scopes |
| `shelf({ shelf? })` | `shelf:read` | your books, without ratings or notes |
| `goal({ year? })` | `goal:read` | `{ year, target, read }` |
| `book(id)`, `books(ids)` | `catalog:read` | public Stoa books with their stoareads.com page |

Errors are `StoaError` with `status` and `code` (`invalid_key`, `missing_scope`, `not_found`). A 429 is retried once at most (`retries: 0` turns that off), and never when it asks for a wait over 60 seconds or the key has used its day.

The key is secret. The SDK refuses to run in a browser or a worker, talks only to `https:` addresses (`http://localhost` is allowed for tests), and never follows a redirect.

Buy links (`amazonUrl`) carry Stoa's Amazon Associates tag: use them as given.

## License

Apache-2.0. See LICENSE and NOTICE.

## Embeds (`@stoa/embed`)

Your shelf, your reading goal or one Stoa book on your own page. No key: the widgets read only what anyone can see on
your public Stoa page, so nothing secret ever goes in a web page. A private page shows nothing, and the element takes
no room.

```html
<script type="module" src="https://your-site.example/stoa-embed.js"></script>

<stoa-goal handle="ana-lima"></stoa-goal>
<stoa-shelf handle="ana-lima" shelf="read" limit="12"></stoa-shelf>
<stoa-book book="deep-work"></stoa-book>
```

- `shelf` is `reading`, `want` or `read` (all three when left out). `limit` is 1 to 60, 12 by default.
- Light and dark follow the visitor's system; `theme="light"` or `theme="dark"` fixes one. Restyle with the
  `--stoa-*` custom properties, or `::part(card)`.
- A widget that has nothing to show fires a `stoa-error` event with `{ status, message }`.
- A strict Content-Security-Policy needs `connect-src https://stoareads.app` and
  `img-src https://covers.openlibrary.org https://archive.org https://*.us.archive.org https://books.google.com`.
  The widgets need no inline styles or scripts.
