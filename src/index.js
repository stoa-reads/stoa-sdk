// @stoa/sdk: a small client for Stoa's read-only developer API (v1). No dependencies.
// Keys are secret: use this on a server, never in a browser. Embeds use public data instead (@stoa/embed).
//
//   const stoa = new Stoa({ apiKey, userAgent: 'my-app/1.0' });
//   stoa.me.get()                     who the key belongs to, and its scopes
//   stoa.shelf.list({ shelf })        your books (shelf:read)
//   stoa.goals.get({ year })          your reading goal (goal:read)
//   stoa.books.get(id)                one public Stoa book (catalog:read)
//   stoa.books.getMany(ids)           up to 50 of them in one request
//
// Docs: https://stoa-reads.github.io/stoa-sdk/ (source in docs/).

export const DEFAULT_BASE_URL = 'https://stoareads.app/api/v1';

/** This package's version, sent in the user-agent so a problem can be traced to an SDK release. */
export const VERSION = '0.2.0';

/** The longest a 429 retry waits; a longer Retry-After (or the day limit) is thrown at once (Forge on #1). */
export const MAX_RETRY_WAIT_S = 60;

/** The most books one `books.getMany` call asks for: the API's own limit. */
export const MAX_IDS = 50;

const inBrowser = () =>
  (typeof globalThis.window !== 'undefined' && typeof globalThis.document !== 'undefined') ||
  typeof globalThis.WorkerGlobalScope !== 'undefined' ||
  typeof globalThis.importScripts === 'function';

/** https only, so the key never travels in the clear; http is allowed for localhost tests. */
function checkBase(baseUrl) {
  let u;
  try {
    u = new URL(baseUrl);
  } catch {
    throw new StoaError('baseUrl must be a full https:// address', { status: 0, code: 'bad_base_url' });
  }
  const local = u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1');
  if (u.protocol !== 'https:' && !local) throw new StoaError('baseUrl must be https://', { status: 0, code: 'bad_base_url' });
  return u.href.replace(/\/+$/, '');
}

/** "my-app/1.0" or similar: printable ASCII and no line breaks, so it can never add a header of its own. */
function checkUserAgent(userAgent) {
  if (userAgent === undefined || userAgent === null || userAgent === '') return `stoa-sdk/${VERSION}`;
  if (typeof userAgent !== 'string' || !/^[\x20-\x7e]{1,100}$/.test(userAgent))
    throw new StoaError('userAgent must be up to 100 printable characters, like "my-app/1.0"', { status: 0, code: 'bad_user_agent' });
  return `${userAgent} stoa-sdk/${VERSION}`;
}

export class StoaError extends Error {
  constructor(message, { status, code = null, retryAfter = null } = {}) {
    super(message);
    this.name = 'StoaError';
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export class Stoa {
  /** @param {{ apiKey: string, baseUrl?: string, fetch?: typeof fetch, retries?: 0 | 1, userAgent?: string }} options */
  constructor({ apiKey, baseUrl = DEFAULT_BASE_URL, fetch: fetchImpl = globalThis.fetch, retries = 1, userAgent } = {}) {
    if (typeof apiKey !== 'string' || !apiKey.startsWith('stoa_sk_')) throw new StoaError('Pass your Stoa API key (stoa_sk_...)', { status: 0, code: 'no_key' });
    if (inBrowser())
      throw new StoaError('Stoa API keys are secret: use @stoa/sdk on a server, not in a browser', { status: 0, code: 'browser' });
    this.#key = apiKey;
    this.#base = checkBase(baseUrl);
    this.#fetch = fetchImpl;
    this.#retries = retries ? 1 : 0; // At most one retry, so a loop can't spend the key's limits.
    this.#agent = checkUserAgent(userAgent);

    const get = (path, query) => this.#get(path, query);
    // One resource per part of the API, grouped the way the API reference groups them.
    this.me = Object.freeze({
      /** Your reader page: handle, address and whether it's public, plus this key's scopes. */
      get: () => get('/me'),
    });
    this.shelf = Object.freeze({
      /** Your books, optionally one shelf: 'want' | 'reading' | 'read'. Never Didn't finish, ratings or notes. */
      list: async ({ shelf } = {}) => (await get('/me/shelf', { shelf })).books,
    });
    this.goals = Object.freeze({
      /** Your goal for a year (this year by default) and how many Read books you finished that year. */
      get: async ({ year } = {}) => (await get('/me/goal', { year })).goal,
    });
    this.books = Object.freeze({
      /** One public Stoa book by its id, as on stoareads.com/book/<id>. */
      get: async (id) => (await get(`/books/${encodeURIComponent(id)}`)).book,
      /** Up to 50 public Stoa books in one request; unknown ids are left out. */
      getMany: async (ids) => {
        if (typeof ids === 'string' || typeof ids?.[Symbol.iterator] !== 'function')
          throw new StoaError('Pass a list of book ids', { status: 0, code: 'bad_ids' });
        const list = [...new Set(ids)];
        if (list.some((id) => typeof id !== 'string')) throw new StoaError('Book ids are strings', { status: 0, code: 'bad_ids' });
        if (!list.length) return [];
        if (list.length > MAX_IDS) throw new StoaError(`At most ${MAX_IDS} books at a time`, { status: 0, code: 'too_many_ids' });
        return (await get('/books', { ids: list.join(',') })).books;
      },
    });
    Object.freeze(this);
  }

  #key;
  #base;
  #fetch;
  #retries;
  #agent;

  async #get(path, query = {}) {
    const url = new URL(this.#base + path);
    for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    for (let attempt = 0; ; attempt++) {
      const res = await this.#fetch(url, {
        headers: { authorization: `Bearer ${this.#key}`, accept: 'application/json', 'user-agent': this.#agent },
        redirect: 'error', // v1 never redirects; never carry the key to another address.
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) return body;
      const retryAfter = Number(res.headers.get('retry-after')) || null;
      const wait = retryAfter ?? 1;
      const dayCap = /today/i.test(body.error || '');
      if (res.status === 429 && attempt < this.#retries && wait <= MAX_RETRY_WAIT_S && !dayCap) {
        await new Promise((r) => setTimeout(r, wait * 1000));
        continue;
      }
      throw new StoaError(body.error || `Stoa answered ${res.status}`, { status: res.status, code: body.code ?? null, retryAfter });
    }
  }
}
