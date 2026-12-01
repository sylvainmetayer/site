import { countriesFrom } from '../11ty/countries.js';

// Countries I have been to, shown on /pays/: a JSON array of English names in
// VISITED_COUNTRIES, e.g. ["France","Germany"], kept by hand in the homelab
// (tofu/site) and set on the production build only. Nothing is fetched. Without
// it (local and preview builds), or if it is not such an array, there are none.
export default () => countriesFrom(process.env.VISITED_COUNTRIES);
