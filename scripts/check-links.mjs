// Checks a production build (dist/) for broken internal links and lost URLs.
// Cloudflare Pages has no build plugin for this, so CI runs it after the build.
//
//   node scripts/check-links.mjs [dist]
//
// - every internal href/src of every HTML page resolves (file, directory index
//   or _redirects rule), and its #fragment is an id of the target page;
// - every internal _redirects target resolves;
// - every URL listed in scripts/published-urls.txt still resolves. Add a line
//   there when a page goes live; remove one only with a redirect in place.
import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { checkLinks } from './lib/link-check.mjs';

// The build directory must be inside the repository
const dist = resolve(process.argv[2] || 'dist');
if (!dist.startsWith(process.cwd() + sep)) {
  throw new Error(`${dist} : le dossier du build doit être dans le dépôt`);
}
if (!existsSync(resolve(dist, '_redirects'))) {
  throw new Error(`${dist}/_redirects absent : le build est incomplet`);
}

const published = readFileSync(new URL('./published-urls.txt', import.meta.url), 'utf8')
  .split('\n')
  .map(line => line.trim())
  .filter(line => line && !line.startsWith('#'));

const { errors, pages, redirects } = checkLinks(dist, published);
if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} problème(s) sur ${pages} pages.`);
  process.exit(1);
}
console.log(`OK : ${pages} pages, ${redirects} redirections, ${published.length} URLs publiées.`);
