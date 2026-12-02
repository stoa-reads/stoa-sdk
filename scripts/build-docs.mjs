#!/usr/bin/env node
// Builds the Stoa developer docs (docs/) into a static site in _site/, for GitHub Pages. No dependencies.
//
//   node scripts/build-docs.mjs            build into _site/
//   node scripts/build-docs.mjs --serve    build, then serve it on http://localhost:4321
//
// Pages are Markdown in docs/ (a small, strict subset: see docs/contributing.md). The API reference pages are drawn
// from docs/reference/api-v1.json, so the reference and the tests read the same file. Links are written from the
// site root (/api/getting-started/) and made relative here, so the site works at any address: a GitHub Pages project
// path, a custom domain or a local folder.

import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = join(ROOT, 'docs');

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const slugify = (s) =>
  String(s)
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[`*_]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// ---- Markdown (the subset the docs use) ---------------------------------------------------------------------------

/** Inline Markdown: `code`, **bold**, *italic*, [links](/x/). Everything else is text, escaped. */
export function inline(text) {
  const parts = String(text).split(/(`[^`]+`)/);
  return parts
    .map((part) => {
      if (/^`[^`]+`$/.test(part)) return `<code>${esc(part.slice(1, -1))}</code>`;
      return esc(part)
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => `<a href="${href}">${label}</a>`)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, '$1<em>$2</em>');
    })
    .join('');
}

const CALLOUTS = { note: 'Note', tip: 'Tip', important: 'Important', warning: 'Careful', preview: 'Preview' };

/** Block Markdown to HTML, plus the page's h2/h3 headings for the "On this page" list. */
export function markdown(src) {
  const lines = String(src).replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  const toc = [];
  const ids = new Set();
  const heading = (level, text) => {
    let id = slugify(text) || 'section';
    for (let n = 2; ids.has(id); n++) id = `${slugify(text)}-${n}`;
    ids.add(id);
    if (level === 2 || level === 3) toc.push({ level, id, text: text.replace(/`/g, '') });
    return `<h${level} id="${id}">${inline(text)}<a class="anchor" href="#${id}" aria-label="Link to this section">#</a></h${level}>`;
  };
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = line.match(/^```\s*([\w-]*)\s*(?:title="([^"]*)")?\s*$/);
    if (fence) {
      const body = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++]);
      i++;
      const lang = fence[1] || 'text';
      const title = fence[2] ? `<figcaption>${esc(fence[2])}</figcaption>` : '';
      out.push(
        `<figure class="code" data-lang="${esc(lang)}">${title}<pre><code class="language-${esc(lang)}">${esc(body.join('\n'))}</code></pre></figure>`,
      );
      continue;
    }
    const h = line.match(/^(#{1,4})\s+(.+?)\s*#*\s*$/);
    if (h) {
      out.push(heading(h[1].length, h[2]));
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      out.push('<hr>');
      i++;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const body = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) body.push(lines[i++].replace(/^>\s?/, ''));
      const kind = body[0]?.match(/^\[!(\w+)\]\s*$/);
      if (kind && CALLOUTS[kind[1].toLowerCase()]) {
        const k = kind[1].toLowerCase();
        out.push(`<aside class="callout ${k}"><p class="callout-title">${CALLOUTS[k]}</p>${markdown(body.slice(1).join('\n')).html}</aside>`);
      } else out.push(`<blockquote>${markdown(body.join('\n')).html}</blockquote>`);
      continue;
    }
    if (/^\|.*\|\s*$/.test(line) && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1] || '')) {
      const row = (l) =>
        l
          .trim()
          .replace(/^\||\|$/g, '')
          .split(/(?<!\\)\|/)
          .map((c) => c.trim().replace(/\\\|/g, '|'));
      const head = row(line);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(row(lines[i++]));
      out.push(
        `<div class="table"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`,
      );
      continue;
    }
    const item = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
    if (item.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      while (i < lines.length && (item.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        const m = lines[i].match(item);
        if (m && m[1].length < 2) items.push(m[3]);
        else items[items.length - 1] += ` ${lines[i].trim().replace(/^[-*]\s+/, '')}`;
        i++;
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${tag}>`);
      continue;
    }
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(```|#{1,4}\s|>|\||(\s*)([-*]|\d+\.)\s|-{3,}\s*$)/.test(lines[i])
    )
      para.push(lines[i++].trim());
    if (!para.length) {
      out.push(`<p>${inline(lines[i++].trim())}</p>`); // a line no rule above took: keep it as text
      continue;
    }
    out.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return { html: out.join('\n'), toc };
}

/** `--- key: value ---` at the top of a page. */
export function frontmatter(src) {
  const m = String(src).match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const l of m[1].split('\n')) {
    const kv = l.match(/^(\w+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].replace(/^"(.*)"$/, '$1');
  }
  return { data, body: src.slice(m[0].length) };
}

// ---- The API reference, from docs/reference/api-v1.json -----------------------------------------------------------

export function referencePage(resource, spec) {
  const base = resource.base || spec.base;
  const md = [];
  // The summary is the page's lede, so it isn't repeated here.
  if (resource.keyless)
    md.push('> [!note]', '> These routes take no key and answer any web page (CORS is open). They only ever return what a signed-out visitor can already see on stoareads.com.', '');
  md.push(`| | |`, `|---|---|`, `| Base | \`${base}\` |`, `| SDK | \`${resource.sdk}\` |`, '');
  for (const ep of resource.endpoints) {
    md.push(`## ${ep.method} ${ep.path}`, '', ep.summary, '');
    md.push('| | |', '|---|---|');
    md.push(`| Scope | ${ep.scope === 'any' ? 'Any key' : ep.scope === 'none' ? 'No key' : `\`${ep.scope}\``} |`);
    md.push(`| SDK | \`${ep.sdk}\` |`, '');
    if (ep.params.length) {
      md.push('### Parameters', '', '| Name | In | Type | Description |', '|---|---|---|---|');
      for (const [name, where, type, desc] of ep.params) md.push(`| \`${name}\` | ${where} | \`${type.replace(/\|/g, '\\|')}\` | ${desc} |`);
      md.push('');
    }
    md.push('### Response', '', '| Field | Type | Description |', '|---|---|---|');
    for (const [field, [type, desc]] of Object.entries(ep.response)) md.push(`| \`${field}\` | \`${type.replace(/\|/g, '\\|')}\` | ${desc} |`);
    md.push('');
    const path = ep.path.replace(':id', ep.example.book?.id || 'deep-work-newport').replace(':handle', 'ana-lima');
    const q = ep.params.find((p) => p[1] === 'query');
    const query = !q ? '' : q[0] === 'ids' ? '?ids=deep-work-newport,poor-charlies-almanack' : q[0] === 'shelf' ? '?shelf=reading' : `?${q[0]}=2026`;
    md.push('### Example', '');
    md.push('```sh title="Request"');
    md.push(resource.keyless ? `curl ${base}${path}${query}` : `curl ${base}${path}${query} \\\n  -H "Authorization: Bearer $STOA_API_KEY"`);
    md.push('```', '');
    if (!resource.keyless) {
      md.push('```js title="SDK"');
      md.push(`const result = await ${ep.sdk.replace('({ shelf })', "({ shelf: 'reading' })").replace('({ year })', '({ year: 2026 })').replace('(ids)', "(['deep-work-newport', 'poor-charlies-almanack'])").replace('(id)', `('${ep.example.book?.id || 'deep-work-newport'}')`)};`);
      md.push('```', '');
    }
    md.push('```json title="Response"', JSON.stringify(ep.example, null, 2), '```', '');
  }
  return md.join('\n');
}

