import { pangolinHeaders } from '../11ty/pangolin.js';
import { freshFetch, sourceFailed, missingVariables } from '../11ty/source-failed.js';
import { dawarichStats } from '../11ty/today.js';

// Distances, cities and countries from my Dawarich instance (its API,
// GET /api/v1/stats), shown on /today/. Only aggregates of the months and
// years already over are kept (src/11ty/today.js): never a point, never the
// current month. Without DAWARICH_URL and DAWARICH_API_KEY (local and preview
// builds) there are none. If Dawarich does not answer, the production build
// stops (see sourceFailed).
const { DAWARICH_URL, DAWARICH_API_KEY } = process.env;

export default async function dawarich() {
  if (missingVariables('dawarich', ['DAWARICH_URL', 'DAWARICH_API_KEY'])) return null;
  try {
    const stats = await freshFetch(new URL('api/v1/stats', DAWARICH_URL.replace(/\/?$/, '/')).href, {
      duration: '1d',
      type: 'json',
      fetchOptions: { headers: { ...pangolinHeaders('DAWARICH'), Authorization: `Bearer ${DAWARICH_API_KEY}` } },
    });
    return dawarichStats(stats, new Date());
  } catch (error) {
    return sourceFailed('dawarich', error.message, null);
  }
}
