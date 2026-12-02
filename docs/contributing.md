---
title: Contributing
description: How these docs are built, how to change them, and how changes land.
---

The SDK, the widgets and these docs live in [stoa-reads/stoa-sdk](https://github.com/stoa-reads/stoa-sdk).
Every page has an **Edit this page on GitHub** link.

## Run the docs locally

```sh
npm run docs:serve
# Built 20 pages into _site
# Serving on http://localhost:4321/
```

There's nothing to install. `scripts/build-docs.mjs` turns `docs/` into a static site with no dependencies.

## Where things are

| Path | What |
|---|---|
| `docs/nav.json` | The sidebar, in order. A page not listed here isn't built. |
| `docs/**/*.md` | Pages. Front matter holds `title` and `description`. |
| `docs/reference/api-v1.json` | The API reference. Every reference page is drawn from it, and the tests check it against the SDK. |
| `CHANGELOG.md` | The changelog page. |
| `docs/assets/` | Styles, script, fonts and icon. |

## Writing

- Pages use a strict subset of Markdown: headings, paragraphs, lists, tables, fenced code (with an optional
  `title="..."`), links, `code`, **bold** and *italic*. A callout is a quote that starts with `[!note]`, `[!tip]`,
  `[!warning]`, `[!important]` or `[!preview]`.
- Link from the site root, like `/api/getting-started/`. The build makes links relative.
- Short sentences, plain words. Say what the reader can do, then how.
- Examples never contain a real key. The tests fail on anything shaped like one.

## How changes land

Open a pull request. CI runs the tests, builds the docs and checks every internal link. A change to the API
reference needs the matching change in the API itself first.
