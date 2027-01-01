// IndexNow tells Bing (and the assistants that rely on it) which pages are new or changed.
// shortcut: only a new <lastmod> counts as a change; a page without lastmod is announced once, when it is created.
// shortcut: sent during the build, a minute before the deployment is live; send it after the deployment if Bing reads too early.
// shortcut: a failed send is not retried: the next build sees these pages as live; keep the last announced state elsewhere if sends often fail.
import { readFileSync, writeFileSync } from 'node:fs';

// Public by design: IndexNow reads it back at /<key>.txt.
const KEY = '8f9a13c1c5e3acb190bef98760b527ce'; // gitleaks:allow

const entries = (xml) =>
  new Map([...xml.matchAll(/<url>.*?<\/url>/gs)].map(([url]) => [/<loc>(.*?)<\/loc>/.exec(url)[1], /<lastmod>(.*?)<\/lastmod>/.exec(url)?.[1]]));

/** URLs of the built sitemap missing from the live one, or whose lastmod changed. */
export function changedUrls(built, live) {
  const before = entries(live);
  // A 200 that is not a sitemap would announce the whole site
  if (!before.size) throw new Error('live sitemap: no <url>');
  return [...entries(built)].filter(([loc, lastmod]) => !before.has(loc) || before.get(loc) !== lastmod).map(([loc]) => loc);
}

/** Writes the key file; on the Cloudflare Pages production build only, announces the changed pages. Never fails the build. */
export default async function indexnow(output, origin) {
  writeFileSync(`${output}/${KEY}.txt`, KEY);
  if (process.env.CF_PAGES_BRANCH !== 'main') return;
  try {
    const live = await fetch(`${origin}/sitemap.xml`, { signal: AbortSignal.timeout(10_000) });
    if (!live.ok) throw new Error(`live sitemap: HTTP ${live.status}`);
    const urlList = changedUrls(readFileSync(`${output}/sitemap.xml`, 'utf8'), await live.text());
    if (!urlList.length) return;
    const response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: new URL(origin).host, key: KEY, urlList }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}, ${urlList.length} page(s) not announced`);
    console.log(`IndexNow: ${urlList.length} page(s) announced, HTTP ${response.status}`);
  } catch (error) {
    console.warn(`IndexNow skipped: ${error.message}`);
  }
}
