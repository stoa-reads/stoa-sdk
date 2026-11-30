// @stoa/embed: Stoa pieces for your own web page, as three custom elements. No key, no cookie, no dependencies.
//
//   <stoa-shelf handle="ana-lima" shelf="read" limit="12"></stoa-shelf>   a reader's books, as covers
//   <stoa-goal handle="ana-lima"></stoa-goal>                             this year's reading goal and progress
//   <stoa-book book="deep-work-newport"></stoa-book>                      one Stoa book (book=, since id= is the element's own)
//
// They read Stoa's public embed data (GET /api/embed/...), the same as a signed-out visitor sees on the reader's
// page, so a private page shows nothing. Every value from Stoa is set as text, never as HTML, and only https links
// and images are used. Optional: base="https://..." (tests), theme="light|dark" (default: follow the page's system).

export const DEFAULT_BASE = 'https://stoareads.app';
const SHELF_NAMES = { reading: 'Reading now', want: 'Want to read', read: 'Read' };
const MAX_LIMIT = 60;

/** An https address, or null: data from the server never becomes a javascript: or http: link (localhost for tests). */
export function safeUrl(value) {
  try {
    const u = new URL(String(value));
    const local = u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1');
    return u.protocol === 'https:' || local ? u.href : null;
  } catch {
    return null;
  }
}

/** The base address an element reads from: https only (localhost for tests), without a trailing slash. */
export function baseOf(el) {
  const given = el.getAttribute('base');
  return (given && safeUrl(given)?.replace(/\/+$/, '')) || DEFAULT_BASE;
}

/** "1 of 24 books" style text for a goal; null target means no goal is set. */
export function goalText(goal) {
  if (!goal) return '';
  const books = (n) => `${n} ${n === 1 ? 'book' : 'books'}`;
  if (goal.target == null) return `${books(goal.read)} read in ${goal.year}`;
  return `${goal.read} of ${books(goal.target)}`;
}

/** The title before its subtitle: "Poor Charlie’s Almanack", never "Poor Charlie’s Almanack: The Essential…". */
export const shortTitle = (t = '') => String(t).split(/:\s/)[0].trim().replace(/'/g, '’');

const SUFFIX = /^(jr\.?|sr\.?|ii|iii|iv|phd|md)$/i;
/** An author's surname, for a typeset cover: "Robert A. Caro" -> "Caro", "Martin Luther King Jr." -> "King". */
export function surname(name = '') {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  while (words.length > 1 && SUFFIX.test(words.at(-1).replace(/,$/, ''))) words.pop();
  return (words.at(-1) || '').replace(/,$/, '');
}

/** A byline that fits one line under a cover: initials and surname once it's long ("C. T. Munger"). */
export function shortAuthor(name = '', max = 13) {
  const n = String(name).trim();
  if (n.length <= max) return n;
  const last = surname(n);
  const firsts = n.slice(0, n.lastIndexOf(last)).trim().split(/\s+/).filter((w) => w && !SUFFIX.test(w));
  return [...firsts.map((w) => `${w[0].toUpperCase()}.`), last].join(' ');
}

/** 0 to 1, for the progress bar. */
export const goalShare = (goal) => (goal?.target ? Math.min(1, Math.max(0, goal.read / goal.target)) : 0);

// One request per address, shared by every element on the page that needs it (a shelf and a goal for one reader).
const pending = new Map();
export function load(url, fetchImpl = globalThis.fetch) {
  if (!pending.has(url)) {
    const p = fetchImpl(url, { credentials: 'omit', redirect: 'error', headers: { accept: 'application/json' } }).then(
      async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw Object.assign(new Error(body.error || `Stoa answered ${res.status}`), { status: res.status });
        return body;
      },
    );
    // A failure is not kept, so a later element can try again.
    p.catch(() => pending.delete(url));
    pending.set(url, p);
  }
  return pending.get(url);
}
export const forget = () => pending.clear();

