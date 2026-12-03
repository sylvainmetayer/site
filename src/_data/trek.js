import { pangolinHeaders } from '../11ty/pangolin.js';
import { freshFetch, sourceFailed } from '../11ty/source-failed.js';
import { pastTrips, tripCountries } from '../11ty/trips.js';
import { country } from '../11ty/countries.js';
import { countryAt } from '../11ty/world-map.js';

// Travel totals from my TREK instance (its read-only API, GET /api/v1/stats),
// shown on /voyages/. Only the totals are kept: the answer also names the last
// and the next trip, which stay private. Then the dates of the past trips
// (GET /api/v1/trips, src/11ty/trips.js) and the countries of their places
// (GET /api/v1/trips/{id}?include=places, only the country of each point is
// kept), when the build may read them; without, the page goes without them.
// Without TREK_URL and TREK_API_KEY (local and preview builds) there are none.
// If TREK does not answer the totals, the production build stops (see
// sourceFailed).
const { TREK_URL, TREK_API_KEY } = process.env;

export default async function trek() {
  if (!TREK_URL || !TREK_API_KEY) return null;
  const get = path => freshFetch(new URL(path, TREK_URL.replace(/\/?$/, '/')).href, {
    duration: '1d',
    type: 'json',
    fetchOptions: { headers: { ...pangolinHeaders('TREK'), Authorization: `Bearer ${TREK_API_KEY}` } },
  });
  try {
    const stats = await get('api/v1/stats');
    const totals = {
      trips: stats.total_trips,
      countries: stats.total_countries,
      cities: stats.total_cities,
      days: stats.total_days,
      km: stats.total_distance_km,
    };
    if (!Object.values(totals).every(Number.isFinite)) throw new Error('unexpected answer');
    // Past trips are a bonus: a key without the scope (403), or Pangolin not
    // letting the route through, leaves them out without stopping the build
    // The reason also goes in a comment of /voyages/: the build log of Pages
    // does not show it
    let tripsError = '';
    const allowed = error => {
      tripsError = error.message;
      console.warn(`[trek] trips: ${error.message}`);
      return null;
    };
    // .catch after .then: an answer of another shape throws in pastTrips too
    const trips = (await get('api/v1/trips').then(body => pastTrips(body.trips, new Date())).catch(allowed)) ?? [];
    for (const trip of trips) {
      const detail = await get(`api/v1/trips/${encodeURIComponent(trip.id)}?include=places`).then(body => tripCountries(body, countryAt).map(country)).catch(allowed);
      trip.countries = detail ?? [];
      delete trip.id;
    }
    // One line in the build log: an empty timeline must say why (none read, none over)
    console.log(`[trek] ${trips.length} past trips, ${trips.filter(trip => trip.countries.length).length} with countries`);
    return { ...totals, pastTrips: trips, tripsError };
  } catch (error) {
    return sourceFailed('trek', error.message, null);
  }
}
