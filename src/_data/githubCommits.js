import Fetch from '@11ty/eleventy-fetch';
import { lastMonths } from '../11ty/today.js';

// My commits in public repositories for each of the last 12 months over
// (GitHub search API), shown on /today/: [{ label: 'YYYY-MM', value }], or []
// unless every month is known. A month over no longer changes: its answer is
// kept 60 days in the build cache, so a build asks for one new month at most.
// Without GITHUB_TOKEN the API allows 10 searches a minute, fewer than the 12
// of an empty cache: the next build then completes the list.
export default async function githubCommits() {
  const headers = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  const months = [];
  let failed = false;
  for (const month of lastMonths(new Date())) {
    const [year, number] = month.split('-').map(Number);
    const lastDay = new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10);
    try {
      const { total_count: value } = await Fetch(
        `https://api.github.com/search/commits?q=author:sylvainmetayer+author-date:${month}-01..${lastDay}&per_page=1`,
        { duration: '60d', type: 'json', fetchOptions: { headers } },
      );
      if (!Number.isFinite(value)) throw new Error('unexpected answer');
      months.push({ label: month, value });
    } catch (error) {
      console.warn(`[githubCommits] ${month}: ${error.message}`);
      failed = true;
    }
  }
  return failed ? [] : months;
}
