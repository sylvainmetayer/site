import Fetch from '@11ty/eleventy-fetch';
import { lastMonths } from '../11ty/today.js';

// My commits in public repositories for each of the last 12 months over
// (GitHub search API), shown on /today/: [{ label: 'YYYY-MM', value }], or []
// unless every month is known. A month over no longer changes: its answer is
// kept 60 days in the build cache (an expired copy serves if GitHub refuses).
// `is:public`: a token that reads private repositories would count them too.
// Without GITHUB_TOKEN the API allows 10 searches a minute, fewer than the 12
// of an empty cache: the next build then completes the list.
export default async function githubCommits() {
  const headers = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  const months = [];
  let failed = false;
  for (const month of lastMonths(new Date())) {
    const [year, number] = month.split('-').map(Number);
    const lastDay = new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10);
    const url = `https://api.github.com/search/commits?q=author:sylvainmetayer+is:public+author-date:${month}-01..${lastDay}&per_page=1`;
    try {
      // A function, not the URL: a search GitHub cut short (incomplete_results,
      // a 200 with a partial count) must not be kept 60 days
      const { value } = await Fetch(async () => {
        const response = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const answer = await response.json();
        if (answer.incomplete_results || !Number.isFinite(answer.total_count)) throw new Error('incomplete answer');
        return { value: answer.total_count };
      }, { requestId: url, duration: '60d', type: 'json' });
      months.push({ label: month, value });
    } catch (error) {
      console.warn(`[githubCommits] ${month}: ${error.message}`);
      failed = true;
    }
  }
  return failed ? [] : months;
}
