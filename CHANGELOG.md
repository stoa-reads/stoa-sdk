# Changelog

## 0.2.0 (preview)

Resources, modelled on the API reference: one per part of the API.

| 0.1 | 0.2 |
|---|---|
| `stoa.me()` | `stoa.me.get()` |
| `stoa.shelf({ shelf })` | `stoa.shelf.list({ shelf })` |
| `stoa.goal({ year })` | `stoa.goals.get({ year })` |
| `stoa.book(id)` | `stoa.books.get(id)` |
| `stoa.books(ids)` | `stoa.books.getMany(ids)` |

- New: `userAgent` option, sent with the SDK's version so problems can be traced to your app.
- New: `@stoa/sdk/testing` with `mockFetch` and `TEST_KEY`, for tests without a network or a key.
- New: `books.getMany` drops repeated ids and refuses more than 50 (`too_many_ids`) or anything but a list of strings (`bad_ids`) before calling Stoa.
- New: the client and its resources are frozen.
- New: developer docs, built from `docs/` for GitHub Pages.

## 0.1.0 (preview)

- `@stoa/sdk`: `me`, `shelf`, `goal`, `book`, `books`; `StoaError`; one retry on 429.
- `@stoa/embed`: `<stoa-shelf>`, `<stoa-goal>`, `<stoa-book>`.