const CSS = `
:host {
  /* The host page's inherited text styles (letter-spacing, text-transform, line-height...) stop at the card. */
  all: initial;
  --stoa-bg: #ffffff;
  --stoa-ink: #111a2e;
  --stoa-soft: #4b5468;
  --stoa-line: #dce0e7;
  --stoa-brand: #24429b;
  --stoa-wash: #eef1f8;
  --stoa-radius: 16px;
  --stoa-display: 'Literata', Georgia, 'Times New Roman', serif;
  --stoa-body: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif;
  display: block;
  max-width: 100%;
  color: var(--stoa-ink);
  font: 400 15px/1.4 var(--stoa-body);
}
@media (prefers-color-scheme: dark) {
  :host(:not([theme='light'])) {
    --stoa-bg: #161b26;
    --stoa-ink: #eef0f4;
    --stoa-soft: #a9b0c0;
    --stoa-line: #2b3243;
    --stoa-brand: #9db1ff;
    --stoa-wash: #1e2432;
  }
}
:host([theme='dark']) {
  --stoa-bg: #161b26;
  --stoa-ink: #eef0f4;
  --stoa-soft: #a9b0c0;
  --stoa-line: #2b3243;
  --stoa-brand: #9db1ff;
  --stoa-wash: #1e2432;
}
:host([hidden]) { display: none; }
* { box-sizing: border-box; }
.card {
  background: var(--stoa-bg);
  border: 1px solid var(--stoa-line);
  border-radius: var(--stoa-radius);
  padding: 16px;
  min-width: 0;
}
.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin: 0 0 12px;
}
h2 {
  margin: 0;
  font: 600 18px/1.25 var(--stoa-display);
  letter-spacing: -0.01em;
  min-width: 0;
  overflow-wrap: anywhere;
}
a { color: var(--stoa-brand); text-decoration: none; }
a:hover { text-decoration: underline; }
a:focus-visible { outline: 2px solid var(--stoa-brand); outline-offset: 2px; border-radius: 4px; }
.meta { color: var(--stoa-soft); font-size: 13px; }
.grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
  gap: 14px 12px;
}
.book { min-width: 0; container-type: inline-size; }
.book a { color: inherit; display: block; }
.cover {
  aspect-ratio: 2 / 3;
  width: 100%;
  border-radius: 6px;
  overflow: hidden;
  background: var(--stoa-wash);
  box-shadow: 0 0 0 1px var(--stoa-line);
  display: grid;
  place-items: center;
}
.cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.cover.typeset {
  --cloth: #22304f;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  color: #f4f1e8;
  text-align: left;
  box-shadow: none;
  background:
    linear-gradient(90deg, rgb(0 0 0 / 0.18) 0 5%, rgb(255 255 255 / 0.07) 5% 6%, transparent 6%),
    linear-gradient(to bottom, transparent 0 78%, rgb(0 0 0 / 0.08) 78% 79%, transparent 79%),
    var(--cloth);
}
.cover.typeset[data-p='1'] { --cloth: #5a2630; }
.cover.typeset[data-p='2'] { --cloth: #1f4a3d; }
.cover.typeset[data-p='3'] { --cloth: #3b2f57; }
.cover.typeset[data-p='4'] { --cloth: #2a2c33; }
.tt {
  margin: 14cqi 10cqi 0 12cqi;
  font: 500 clamp(9px, 12cqi, 22px) / 1.12 var(--stoa-display);
  letter-spacing: -0.01em;
  hyphens: auto;
  -webkit-hyphens: auto;
  overflow-wrap: normal;
  text-wrap: balance;
  /* At most five lines, clipped, never cut with dots (Juno on stoa-sdk #2). */
  max-height: calc(5 * 1.12em);
  overflow: hidden;
}
.rule { margin: 7cqi 10cqi 0 12cqi; width: 28cqi; height: 1px; background: currentColor; opacity: 0.55; }
.ta {
  margin: 5cqi 10cqi 0 12cqi;
  font: 500 clamp(7px, 7.5cqi, 12px) / 1.25 var(--stoa-body);
  opacity: 0.78;
  white-space: nowrap;
  overflow: hidden;
}
.group { margin: 0 0 16px; }
.group:last-of-type { margin-bottom: 0; }
h3 {
  margin: 0 0 10px;
  font: 600 13px/1.3 var(--stoa-body);
  color: var(--stoa-soft);
  display: flex;
  gap: 6px;
}
h3 .n { font-weight: 400; }
.title {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.3;
  font-weight: 500;
  /* Two lines, cut at the line break, so at a whole word and with no dots (Juno on stoa-sdk #2). */
  max-height: calc(2 * 1.3em);
  overflow: hidden;
  overflow-wrap: break-word;
}
/* A narrow cover column (phones) gets a third line, so a short title shows whole (Juno on stoa-sdk #2). */
@container (max-width: 119px) {
  .title { max-height: calc(3 * 1.3em); }
}
.by {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--stoa-soft);
  white-space: nowrap;
  overflow: hidden;
}
.book-card .by { white-space: normal; }
.bar {
  height: 8px;
  border-radius: 999px;
  background: var(--stoa-wash);
  box-shadow: inset 0 0 0 1px var(--stoa-line);
  overflow: hidden;
  margin: 10px 0 8px;
}
.bar span { display: block; height: 100%; background: var(--stoa-brand); border-radius: inherit; }
.big { font: 600 28px/1.1 var(--stoa-display); letter-spacing: -0.02em; margin: 0; }
.foot {
  margin: 12px 0 0;
  font-size: 12px;
  color: var(--stoa-soft);
  display: flex;
  justify-content: space-between;
  gap: 12px;
}
.empty { color: var(--stoa-soft); margin: 0; }
.book-card { display: flex; gap: 14px; align-items: flex-start; }
.book-card .cover { width: 72px; flex: none; }
.book-card h2 { font-size: 17px; }
${Array.from({ length: 51 }, (_, i) => `.bar span[data-w="${i * 2}"] { width: ${i * 2}%; }`).join('\n')}
`;

