// A build-time source a whole page depends on (setlist.fm, TREK, Karakeep)
// did not answer. In the production
// build on Cloudflare Pages the build stops, so the deployment of the day
// before stays online with its pages; anywhere else the page is built without
// the data. Returns `fallback`.
export function sourceFailed(name, message, fallback, env = process.env) {
  if (env.CF_PAGES && env.CF_PAGES_BRANCH === 'main') throw new Error(`[${name}] ${message}`);
  console.warn(`[${name}] ${message}`);
  return fallback;
}
