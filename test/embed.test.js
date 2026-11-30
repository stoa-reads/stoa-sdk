import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { safeUrl, goalText, goalShare, load, forget, DEFAULT_BASE } from '../embed/stoa-embed.js';

const src = readFileSync(new URL('../embed/stoa-embed.js', import.meta.url), 'utf8');

test('only https links and images, from whatever the server sends', () => {
  assert.equal(safeUrl('https://stoareads.com/@ana'), 'https://stoareads.com/@ana');
  assert.equal(safeUrl('http://localhost:8787/x'), 'http://localhost:8787/x');
  for (const bad of ['javascript:alert(1)', 'http://evil.example/x', 'data:text/html,hi', '//evil.example', '', null, undefined])
    assert.equal(safeUrl(bad), null, String(bad));
  assert.equal(DEFAULT_BASE, 'https://stoareads.app');
});

test('goal words and the bar', () => {
  assert.equal(goalText({ year: 2027, target: 24, read: 1 }), '1 of 24 books');
  assert.equal(goalText({ year: 2027, target: 1, read: 0 }), '0 of 1 book');
  assert.equal(goalText({ year: 2027, target: null, read: 3 }), '3 books read in 2027');
  assert.equal(goalShare({ target: 24, read: 6 }), 0.25);
  assert.equal(goalShare({ target: 10, read: 30 }), 1);
  assert.equal(goalShare({ target: null, read: 3 }), 0);
});

test('one request per address, without cookies or redirects; a failure can be tried again', async () => {
  forget();
  const seen = [];
  const ok = async (url, init) => (seen.push([url, init]), new Response('{"x":1}', { status: 200 }));
  const [a, b] = await Promise.all([load('https://s.test/a', ok), load('https://s.test/a', ok)]);
  assert.deepEqual(a, { x: 1 });
  assert.equal(a, b);
  assert.equal(seen.length, 1);
  assert.equal(seen[0][1].credentials, 'omit');
  assert.equal(seen[0][1].redirect, 'error');
  let n = 0;
  const fail = async () => (++n, new Response('{"error":"gone"}', { status: 404 }));
  await assert.rejects(load('https://s.test/b', fail), (e) => e.status === 404 && e.message === 'gone');
  await new Promise((r) => setTimeout(r, 0));
  await assert.rejects(load('https://s.test/b', fail));
  assert.equal(n, 2);
});

test('data is set as text, never as HTML, and no key ever goes in a page', () => {
  assert.doesNotMatch(src, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/);
  assert.doesNotMatch(src, /authorization|stoa_sk_|apiKey/i);
  // No buy links in a widget, so no page needs Amazon's disclosure for one.
  assert.doesNotMatch(src, /amazonUrl/);
});

test('short titles, surnames and one-line bylines (Juno on stoa-sdk #2)', async () => {
  const { shortTitle, surname, shortAuthor } = await import('../embed/stoa-embed.js');
  assert.equal(shortTitle("Poor Charlie's Almanack: The Essential Wit and Wisdom of Charles T. Munger"), 'Poor Charlie’s Almanack');
  assert.equal(shortTitle('Deep Work'), 'Deep Work');
  assert.equal(shortTitle('Ratio: 3:2 Ways'), 'Ratio');
  assert.equal(surname('Robert A. Caro'), 'Caro');
  assert.equal(surname('Martin Luther King Jr.'), 'King');
  assert.equal(surname('Plato'), 'Plato');
  assert.equal(shortAuthor('Cal Newport'), 'Cal Newport');
  assert.equal(shortAuthor('Charles T. Munger'), 'C. T. Munger');
  assert.equal(shortAuthor('Daniel Kahneman'), 'D. Kahneman');
  assert.equal(shortAuthor('Plato'), 'Plato');
});

test('a cover never shows an ellipsis, links say StoaReads and send no referrer', () => {
  const css = src.slice(src.indexOf('.tt {'), src.indexOf('.rule'));
  assert.doesNotMatch(css, /ellipsis|line-clamp/);
  assert.match(src, /'See on StoaReads'/);
  assert.match(src, /rel: 'noopener noreferrer'/);
  // Titles under covers: two lines cut at the line break, never with dots; bylines shorten only when they overflow.
  const title = src.slice(src.indexOf('.title {'), src.indexOf('.by {'));
  assert.doesNotMatch(title, /ellipsis|line-clamp/);
  assert.match(src, /by\.scrollWidth > by\.clientWidth/);
});

test('a goal card draws its bar (Vera on stoa-sdk #2: fill was missing, so the goal never showed)', async () => {
  const { StoaGoal, fill } = await import('../embed/stoa-embed.js');
  const made = [];
  const node = (tag) => {
    const n = { tag, attrs: {}, kids: [], setAttribute: (k, v) => (n.attrs[k] = v), append: (...k) => n.kids.push(...k) };
    made.push(n);
    return n;
  };
  const before = globalThis.document;
  globalThis.document = { createElement: node };
  try {
    const out = new StoaGoal().draw({
      reader: { name: 'Ana Lima', url: 'https://stoareads.com/@ana-lima' },
      goal: { year: 2027, target: 24, read: 6 },
    });
    const bar = out.find((n) => n?.attrs?.class === 'bar');
    assert.ok(bar, 'a bar when there is a target');
    assert.equal(bar.attrs['aria-valuenow'], '6');
    assert.equal(bar.kids[0].tag, 'span');
    assert.equal(bar.kids[0].attrs['data-w'], '26', '6 of 24 rounds to 26% in 2% steps');
    assert.ok(!made.some((n) => 'style' in n.attrs), 'no inline style, so a strict CSP still draws it');
    const none = new StoaGoal().draw({ reader: { name: 'Ana', url: null }, goal: { year: 2027, target: null, read: 3 } });
    assert.ok(!none.some((n) => n?.attrs?.class === 'bar'), 'no bar without a target');
    assert.equal(fill(2).attrs['data-w'], '100');
    assert.equal(fill(-1).attrs['data-w'], '0');
  } finally {
    globalThis.document = before;
  }
  assert.match(src, /\.bar span\[data-w="\$\{i \* 2\}"\]/);
});
