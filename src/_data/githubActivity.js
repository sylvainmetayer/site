import Fetch from '@11ty/eleventy-fetch';
import { lastMonths } from '../11ty/today.js';

// My GitHub activity over the last twelve months over, shown on /today/:
// pull requests merged in other people's repositories (REST API, no token
// needed), and commits per month (GraphQL, only with GITHUB_TOKEN; the
// production one reads public repositories only, a local one may count
// private commits too). A part GitHub does not answer for is left out, like
// the stars of the projects (githubRepos.js).
const USER = 'sylvainmetayer';
const { GITHUB_TOKEN } = process.env;
const headers = GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {};

// Public repositories only, out of mine and out of the organizations I am a
// public member of (work, school): contributions to other people's projects.
// is:public also keeps a token that sees private repositories (a local build)
// from counting them.
async function mergedPullRequests(months) {
  const [year, month] = months.at(-1).split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  const get = url => Fetch(url, { duration: '1d', type: 'json', fetchOptions: { headers } });
  try {
    const orgs = await get(`https://api.github.com/users/${USER}/orgs`);
    const owners = [USER, ...orgs.map(org => org.login)].map(owner => `-user:${owner}`).join(' ');
    const q = `is:pr is:merged is:public author:${USER} ${owners} merged:${months[0]}-01..${lastDay}`;
    const body = await get(`https://api.github.com/search/issues?q=${encodeURIComponent(q)}&per_page=100`);
    // One page of the search: more would be a silently short chart
    if (body.total_count > body.items.length) throw new Error('more than 100 pull requests');
    return body.items.map(item => item.pull_request.merged_at);
  } catch (error) {
    console.warn(`[githubActivity] pull requests: ${error.message}`);
    return null;
  }
}

// totalCommitContributions of each month, in one query (an alias per month)
async function commits(months) {
  if (!GITHUB_TOKEN) return null;
  const fields = months.map((month, i) => {
    const [year, m] = month.split('-').map(Number);
    const to = new Date(Date.UTC(year, m, 1) - 1000).toISOString();
    return `m${i}: contributionsCollection(from: "${month}-01T00:00:00Z", to: "${to}") { totalCommitContributions }`;
  });
  try {
    const response = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: `{ user(login: "${USER}") { ${fields.join(' ')} } }` }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { data } = await response.json();
    const rows = months.map((month, i) => ({ label: month, value: data.user[`m${i}`].totalCommitContributions }));
    if (!rows.every(row => Number.isFinite(row.value))) throw new Error('unexpected answer');
    return rows;
  } catch (error) {
    console.warn(`[githubActivity] commits: ${error.message}`);
    return null;
  }
}

export default async function githubActivity() {
  const months = lastMonths(new Date());
  const [pullRequests, commitsByMonth] = await Promise.all([mergedPullRequests(months), commits(months)]);
  return { pullRequests, commits: commitsByMonth };
}
