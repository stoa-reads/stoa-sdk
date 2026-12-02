---
title: Embed your shelf
description: Put your shelf, your goal or one book on any web page with one line of HTML. No key, no server.
---

The [`@stoa/embed`](/embed/) widgets read only what anyone can see on your public reader page, so they need no
key and are safe on any page.

## Before you start

Your reader page must be public: Settings › Your reading page › **Public**. A private page shows nothing in a
widget, and the widget takes no room.

Your handle is the part after `@` in your page's address: `stoareads.com/@ana-lima` is `ana-lima`.

## Add the script

Host `stoa-embed.js` from [the repository](https://github.com/stoa-reads/stoa-sdk/tree/main/embed) alongside your
site, then load it once per page:

```html
<script type="module" src="/stoa-embed.js"></script>
```

## Add a widget

```html
<!-- What you're reading now -->
<stoa-shelf handle="ana-lima" shelf="reading"></stoa-shelf>

<!-- This year's goal and progress -->
<stoa-goal handle="ana-lima"></stoa-goal>

<!-- One book, by its Stoa id -->
<stoa-book book="deep-work-newport"></stoa-book>
```

`<stoa-shelf>` takes `shelf` (`reading`, `want` or `read`; all three when left out) and `limit` (1 to 60, 12 by
default).

## Make it yours

Widgets follow the visitor's light or dark setting. `theme="light"` or `theme="dark"` fixes one. Restyle them with
CSS custom properties:

```css
stoa-shelf, stoa-goal, stoa-book {
  --stoa-brand: #0b6e4f;
  --stoa-radius: 8px;
  --stoa-body: 'IBM Plex Sans', system-ui, sans-serif;
}
```

All properties are listed in [Embeds](/embed/#styling).

## Content-Security-Policy

If your site sets one, allow Stoa's data and the cover hosts:

```text
connect-src https://stoareads.app;
img-src https://covers.openlibrary.org https://archive.org https://*.us.archive.org https://books.google.com;
```

The widgets use no inline scripts or styles.
