import Fetch from '@11ty/eleventy-fetch';
import { pangolinHeaders } from '../11ty/pangolin.js';
import { sourceFailed } from '../11ty/source-failed.js';

// Travel totals from my TREK instance (its read-only API, GET /api/v1/stats),
// shown on /voyages/. Only the totals are kept: the answer also names the last
// and the next trip, which stay private. Without TREK_URL and TREK_API_KEY
// (local and preview builds) there are none. If TREK does not answer, the
// production build stops (see sourceFailed).
const { TREK_URL, TREK_API_KEY } = process.env;

export default async function trek() {
  if (!TREK_URL || !TREK_API_KEY) return null;
  try {
    const stats = await Fetch(new URL('api/v1/stats', TREK_URL.replace(/\/?$/, '/')).href, {
      duration: '1d',
      type: 'json',
      fetchOptions: { headers: { ...pangolinHeaders('TREK'), Authorization: `Bearer ${TREK_API_KEY}` } },
    });
    const totals = {
      trips: stats.total_trips,
      countries: stats.total_countries,
      cities: stats.total_cities,
      days: stats.total_days,
      km: stats.total_distance_km,
    };
    if (!Object.values(totals).every(Number.isFinite)) throw new Error('unexpected answer');
    return totals;
  } catch (error) {
    return sourceFailed('trek', error.message, null);
  }
}
