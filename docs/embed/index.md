---
title: Embeds
description: "@stoa/embed: web components for your public shelf, your goal and any Stoa book. No key, no dependencies."
---

Three custom elements draw Stoa on any web page. They read only what a signed-out visitor can see on your reader
page, through Stoa's [embed data](/api/reference/embeds/), so no secret ever goes into a page.
Start with the [guide](/guides/embed-your-shelf/).

## Elements

| Element | Attributes | Shows |
|---|---|---|
| `<stoa-shelf>` | `handle`, `shelf`, `limit`, `theme` | A reader's books as covers, by shelf. |
| `<stoa-goal>` | `handle`, `theme` | This year's goal and progress. |
| `<stoa-book>` | `book`, `theme` | One Stoa book. `book`, not `id`, since `id` is the element's own. |

| Attribute | Values |
|---|---|
| `handle` | A public reader page's handle. |
| `shelf` | `reading`, `want` or `read`. All three when left out. |
| `limit` | 1 to 60 books a shelf. 12 by default. |
| `book` | A Stoa book id. |
| `theme` | `light` or `dark`. Follows the visitor's setting when left out. |

Changing an attribute redraws the widget.

## Styling

Set these custom properties on the element or any parent:

| Property | Light | Dark |
|---|---|---|
| `--stoa-bg` | `#ffffff` | `#161b26` |
| `--stoa-ink` | `#111a2e` | `#eef0f4` |
| `--stoa-soft` | `#4b5468` | `#a9b0c0` |
| `--stoa-line` | `#dce0e7` | `#2b3243` |
| `--stoa-brand` | `#24429b` | `#9db1ff` |
| `--stoa-wash` | `#eef1f8` | `#1e2432` |
| `--stoa-radius` | `16px` | |
| `--stoa-display` | `'Literata', Georgia, serif` | |
| `--stoa-body` | `'Inter', system-ui, sans-serif` | |

For more, style the card itself with `::part(card)`.

## When there's nothing to show

A private or unknown page, or a book Stoa doesn't have, draws nothing and takes no room. The element fires a
`stoa-error` event so you can show something else:

```js
document.querySelector('stoa-shelf').addEventListener('stoa-error', (e) => {
  console.log(e.detail.status, e.detail.message);
});
```

## Privacy

- Widgets never read a cookie or a key, so they show the public view even to you.
- A page made private stops showing within 5 minutes, as Stoa's edge cache expires.
- Ratings, notes, Did not finish and dates added are never in embed data.
