import { createFetch } from '@11ty/eleventy-fetch';

// A build-time source a whole page depends on (setlist.fm, TREK, Karakeep)
// did not answer. In the production build on Cloudflare Pages the build
// stops, so the deployment of the day before stays online with its pages;
// anywhere else the page is built without the data. Returns `fallback`.
export function sourceFailed(name, message, fallback, env = process.env) {
  if (env.CF_PAGES && env.CF_PAGES_BRANCH === 'main') throw new Error(`[${name}] ${message}`);
  console.warn(`[${name}] ${message}`);
  return fallback;
}

// Whether a source goes without: some of the variables it needs are empty or
// absent. In the production build, that is an error like a source that does
// not answer: an emptied secret dropped /voyages/ without a word on
// 2026-12-03. Anywhere else (local, previews have none) the page goes without.
export function missingVariables(name, names, env = process.env) {
  const missing = names.filter(variable => !env[variable]?.trim());
  if (!missing.length) return false;
  if (env.CF_PAGES && env.CF_PAGES_BRANCH === 'main') throw new Error(`[${name}] empty or missing: ${missing.join(', ')}`);
  return true;
}

// One more try, after a wait, when the source answers 429 (too many requests):
// eleventy-fetch gives the status in the message of its error.
export async function retryAfter429(request, delay = 5000) {
  try {
    return await request();
  } catch (error) {
    if (!/\(429\)/.test(error.message)) throw error;
    await new Promise(resolve => setTimeout(resolve, delay));
    return request();
  }
}

// Fetch() of eleventy-fetch, except that an answer kept for more than three
// days is an error. When a request fails, eleventy-fetch gives back the expired
// copy it has, silently: fine for a refused request, but with a cache kept
// between builds (Cloudflare Pages build cache) a source down for good would
// never show.
export async function freshFetch(url, options, maxAge = 3 * 86400000) {
  // await: an invalid source gives a rejected promise, not an instance
  const asset = await createFetch(url, options);
  const body = await asset.queue();
  const cachedAt = asset.getCachedTimestamp();
  if (cachedAt && Date.now() - cachedAt > maxAge) {
    throw new Error(`no answer since ${new Date(cachedAt).toISOString().slice(0, 10)}, only the copy kept from that day`);
  }
  return body;
}
