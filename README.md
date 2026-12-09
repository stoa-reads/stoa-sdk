# @stoa/sdk

**Your reading, in your own code.** The Stoa API, a typed JavaScript client and drop-in web components for your shelf, your reading goal and Stoa's catalog of the best nonfiction.

[Docs](https://stoa-reads.github.io/stoa-sdk/) · [Getting started](https://stoa-reads.github.io/stoa-sdk/api/getting-started/) · [Embeds](#embeds-stoaembed) · [Roadmap](docs/roadmap.md) · [stoareads.com](https://stoareads.com)

> Preview. The Stoa developer API is not switched on yet, so calls return 404 until it launches.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/shots/readme-embeds-dark.png">
  <img src="docs/shots/readme-embeds-light.png" alt="Two Stoa widgets on a page: a reading goal at 6 of 24 books, and a row of six books read, each with its cover." width="100%">
</picture>

<sub>Two lines of HTML, no key: `<stoa-goal>` and `<stoa-shelf>` on a demo reader's public page.</sub>

[Stoa](https://stoareads.com) ranks the nonfiction that founders, operators, investors and scientists recommend, and keeps your shelf and your reading goal. This repo lets you take both anywhere:

- **Put what you're reading on your own site**, live, with a web component and no backend.
- **Track your year**: your goal, your pace and the books you finished, in a dashboard of your own.
- **Link your notes to Stoa's book pages**: turn a list of book ids into titles, authors and stoareads.com links.

Small on purpose: no dependencies, types included, Node 18 and up.

## Get a key

Settings › Developer keys › New key. The key is shown once. Keep it on a server; never put it in a web page.

## Use it

```js
import { Stoa } from '@stoa/sdk';

const stoa = new Stoa({ apiKey: process.env.STOA_API_KEY, userAgent: 'my-site/1.0' });
const reading = await stoa.shelf.list({ shelf: 'reading' });
const { target, read } = await stoa.goals.get();
console.log(`${read} of ${target} books this year`);
```

| Method | Scope | Returns |
|---|---|---|
| `me.get()` | any | your reader page handle, address, visibility; the key's scopes |
| `shelf.list({ shelf? })` | `shelf:read` | your books, without ratings or notes |
| `goals.get({ year? })` | `goal:read` | `{ year, target, read }` |
| `books.get(id)`, `books.getMany(ids)` | `catalog:read` | public Stoa books with their stoareads.com page |

Testing: `import { mockFetch, TEST_KEY } from '@stoa/sdk/testing'` answers like the API, with no network or key.
0.1 to 0.2 renames are in [CHANGELOG.md](CHANGELOG.md).

Errors are `StoaError` with `status` and `code` (`invalid_key`, `missing_scope`, `not_found`). A 429 is retried once at most (`retries: 0` turns that off), and never when it asks for a wait over 60 seconds or the key has used its day.

## Embeds (`@stoa/embed`)

Your shelf, your reading goal or one Stoa book on your own page. No key: the widgets read only what anyone can see on
your public Stoa page, so nothing secret ever goes in a web page. A private page shows nothing, and the element takes
no room.

```html
<script type="module" src="https://your-site.example/stoa-embed.js"></script>

<stoa-goal handle="your-handle"></stoa-goal>
<stoa-shelf handle="your-handle" shelf="read" limit="12"></stoa-shelf>
<stoa-book book="deep-work"></stoa-book>
```

- `handle` is yours: the part after `@` in your page's address (`stoareads.com/@your-handle`). Your page must be
  public for the goal and shelf to show. `book` is a Stoa book id, the last part of its page's address.

- `shelf` is `reading`, `want` or `read` (all three when left out). `limit` is 1 to 60, 12 by default.
- Light and dark follow the visitor's system; `theme="light"` or `theme="dark"` fixes one. Restyle with the
  `--stoa-*` custom properties, or `::part(card)`.
- A widget that has nothing to show fires a `stoa-error` event with `{ status, message }`.
- A strict Content-Security-Policy needs `connect-src https://stoareads.app` and
  `img-src https://covers.openlibrary.org https://archive.org https://*.us.archive.org https://books.google.com`.
  The widgets need no inline styles or scripts.

## Privacy by design

- **Read-only.** A key reads the shelf and goal of the person who made it, and Stoa's public catalog. Nothing is ever written.
- **Some things never leave Stoa.** Ratings, notes, Didn't finish, reading progress and Stoa's ranking data are not in the API, even for your own account.
- **The key stays secret.** The SDK refuses to run in a browser or a worker, talks only to `https:` addresses (`http://localhost` is allowed for tests), and never follows a redirect.

Buy links (`amazonUrl`) carry Stoa's Amazon Associates tag: use them as given.

## What's next

Launch on npm, per-key scopes, then Stoa's grades and public lists. Writes and Sign in with Stoa come later, each with its own review. The [roadmap](docs/roadmap.md) has the order; ideas are welcome as [issues](https://github.com/stoa-reads/stoa-sdk/issues).

## Contributing

The SDK, the widgets and the docs are all here. `npm test` runs everything with no network or key, and `npm run docs:serve` previews the docs site from [`docs/`](docs/). See [docs/contributing.md](docs/contributing.md). The website itself lives in [stoa-reads/stoa](https://github.com/stoa-reads/stoa).

## License

Apache-2.0. See LICENSE and NOTICE.
