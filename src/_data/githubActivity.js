import { lastMonths } from '../11ty/today.js';

// My GitHub commits per month over the last twelve months over, shown on
// /today/ (GraphQL, only with GITHUB_TOKEN; the production one reads public
// repositories only, a local one may count private commits too). Left out
// when GitHub does not answer, like the stars of the projects (githubRepos.js).
const USER = 'sylvainmetayer';
const { GITHUB_TOKEN } = process.env;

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
      headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, 'Content-Type': 'application/json' },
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
  return { commits: await commits(lastMonths(new Date())) };
}