const el = (tag, attrs = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) node.setAttribute(k, v === true ? '' : String(v));
  for (const kid of kids.flat()) if (kid != null && kid !== false) node.append(kid);
  return node;
};

/** A link that opens on Stoa, or plain text when the address isn't https. */
const link = (href, ...kids) => {
  const safe = safeUrl(href);
  return safe ? el('a', { href: safe, target: '_blank', rel: 'noopener noreferrer' }, ...kids) : el('span', {}, ...kids);
};

/** The goal bar's fill, in 2% steps set by a class rule, so no inline style is needed under a strict CSP. */
export const fill = (share) => el('span', { 'data-w': Math.round(Math.max(0, Math.min(1, Number(share) || 0)) * 50) * 2 });

const stoaFoot = (href, left = '') => el('p', { class: 'foot' }, el('span', {}, left), link(href, 'See on StoaReads'));

/** Which of five cloths a typeset cover takes, from its title, so a book is one colour wherever it shows. */
const pigment = (t = '') => [...String(t)].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7) % 5;

/** Stoa's typeset cover: the short title, a hairline, the author's surname (Juno on stoa-sdk #2). */
function typeset(box, book) {
  box.classList.add('typeset');
  box.setAttribute('data-p', String(pigment(book.title)));
  const who = surname((book.authors || [])[0]);
  box.replaceChildren(el('span', { class: 'tt' }, shortTitle(book.title)), el('span', { class: 'rule' }), who ? el('span', { class: 'ta' }, who) : null);
}

/** A cover from Stoa's data, or the typeset cover when there is none or it fails to load. */
function cover(book) {
  const box = el('div', { class: 'cover', 'aria-hidden': 'true' });
  const src = safeUrl(book.cover);
  if (!src) {
    typeset(box, book);
    return box;
  }
  const img = el('img', { src, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
  img.addEventListener('error', () => typeset(box, book), { once: true });
  box.append(img);
  return box;
}

let sheet = null;
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;

class StoaElement extends Base {
  connectedCallback() {
    if (!this.shadowRoot) {
      const root = this.attachShadow({ mode: 'open' });
      // A constructed sheet where the browser has one, so a page whose CSP forbids inline styles still draws the card.
      if (root.adoptedStyleSheets && typeof CSSStyleSheet === 'function' && 'replaceSync' in CSSStyleSheet.prototype) {
        sheet ??= new CSSStyleSheet();
        if (!sheet.cssRules.length) sheet.replaceSync(CSS);
        root.adoptedStyleSheets = [sheet];
      } else root.append(el('style', {}, CSS));
      root.append(el('div', { part: 'card', class: 'card' }));
    }
    this.#run();
  }
  attributeChangedCallback() {
    if (this.shadowRoot) this.#run();
  }
  get card() {
    return this.shadowRoot.querySelector('.card');
  }
  /** A byline takes initials and surname only when the full name won't fit its line, and again on resize. */
  #fit() {
    const fit = () => {
      for (const by of this.card.querySelectorAll('.by[data-short]')) {
        by.textContent = by.dataset.full ?? by.textContent;
        by.dataset.full = by.textContent;
        if (by.scrollWidth > by.clientWidth + 1) by.textContent = by.dataset.short;
      }
    };
    fit();
    if (!this._sizes && typeof ResizeObserver === 'function') {
      this._sizes = new ResizeObserver(() => requestAnimationFrame(fit));
      this._sizes.observe(this.card);
    }
  }
  async #run() {
    const ticket = (this._ticket = (this._ticket || 0) + 1);
    this.card.setAttribute('aria-busy', 'true');
    try {
      const data = await load(this.dataUrl());
      if (ticket !== this._ticket) return;
      this.card.replaceChildren(...this.draw(data));
      this.#fit();
      this.hidden = false;
    } catch (err) {
      if (ticket !== this._ticket) return;
      // Nothing public to show (a private page, a wrong handle): the element takes no room on the page.
      this.card.replaceChildren();
      this.hidden = true;
      this.dispatchEvent(new CustomEvent('stoa-error', { detail: { status: err.status ?? 0, message: err.message } }));
    } finally {
      if (ticket === this._ticket) this.card.removeAttribute('aria-busy');
    }
  }
}

