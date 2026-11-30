import Fetch from '@11ty/eleventy-fetch';
import { pangolinHeaders } from '../11ty/pangolin.js';
import { frenchCountries } from '../11ty/countries.js';

// Countries I have been to, from my Dawarich instance (its location history,
// GET /api/v1/countries/visited), shown on /pays/. Only the country names are
// kept: no date, no city, no point. Without DAWARICH_URL and DAWARICH_API_KEY
// (local and preview builds), or if Dawarich does not answer, there are none.
const { DAWARICH_URL, DAWARICH_API_KEY } = process.env;

export default async function dawarich() {
  if (!DAWARICH_URL || !DAWARICH_API_KEY) return [];
  try {
    // The whole history, up to the end of today: the same URL all day, so the cache holds
    const url = new URL('api/v1/countries/visited', DAWARICH_URL.replace(/\/?$/, '/'));
    url.searchParams.set('start_at', '0');
    url.searchParams.set('end_at', String(Math.floor(new Date().setUTCHours(23, 59, 59, 0) / 1000)));
    const { countries } = await Fetch(url.href, {
      duration: '1d',
      type: 'json',
      fetchOptions: { headers: { ...pangolinHeaders('DAWARICH'), Authorization: `Bearer ${DAWARICH_API_KEY}` } },
    });
    return frenchCountries(countries.map(country => country.name).filter(Boolean));
  } catch (error) {
    console.warn(`[dawarich] ${error.message}`);
    return [];
  }
}
