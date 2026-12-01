import Fetch from '@11ty/eleventy-fetch';

// CO2 per visit of the home page, e.g. "0.01 g (A+)": the badge that
// scripts/lighthouse-badges.mjs publishes every morning on the `badges` branch.
// Shown on /green/; null when GitHub does not answer.
export default async function carbon() {
  try {
    const badge = await Fetch('https://raw.githubusercontent.com/sylvainmetayer/site/badges/carbon.json', { duration: '1d', type: 'json' });
    // A short figure such as "0.01 g (A+)", nothing else: the file comes from a branch a workflow writes
    if (typeof badge.message === 'string' && /^[\w .,()+%-]{1,40}$/.test(badge.message)) return badge.message;
    console.warn('[carbon] unexpected badge message');
    return null;
  } catch (error) {
    console.warn(`[carbon] ${error.message}`);
    return null;
  }
}
