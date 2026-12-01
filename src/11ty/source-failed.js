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
