import { pangolinHeaders } from '../11ty/pangolin.js';
import { freshFetch, sourceFailed, missingVariables } from '../11ty/source-failed.js';
import { frenchCountries } from '../11ty/countries.js';

// Countries I have been to, shown on /pays/ and /today/: those of my Dawarich
// location history (GET /api/v1/countries/visited, English names), up to the
// end of the last month over, like the rest of /today/. Without DAWARICH_URL
// and DAWARICH_API_KEY (local and preview builds) there are none. If Dawarich
// does not answer, the production build stops (see sourceFailed).
const { DAWARICH_URL, DAWARICH_API_KEY } = process.env;

export default async function visitedCountries() {
  if (missingVariables('visitedCountries', ['DAWARICH_URL', 'DAWARICH_API_KEY'])) return [];
  const now = new Date();
  const url = new URL('api/v1/countries/visited', DAWARICH_URL.replace(/\/?$/, '/'));
  url.searchParams.set('start_at', '0');
  url.searchParams.set('end_at', String(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) / 1000 - 1));
  try {
    const body = await freshFetch(url.href, {
      duration: '1d',
      type: 'json',
      fetchOptions: { headers: { ...pangolinHeaders('DAWARICH'), Authorization: `Bearer ${DAWARICH_API_KEY}` } },
    });
    if (!Array.isArray(body.countries) || !body.countries.every(country => typeof country.name === 'string')) throw new Error('unexpected answer');
    const names = body.countries.map(country => country.name).filter(Boolean);
    // A name without a code is shown as written, without flag: most likely an alias to add
    names.filter(name => !frenchCountries([name])[0].code).forEach(name => console.warn(`[visitedCountries] unknown country: ${name}`));
    return frenchCountries(names);
  } catch (error) {
    return sourceFailed('visitedCountries', error.message, []);
  }
}
