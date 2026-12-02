---
title: Link to Stoa by id
description: Every Stoa book has a stable id. Use it to fetch a book's details and link to its page.
---

Scope: `catalog:read`.

## Book ids

A Stoa book id is lowercase letters, digits and dashes, and it's the last part of the book's address:

| Page | Id |
|---|---|
| `stoareads.com/book/deep-work-newport` | `deep-work-newport` |
| `stoareads.com/book/poor-charlies-almanack` | `poor-charlies-almanack` |

Ids don't change once a book is on Stoa. Store them in your notes, your database or your posts, and link with
`https://stoareads.com/book/<id>`.

## One book

```js
const book = await stoa.books.get('deep-work-newport');
// { id, title, authors, year, url }
```

An id Stoa doesn't know answers `404` with `code: "not_found"`.

## Many books in one request

```js
const books = await stoa.books.getMany(['deep-work-newport', 'poor-charlies-almanack', 'no-such-book']);
// two books: unknown ids are left out rather than failing the request
```

Up to 50 ids a request. The SDK removes repeats and refuses more than 50 before it calls Stoa, so a long list
costs you nothing until you split it:

```js
const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

const all = [];
for (const ids of chunks(myIds, 50)) all.push(...(await stoa.books.getMany(ids)));
```

## From your shelf to the catalog

Shelf books use the same ids, so a book on your shelf links straight to its Stoa page:

```js
const [current] = await stoa.shelf.list({ shelf: 'reading' });
const page = `https://stoareads.com/book/${current.id}`;
```
