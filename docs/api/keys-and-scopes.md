---
title: Keys and scopes
description: What a key can read, how to give it only what it needs, and how to revoke one.
---

## Scopes

A key reads only what its scopes allow. Asking for a route outside them answers `403` with `code: "missing_scope"`.
`/me` works with any scope.

{{scopes}}

Keys made in Settings have all three scopes today. Choosing scopes per key in Settings is
[on the roadmap](/roadmap/); until then, give each project its own key so you can revoke one without touching the
others.

## Keys

| | |
|---|---|
| Shape | `stoa_sk_` followed by 32 letters and digits |
| Where | Settings › Developer keys on stoareads.com |
| How many | Up to 5 live keys per reader |
| Shown | Once, when you make it. Stoa keeps only a SHA-256 hash and the first characters, so Settings can tell keys apart. |
| Expiry | None. A key works until you revoke it. |
| Last used | Settings shows when each key was last used (updated at most once an hour). |

## Revoking a key

Settings › Developer keys › **Revoke**, then **Revoke now**. It stops working on the next request. Revoke any key you think may have
leaked, then make a new one: there's no cost to doing it often.

## Keeping keys safe

- Keep keys in environment variables or a secrets manager, never in code or a repository.
- Use keys only on a server. The SDK refuses to run in a browser or a web worker, and the API sends no CORS headers,
  so a page that tries fails on its own.
- Don't put a key in a URL. The API reads it only from the `Authorization` header.
- For anything on a web page, use [embeds](/embed/). They read only public data and need no key.
