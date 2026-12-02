---
title: Show your shelf
description: Read what you're reading now, what you want to read and what you've finished, and put it on your own site.
---

This guide reads your shelf on a server and renders it into a page. Scope: `shelf:read`.

## Read one shelf

```sh
curl "https://stoareads.app/api/v1/me/shelf?shelf=reading" \
  -H "Authorization: Bearer $STOA_API_KEY"
```

```js
import { Stoa } from '@stoa/sdk';

const stoa = new Stoa({ apiKey: process.env.STOA_API_KEY, userAgent: 'my-site/1.0' });
const reading = await stoa.shelf.list({ shelf: 'reading' });
```

Leave `shelf` out to get all three. Books come back in the order Stoa shows them: Reading now, then Want to read in
your own order, then Read with the most recently finished first. Each book is
[a shelf book](/api/reference/shelf/#response).

## Group by shelf

```js
const books = await stoa.shelf.list();
const byShelf = { reading: [], want: [], read: [] };
for (const b of books) byShelf[b.shelf].push(b);
// { reading: [...], want: [...], read: [...] }
```

## Render it

```js
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const html = reading
  .map((b) => `<li><a href="https://stoareads.com/book/${encodeURIComponent(b.id)}">${esc(b.title.split(': ')[0])}</a>
    <span>${esc(b.authors.join(', '))}</span></li>`)
  .join('');
```

Titles and authors are plain text: escape them before they go into HTML, as above.

> [!tip]
> Your shelf changes a few times a week at most. Build the page on a schedule, or cache the answer for an hour,
> rather than calling Stoa on every visit. It keeps you far inside the [limits](/api/getting-started/#limits).

## Covers and buy links

- `cover` is an address on `stoareads.app` for the edition on your shelf.
- `amazonUrl` carries Stoa's Amazon Associates tag. Use it as given. If you show it, add a line such as
  "As an Amazon Associate, Stoa earns from qualifying purchases."

## Rather not write code?

The [`<stoa-shelf>` widget](/guides/embed-your-shelf/) draws your public shelf on any page with one line of HTML,
and needs no key.
