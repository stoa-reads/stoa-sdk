// The developer docs build, every internal link lands, and the API reference matches the SDK it documents.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { build, markdown, inline, rel, loadPages } from '../scripts/build-docs.mjs';
import { Stoa, MAX_IDS } from '../src/index.js';
import { mockFetch, TEST_KEY } from '../src/testing.js';

const ROOT = resolve(import.meta.dirname, '..');
const out = mkdtempSync(join(tmpdir(), 'stoa-docs-'));
const site = build(out);
const spec = JSON.parse(readFileSync(join(ROOT, 'docs/reference/api-v1.json'), 'utf8'));

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const htmlFiles = walk(out).filter((f) => f.endsWith('.html'));

test('every page in nav.json builds, with a title and a description', () => {
  const { pages } = loadPages();
  assert.ok(pages.length >= 20, `${pages.length} pages`);
  for (const p of pages) {
    assert.ok(p.title && p.title !== p.file, `${p.url} has a title`);
    assert.ok(p.description, `${p.url} has a description`);
    assert.ok(existsSync(join(out, p.url, 'index.html')), p.url);
  }
  assert.ok(existsSync(join(out, '404.html')) && existsSync(join(out, '.nojekyll')));
});

test('every internal link and asset resolves to a built file, and every #anchor exists', () => {
  const missing = [];
  for (const file of htmlFiles.filter((f) => !f.endsWith('404.html'))) {
    const html = readFileSync(file, 'utf8');
    for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(href)) continue;
      const [path, hash] = href.split('#');
      let target = path ? resolve(dirname(file), path) : file;
      if (path && (path.endsWith('/') || statSync(target, { throwIfNoEntry: false })?.isDirectory())) target = join(target, 'index.html');
      if (!existsSync(target)) {
        missing.push(`${file.slice(out.length)} -> ${href}`);
        continue;
      }
      if (hash && !readFileSync(target, 'utf8').includes(`id="${hash}"`)) missing.push(`${file.slice(out.length)} -> ${href} (no anchor)`);
    }
  }
  assert.deepEqual(missing, []);
});

test('no unfilled {{placeholders}} and no Markdown left unrendered', () => {
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    assert.ok(!/\{\{\w+\}\}/.test(html), `${file} has a placeholder`);
    assert.ok(!/<p>\s*\|/.test(html), `${file} has a table that didn't render`);
    assert.ok(!/<p>```/.test(html), `${file} has a code fence that didn't render`);
  }
});

test('nothing shaped like a real key is in the docs or the source', () => {
  const files = [...walk(join(ROOT, 'docs')), ...walk(join(ROOT, 'src')), join(ROOT, 'README.md')].filter((f) => /\.(md|json|js|ts|html)$/.test(f));
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    for (const [k] of text.matchAll(/stoa_sk_[A-Za-z0-9]{32}/g)) assert.ok(/^stoa_sk_0+$/.test(k), `${f} has ${k}`);
  }
});

test('the reference covers every SDK method, and each one calls the route the reference says', async () => {
  const fetch = mockFetch(Object.fromEntries(['/me', '/me/shelf', '/me/goal', '/books', '/books/deep-work-newport'].map((p) => [p, { books: [], book: {}, goal: {} }])));
  const stoa = new Stoa({ apiKey: TEST_KEY, fetch });
  const calls = {
    'stoa.me.get()': () => stoa.me.get(),
    'stoa.shelf.list({ shelf })': () => stoa.shelf.list({ shelf: 'read' }),
    'stoa.goals.get({ year })': () => stoa.goals.get({ year: 2026 }),
    'stoa.books.get(id)': () => stoa.books.get('deep-work-newport'),
    'stoa.books.getMany(ids)': () => stoa.books.getMany(['deep-work-newport']),
  };
  const keyed = spec.resources.filter((r) => !r.keyless).flatMap((r) => r.endpoints);
  assert.deepEqual(keyed.map((e) => e.sdk).sort(), Object.keys(calls).sort(), 'every keyed endpoint names an SDK method, and every method is documented');
  for (const ep of keyed) {
    fetch.calls.length = 0;
    await calls[ep.sdk]();
    const pattern = new RegExp(`^${ep.path.replace(/:\w+/g, '[^/]+')}$`);
    assert.match(fetch.calls[0].path, pattern, ep.sdk);
    for (const [name, where] of ep.params) if (where === 'query') assert.ok(name in fetch.calls[0].query, `${ep.sdk} sends ${name}`);
  }
  const resources = Object.keys(stoa).sort();
  assert.deepEqual(resources, [...new Set(keyed.map((e) => e.sdk.split('.')[1]))].sort());
});

test('the reference states the same limits and scopes as the SDK', () => {
  const ids = spec.resources.find((r) => r.slug === 'books').endpoints.find((e) => e.path === '/books');
  assert.match(ids.summary, new RegExp(`Up to ${MAX_IDS}\\b`));
  assert.deepEqual(spec.scopes.map((s) => s[0]), ['catalog:read', 'shelf:read', 'goal:read']);
  const types = readFileSync(join(ROOT, 'src/index.d.ts'), 'utf8');
  assert.match(types, /export type Scope = 'catalog:read' \| 'shelf:read' \| 'goal:read';/);
});

test('examples in the reference never show ratings, notes, progress or Did not finish', () => {
  const text = JSON.stringify(spec);
  for (const word of ['"rating', '"note', '"progress', '"dnf', '"startedOn', '"addedAt', '"score']) assert.ok(!text.includes(word), word);
});

test('markdown: escapes HTML, keeps code literal, renders tables, lists and callouts', () => {
  assert.equal(inline('<script>x</script> `<b>`'), '&lt;script&gt;x&lt;/script&gt; <code>&lt;b&gt;</code>');
  assert.equal(inline('**a** and *b* and [c](/d/)'), '<strong>a</strong> and <em>b</em> and <a href="/d/">c</a>');
  const { html, toc } = markdown('## One\n\n| a | b |\n|---|---|\n| `x \\| y` | 2 |\n\n- i\n- j\n\n> [!tip]\n> Hi\n\n```js title="t"\n<a>\n```\n## One');
  assert.match(html, /<td><code>x \| y<\/code><\/td>/);
  assert.match(html, /<ul><li>i<\/li><li>j<\/li><\/ul>/);
  assert.match(html, /class="callout tip"/);
  assert.match(html, /<figcaption>t<\/figcaption><pre><code class="language-js">&lt;a&gt;<\/code>/);
  assert.deepEqual(toc.map((t) => t.id), ['one', 'one-2']);
});

test('rel makes root links relative from any page', () => {
  assert.equal(rel('/', '/api/getting-started/'), 'api/getting-started/');
  assert.equal(rel('/sdk/client/', '/api/reference/me/#response'), '../../api/reference/me/#response');
  assert.equal(rel('/sdk/', '/'), '../');
  assert.equal(rel('/sdk/', '/assets/docs.css'), '../assets/docs.css');
  assert.equal(rel('/x/', 'https://stoareads.com'), 'https://stoareads.com');
});

test('the build has no dependencies', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  assert.ok(site.pages.length >= 20);
});
