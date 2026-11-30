// @stoa/sdk: a small client for Stoa's read-only developer API (v1). No dependencies.
// Keys are secret: use this on a server, never in a browser. Embeds use public data instead (@stoa/embed).

export const DEFAULT_BASE_URL = 'https://stoareads.app/api/v1';

/** The longest a 429 retry waits; a longer Retry-After (or the day limit) is thrown at once (Forge on #1). */
export const MAX_RETRY_WAIT_S = 60;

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
  /** @param {{ apiKey: string, baseUrl?: string, fetch?: typeof fetch, retries?: 0 | 1 }} options */
  constructor({ apiKey, baseUrl = DEFAULT_BASE_URL, fetch: fetchImpl = globalThis.fetch, retries = 1 } = {}) {
    if (typeof apiKey !== 'string' || !apiKey.startsWith('stoa_sk_')) throw new StoaError('Pass your Stoa API key (stoa_sk_...)', { status: 0, code: 'no_key' });
    if (inBrowser())
      throw new StoaError('Stoa API keys are secret: use @stoa/sdk on a server, not in a browser', { status: 0, code: 'browser' });
    this.#key = apiKey;
    this.#base = checkBase(baseUrl);
    this.#fetch = fetchImpl;
    this.#retries = retries ? 1 : 0; // At most one retry, so a loop can't spend the key's limits.
  }

  #key;
  #base;
  #fetch;
  #retries;

  async #get(path, query = {}) {
    const url = new URL(this.#base + path);
    for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    for (let attempt = 0; ; attempt++) {
      const res = await this.#fetch(url, {
        headers: { authorization: `Bearer ${this.#key}`, accept: 'application/json' },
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

  /** Your reader page: handle, address and whether it's public, plus this key's scopes. */
  me() {
    return this.#get('/me');
  }

  /** Your books, optionally one shelf: 'want' | 'reading' | 'read'. Never Did not finish, ratings or notes. */
  async shelf({ shelf } = {}) {
    return (await this.#get('/me/shelf', { shelf })).books;
  }

  /** Your goal for a year (this year by default) and how many Read books you finished that year. */
  async goal({ year } = {}) {
    return (await this.#get('/me/goal', { year })).goal;
  }

  /** One public Stoa book by its id, as on stoareads.com/book/<id>. */
  async book(id) {
    return (await this.#get(`/books/${encodeURIComponent(id)}`)).book;
  }

  /** Up to 50 public Stoa books; unknown ids are left out. */
  async books(ids) {
    return (await this.#get('/books', { ids: [...ids].join(',') })).books;
  }
}
