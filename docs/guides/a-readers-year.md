---
title: A reader's year
description: Your goal, your pace and the books you finished this year, from two calls.
---

Scopes: `goal:read` and `shelf:read`.

## The goal

```js
const goal = await stoa.goals.get(); // this year
// { year: 2026, target: 24, read: 19 }
```

`read` counts books on your Read shelf with a finish date in that year. `target` is `null` when you haven't set a
goal. Ask for last year or next year with `{ year }`; other years answer `400`.

## On pace?

```js
const now = new Date();
const start = Date.UTC(goal.year, 0, 1);
const end = Date.UTC(goal.year + 1, 0, 1);
const share = Math.min(1, Math.max(0, (now - start) / (end - start)));

const expected = goal.target ? Math.round(goal.target * share) : null;
const ahead = expected === null ? null : goal.read - expected;
// ahead > 0: ahead of pace; ahead < 0: behind
```

## The books you finished

```js
const read = await stoa.shelf.list({ shelf: 'read' });
const thisYear = read.filter((b) => b.finishedOn?.startsWith(String(goal.year)));

const byMonth = {};
for (const b of thisYear) (byMonth[b.finishedOn.slice(5, 7)] ??= []).push(b);
// { "01": [...], "02": [...], ... }
```

`finishedOn` is a day (`YYYY-MM-DD`), not a time, so there are no time zones to worry about.

## Favourites

```js
const favourites = thisYear.filter((b) => b.favourite);
```

Ratings are never in the API, even your own. `favourite` is the one signal of how much you liked a book.
