// Checks the accessibility of every page of a production build (dist/) with
// pa11y (axe and HTML_CodeSniffer, WCAG 2 AA).
//
//   node scripts/check-a11y.mjs [dist]
//
// Serves the build on a local port and opens each page of its sitemap, with the
// origin of its URLs (production, preview or localhost:8080, depending on
// ELEVENTY_ENV at build time) replaced by the local one. The browser is
// PUPPETEER_EXECUTABLE_PATH (CI: google-chrome): Puppeteer downloads none
// (.puppeteerrc.cjs).
import { once } from 'node:events';
import { resolve } from 'node:path';
import pa11y from 'pa11y';
import puppeteer from 'puppeteer';
import { serveDist } from './lib/serve-dist.mjs';

const CONCURRENCY = 4;
const OPTIONS = {
  standard: 'WCAG2AA',
  runners: ['axe', 'htmlcs'],
  timeout: 30000,
  // axe cannot tell the background of SVG text (see .talks-map in site.css)
  hideElements: '.talks-map svg',
};

const dist = resolve(process.argv[2] || 'dist');
if (!process.env.PUPPETEER_EXECUTABLE_PATH) {
  throw new Error('PUPPETEER_EXECUTABLE_PATH absent : chemin de Chrome ou Chromium, ex. /usr/bin/chromium-browser');
}
const server = serveDist(dist).listen(0, '127.0.0.1');
await once(server, 'listening');
const local = `http://127.0.0.1:${server.address().port}`;
const sitemap = await (await fetch(`${local}/sitemap.xml`)).text();
// The path of each URL, with the XML escapes of the template undone
const paths = [...sitemap.matchAll(/<loc>https?:\/\/[^/<]+((?:\/[^<]*)?)<\/loc>/g)]
  .map(match => match[1].replaceAll('&#39;', "'").replaceAll('&amp;', '&'));
if (!paths.length) throw new Error('Aucune page dans sitemap.xml');
const browser = await puppeteer.launch({ args: ['--no-sandbox'] });

const queue = [...paths];
let failed = 0;
async function worker() {
  for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
    try {
      const { issues } = await pa11y(local + path, { ...OPTIONS, browser });
      if (!issues.length) continue;
      failed += 1;
      console.error(`\n✘ ${path}`);
      for (const { message, selector, context, code } of issues) console.error(`  ${message}\n    ${code}\n    ${selector}\n    ${context}`);
    } catch (error) {
      failed += 1;
      console.error(`\n✘ ${path}\n  ${error.message}`);
    }
  }
}
try {
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
} finally {
  await browser.close();
  server.close();
}
console.log(`${paths.length - failed}/${paths.length} pages sans erreur`);
if (failed) process.exitCode = 1;
