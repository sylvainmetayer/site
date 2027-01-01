import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import indexnow, { changedUrls } from '../src/11ty/indexnow.js';

const sitemap = (...urls) => `<urlset>${urls.map(([loc, lastmod]) => `<url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`).join('\n')}</urlset>`;

test('IndexNow announces only the new pages and those with a new lastmod', () => {
  const live = sitemap(['/same', '2026-01-01'], ['/edited', '2026-01-01'], ['/undated'], ['/removed']);
  const built = sitemap(['/same', '2026-01-01'], ['/edited', '2026-02-01'], ['/undated'], ['/new']);
  assert.deepEqual(changedUrls(built, live), ['/edited', '/new']);
});

test('IndexNow sends nothing on a live page that is no sitemap, and reports a refused send', async (t) => {
  const output = mkdtempSync(`${tmpdir()}/indexnow-`);
  const branch = process.env.CF_PAGES_BRANCH;
  t.after(() => {
    rmSync(output, { recursive: true });
    if (branch === undefined) delete process.env.CF_PAGES_BRANCH;
    else process.env.CF_PAGES_BRANCH = branch;
  });
  process.env.CF_PAGES_BRANCH = 'main';
  writeFileSync(`${output}/sitemap.xml`, sitemap(['/new']));

  let live = '<html></html>';
  const posts = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (options.method !== 'POST') return new Response(live);
    posts.push(url);
    return new Response(null, { status: 403 });
  });
  const log = t.mock.method(console, 'log', () => {});
  const warn = t.mock.method(console, 'warn', () => {});

  await indexnow(output, 'https://example.org');
  assert.equal(posts.length, 0);

  live = sitemap(['/old']);
  await indexnow(output, 'https://example.org');
  assert.equal(posts.length, 1);
  assert.equal(log.mock.callCount(), 0);
  assert.match(warn.mock.calls[1].arguments[0], /HTTP 403/);
});
