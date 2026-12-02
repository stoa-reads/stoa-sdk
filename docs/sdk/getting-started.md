---
title: Getting started with the SDK
description: Install @stoa/sdk, add your key and make your first call.
---

## Install

The SDK isn't on npm yet. Install it from GitHub:

```sh
npm install github:stoa-reads/stoa-sdk
```

It has no dependencies and needs Node 18 or later.

## Add your key

[Make a key](/api/getting-started/#make-a-key) in Settings and put it in your server's environment, never in code:

```sh title=".env (keep it out of git)"
STOA_API_KEY=stoa_sk_...
```

## Make a call

```js
import { Stoa } from '@stoa/sdk';

const stoa = new Stoa({
  apiKey: process.env.STOA_API_KEY,
  userAgent: 'my-site/1.0',
});

const { reader, key } = await stoa.me.get();
console.log(`${key.name} reads ${reader.url} with ${key.scopes.join(', ')}`);
```

`userAgent` names your app in Stoa's logs, so a problem can be traced to it. The SDK adds its own version after it.

## TypeScript

Types come with the package:

```ts
import { Stoa, type ShelfBook, type Goal } from '@stoa/sdk';

const stoa = new Stoa({ apiKey: process.env.STOA_API_KEY! });
const books: ShelfBook[] = await stoa.shelf.list({ shelf: 'read' });
```

## Next

- The guides walk through whole tasks: [show your shelf](/guides/your-shelf/), [a reader's year](/guides/a-readers-year/)
  and [linking by id](/guides/linking-by-id/).
- [Client and options](/sdk/client/) lists every option and method.