export function errorsTable(spec) {
  const rows = ['| Status | Code | When | Body |', '|---|---|---|---|'];
  for (const [status, code, when, body] of spec.errors)
    rows.push(`| ${status} | ${code ? `\`${code}\`` : ''} | ${when} | ${body ? `\`${body}\`` : ''} |`);
  return rows.join('\n');
}

export function scopesTable(spec) {
  const rows = ['| Scope | Reads | SDK |', '|---|---|---|'];
  for (const [scope, what, sdk] of spec.scopes) rows.push(`| \`${scope}\` | ${what} | ${sdk.split(', ').map((s) => `\`${s}\``).join(', ')} |`);
  return rows.join('\n');
}

// ---- Site ---------------------------------------------------------------------------------------------------------

const read = (p) => readFileSync(p, 'utf8');

/** Every page: { url, title, description, section, body (Markdown) }. */
export function loadPages(docs = DOCS) {
  const nav = JSON.parse(read(join(docs, 'nav.json')));
  const spec = JSON.parse(read(join(docs, 'reference', 'api-v1.json')));
  const pkg = JSON.parse(read(join(docs, '..', 'package.json')));
  const vars = {
    '{{errors}}': errorsTable(spec),
    '{{scopes}}': scopesTable(spec),
    '{{version}}': pkg.version,
    '{{changelog}}': existsSync(join(docs, '..', 'CHANGELOG.md'))
      ? read(join(docs, '..', 'CHANGELOG.md')).replace(/^# .*\n/, '').replace(/^## /gm, '## ')
      : '',
  };
  const fill = (s) => Object.entries(vars).reduce((acc, [k, v]) => acc.split(k).join(v), s);
  const pages = [];
  for (const section of nav) {
    for (const entry of section.pages) {
      if (entry.reference) {
        const resource = spec.resources.find((r) => r.slug === entry.reference);
        if (!resource) throw new Error(`nav.json: no resource ${entry.reference} in api-v1.json`);
        pages.push({
          url: `/api/reference/${resource.slug}/`,
          title: resource.title,
          description: resource.summary,
          section: section.title,
          body: referencePage(resource, spec),
        });
        continue;
      }
      const file = join(docs, entry.file);
      const { data, body } = frontmatter(read(file));
      const url = entry.file === 'index.md' ? '/' : `/${entry.file.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '/')}`;
      pages.push({ url, title: data.title || entry.file, description: data.description || '', section: section.title, body: fill(body), file: entry.file });
    }
  }
  return { pages, nav, spec };
}

/** A root link ("/api/x/") as seen from a page at `from` ("/sdk/"): "../api/x/". */
export function rel(from, to) {
  if (!to.startsWith('/') || to.startsWith('//')) return to;
  const [path, hash = ''] = to.split('#');
  const fromDir = from.replace(/[^/]*$/, '');
  let r = relative(fromDir, path) || '.';
  if (path.endsWith('/') && r !== '.') r += '/';
  if (r === '.') r = './';
  return r + (hash ? `#${hash}` : '');
}

