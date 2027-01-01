import test from 'node:test';
import assert from 'node:assert/strict';
import { changedUrls } from '../src/11ty/indexnow.js';

const sitemap = (...urls) => `<urlset>${urls.map(([loc, lastmod]) => `<url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`).join('\n')}</urlset>`;

test('IndexNow announces only the new pages and those with a new lastmod', () => {
  const live = sitemap(['/same', '2026-01-01'], ['/edited', '2026-01-01'], ['/undated'], ['/removed']);
  const built = sitemap(['/same', '2026-01-01'], ['/edited', '2026-02-01'], ['/undated'], ['/new']);
  assert.deepEqual(changedUrls(built, live), ['/edited', '/new']);
});