export class StoaShelf extends StoaElement {
  static observedAttributes = ['handle', 'shelf', 'limit', 'base'];
  dataUrl() {
    const handle = encodeURIComponent((this.getAttribute('handle') || '').trim().replace(/^@/, ''));
    const shelf = this.getAttribute('shelf');
    return `${baseOf(this)}/api/embed/readers/${handle}${SHELF_NAMES[shelf] ? `?shelf=${shelf}` : ''}`;
  }
  draw({ reader, books = [], counts = {} }) {
    const shelf = SHELF_NAMES[this.getAttribute('shelf')] ? this.getAttribute('shelf') : null;
    const limit = Math.min(MAX_LIMIT, Math.max(1, Number(this.getAttribute('limit')) || 12));
    const count = (k) => counts[k] ?? books.filter((b) => b.shelf === k).length;
    const total = shelf ? count(shelf) : Object.keys(SHELF_NAMES).reduce((n, k) => n + count(k), 0);
    const grid = (list) =>
      el(
        'ul',
        { class: 'grid', role: 'list' },
        list.map((b) =>
          el(
            'li',
            { class: 'book' },
            link(
              reader.url,
              cover(b),
              el('p', { class: 'title' }, shortTitle(b.title)),
              el('p', { class: 'by', 'data-short': shortAuthor((b.authors || [])[0] || '') }, (b.authors || [])[0] || ''),
            ),
          ),
        ),
      );
    // One shelf: its title says which. All of them: a small heading each, Reading now, Want to read, Read, so a
    // stranger never reads every book as read (Juno on stoa-sdk #2). The limit counts across the whole card.
    let left = limit;
    let shown = 0;
    const body = shelf
      ? (() => {
          const list = books.filter((b) => b.shelf === shelf).slice(0, limit);
          shown = list.length;
          return list.length ? [grid(list)] : [];
        })()
      : Object.keys(SHELF_NAMES).flatMap((k) => {
          const list = books.filter((b) => b.shelf === k).slice(0, left);
          left -= list.length;
          shown += list.length;
          if (!list.length) return [];
          return [
            el(
              'section',
              { class: 'group' },
              el('h3', {}, SHELF_NAMES[k], el('span', { class: 'n' }, String(count(k)))),
              grid(list),
            ),
          ];
        });
    const title = shelf ? `${reader.name}: ${SHELF_NAMES[shelf]}` : `${reader.name}’s shelf`;
    return [
      el('div', { class: 'head' }, el('h2', {}, title), el('span', { class: 'meta' }, `${total} ${total === 1 ? 'book' : 'books'}`)),
      ...(body.length ? body : [el('p', { class: 'empty' }, 'No books here yet.')]),
      stoaFoot(reader.url, total > shown ? `${total - shown} more` : ''),
    ];
  }
}

export class StoaGoal extends StoaElement {
  static observedAttributes = ['handle', 'base'];
  dataUrl() {
    const handle = encodeURIComponent((this.getAttribute('handle') || '').trim().replace(/^@/, ''));
    return `${baseOf(this)}/api/embed/readers/${handle}?shelf=read`;
  }
  draw({ reader, goal }) {
    const share = goalShare(goal);
    return [
      el('div', { class: 'head' }, el('h2', {}, `${reader.name}’s ${goal.year} reading`)),
      el('p', { class: 'big' }, goalText(goal)),
      goal.target
        ? el(
            'div',
            {
              class: 'bar',
              role: 'progressbar',
              'aria-valuemin': 0,
              'aria-valuemax': goal.target,
              'aria-valuenow': Math.min(goal.read, goal.target),
              'aria-label': 'Reading goal',
            },
            fill(share),
          )
        : null,
      stoaFoot(reader.url, goal.target && goal.read >= goal.target ? 'Goal reached' : ''),
    ];
  }
}

export class StoaBook extends StoaElement {
  static observedAttributes = ['book', 'base'];
  dataUrl() {
    return `${baseOf(this)}/api/embed/books/${encodeURIComponent((this.getAttribute('book') || '').trim())}`;
  }
  draw({ book }) {
    return [
      el(
        'div',
        { class: 'book-card' },
        cover(book),
        el(
          'div',
          {},
          el('h2', {}, link(book.url, shortTitle(book.title))),
          el('p', { class: 'by' }, (book.authors || []).join(', ')),
          book.year ? el('p', { class: 'meta' }, String(book.year)) : null,
        ),
      ),
      stoaFoot(book.url),
    ];
  }
}

if (typeof customElements !== 'undefined') {
  for (const [name, cls] of [
    ['stoa-shelf', StoaShelf],
    ['stoa-goal', StoaGoal],
    ['stoa-book', StoaBook],
  ])
    if (!customElements.get(name)) customElements.define(name, cls);
}