const GITHUB = 'https://github.com/stoa-reads/stoa-sdk';
// The StoaReads wordmark, the same paths stoareads.com draws, inline so it takes the band's colour.
const WORDMARK = read(join(DOCS, 'assets', 'wordmark.svg')).trim().replace(/ xmlns="[^"]*"/, '');

function layout(page, { pages, nav, html, toc, absBase = null }) {
  // The 404 page is served at any address, so its links are absolute from the site's base.
  const link = (to) => esc(absBase && to.startsWith('/') && !to.startsWith('//') ? absBase + to.slice(1) : rel(page.url, to));
  const navHtml = nav
    .map((s) => {
      const items = pages.filter((p) => p.section === s.title);
      return `<li><p class="nav-section">${esc(s.title)}</p><ul>${items
        .map((p) => `<li><a href="${link(p.url)}"${p.url === page.url ? ' aria-current="page"' : ''}>${esc(p.title)}</a></li>`)
        .join('')}</ul></li>`;
    })
    .join('');
  const idx = pages.indexOf(page);
  const prev = pages[idx - 1];
  const next = pages[idx + 1];
  const pager = [
    prev ? `<a class="prev" href="${link(prev.url)}"><span>Previous</span>${esc(prev.title)}</a>` : '<span></span>',
    next ? `<a class="next" href="${link(next.url)}"><span>Next</span>${esc(next.title)}</a>` : '<span></span>',
  ].join('');
  const tocHtml = toc.length > 1
    ? `<nav class="toc" aria-label="On this page"><p>On this page</p><ul>${toc
        .map((t) => `<li class="l${t.level}"><a href="#${t.id}">${esc(t.text)}</a></li>`)
        .join('')}</ul></nav>`
    : '';
  const edit = page.file ? `${GITHUB}/edit/main/docs/${page.file}` : `${GITHUB}/edit/main/docs/reference/api-v1.json`;
  const body = html.replace(/href="(\/[^"]*)"/g, (_, to) => `href="${link(to)}"`);
  const title = page.url === '/' ? 'Stoa for developers' : `${page.title} · Stoa for developers`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(page.description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${link('/assets/favicon.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="${link('/assets/docs.css')}">
<script src="${link('/assets/docs.js')}" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="brand" href="${link('/')}" aria-label="StoaReads developers">${WORDMARK}<span class="brand-sub">developers</span></a>
  <nav class="top-links" aria-label="Elsewhere">
    <a href="https://stoareads.com">stoareads.com</a>
    <a href="${GITHUB}">GitHub</a>
  </nav>
</header>
<div class="shell">
  <details class="side" open>
    <summary>Menu</summary>
    <nav aria-label="Docs"><ul class="nav">${navHtml}<li class="nav-out"><p class="nav-section">Elsewhere</p><ul><li><a href="https://stoareads.com">stoareads.com</a></li><li><a href="${GITHUB}">GitHub</a></li></ul></li></ul></nav>
  </details>
  <main id="main">
    <article>
      <p class="eyebrow">${esc(page.section)}</p>
      <h1>${esc(page.title)}</h1>
      ${page.description && page.url !== '/' ? `<p class="lede">${inline(page.description)}</p>` : ''}
      ${body}
    </article>
    <nav class="pager" aria-label="Pages">${pager}</nav>
    <footer class="foot">
      <a href="${esc(edit)}">Edit this page on GitHub</a>
      <span>Apache-2.0 · Stoa SDK ${esc(page.version || '')}</span>
    </footer>
  </main>
  ${tocHtml}
</div>
</body>
</html>
`;
}

export function build(outDir = join(ROOT, '_site'), docs = DOCS) {
  const site = loadPages(docs);
  const version = JSON.parse(read(join(docs, '..', 'package.json'))).version;
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const built = [];
  for (const page of site.pages) {
    page.version = version;
    const { html, toc } = markdown(page.body);
    const file = join(outDir, page.url, 'index.html');
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, layout(page, { ...site, html, toc }));
    built.push({ url: page.url, file });
  }
  cpSync(join(docs, 'assets'), join(outDir, 'assets'), { recursive: true });
  // A 404 page that sends readers back to the start; .nojekyll so Pages serves the files as they are.
  const notFound = { url: '/404/', title: 'Not found', description: '', section: 'Stoa for developers', version };
  const missing = markdown('That page isn’t here. Try [the start](/) or [the API reference](/api/reference/me/).');
  writeFileSync(join(outDir, '404.html'), layout(notFound, { ...site, ...missing, absBase: process.env.DOCS_BASE || '/stoa-sdk/' }));
  writeFileSync(join(outDir, '.nojekyll'), '');
  return { outDir, pages: built, spec: site.spec };
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { outDir, pages } = build();
  console.log(`Built ${pages.length} pages into ${relative(process.cwd(), outDir) || '.'}`);
  if (process.argv.includes('--serve')) {
    createServer((req, res) => {
      let p = join(outDir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (p !== outDir && !p.startsWith(outDir + sep)) return res.writeHead(403).end();
      if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
      if (!existsSync(p)) return res.writeHead(404, { 'content-type': TYPES['.html'] }).end(read(join(outDir, '404.html')));
      res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }).end(readFileSync(p));
    }).listen(4321, '127.0.0.1', () => console.log('Serving on http://localhost:4321/'));
  }
}

