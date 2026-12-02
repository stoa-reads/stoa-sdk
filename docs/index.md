---
title: Stoa for developers
description: Build with your Stoa shelf, your reading goal and Stoa's catalog of the best nonfiction.
---

Stoa keeps the best nonfiction for people who build things, and keeps your shelf and your reading goal. The Stoa API
lets you use both from your own code: put what you're reading on your personal site, track your goal in a dashboard,
or link your notes to Stoa's book pages.

> [!preview]
> The developer API is in preview and not switched on yet. Until it launches, every call answers 404. These docs
> describe v1 as it will ship.

## What you can build

| | |
|---|---|
| **Your shelf, anywhere** | Show Reading now, Want to read and Read on your own site. [Guide](/guides/your-shelf/) |
| **A reader's year** | Your goal, your pace and the books you finished this year. [Guide](/guides/a-readers-year/) |
| **Links into Stoa** | Turn a list of book ids into titles, authors and Stoa pages. [Guide](/guides/linking-by-id/) |
| **Widgets, no code** | Drop `<stoa-shelf>` or `<stoa-goal>` into any page. No key needed. [Guide](/guides/embed-your-shelf/) |

## Three ways in

1. **The HTTP API.** JSON over HTTPS at `https://stoareads.app/api/v1`, with a personal key.
   Start with [Getting started](/api/getting-started/).
2. **The JavaScript SDK.** `@stoa/sdk` wraps the API with types, errors and retries, for Node and other servers.
   Start with [the SDK](/sdk/).
3. **Embeds.** `@stoa/embed` web components draw your public shelf, goal or a book on any page, with no key.
   Start with [Embeds](/embed/).

## Ground rules

- **Your data, read-only.** A key reads the shelf and goal of the person who made it, and Stoa's public catalog.
  Nothing else, and nothing is ever written.
- **Some things never leave Stoa.** Ratings, notes, Did not finish, reading progress and Stoa's ranking data are not
  in the API, even for your own account.
- **Keys are secrets.** Keep them on a server. The API won't answer a browser that sends one.

## Source

The SDK, the widgets and these docs are open source in
[stoa-reads/stoa-sdk](https://github.com/stoa-reads/stoa-sdk) under Apache-2.0. Found a mistake?
Every page has an edit link, and [Contributing](/contributing/) says how changes land.
