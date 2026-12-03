import { setTimeout as wait } from 'node:timers/promises';
import { concerts } from '../11ty/concerts.js';
import { freshFetch, retryAfter429, sourceFailed, missingVariables } from '../11ty/source-failed.js';

// Concerts marked "I was there" on setlist.fm (https://api.setlist.fm), shown
// on /concerts/. Without SETLISTFM_API_KEY and SETLISTFM_USER (local and
// preview builds) there are none. If setlist.fm does not answer, the
// production build stops (see sourceFailed).
const { SETLISTFM_API_KEY, SETLISTFM_USER } = process.env;

export default async function setlistfm() {
  if (missingVariables('setlistfm', ['SETLISTFM_API_KEY', 'SETLISTFM_USER'])) return [];
  const setlists = [];
  try {
    let total = Infinity;
    for (let page = 1; setlists.length < total; page++) {
      // setlist.fm refuses bursts (429), and one refused page empties /concerts/
      if (page > 1) await wait(600);
      const body = await retryAfter429(() => freshFetch(`https://api.setlist.fm/rest/1.0/user/${encodeURIComponent(SETLISTFM_USER)}/attended?p=${page}`, {
        // Two days: with the build cache of Cloudflare Pages (.cache/ kept between
        // builds), most builds ask setlist.fm nothing, which refuses bursts (429).
        // With that cache, a failed request is answered with the expired copy:
        // the page stays, and freshFetch stops the build after three days of it
        duration: '2d',
        type: 'json',
        fetchOptions: { headers: { 'x-api-key': SETLISTFM_API_KEY, Accept: 'application/json' } },
      }));
      if (!body.setlist?.length) break;
      total = body.total;
      setlists.push(...body.setlist);
    }
  } catch (error) {
    // setlist.fm also answers 404 while no concert is marked: with concerts
    // marked, a 404 is a failure like another (wrong user, API change)
    return sourceFailed('setlistfm', error.message, []);
  }
  return concerts(setlists);
}
