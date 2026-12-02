// Internal links of a production build: used by scripts/check-links.mjs,
// tested in test/link-check.test.mjs.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ownOrigins = ['https://www.sylvain.dev', 'https://sylvain.dev'];

// Site-relative path of an internal URL, null for an external one
const toPath = url => {
  for (const origin of ownOrigins) {
    if (url.startsWith(origin)) return url.slice(origin.length) || '/';
  }
  return url.startsWith('/') && !url.startsWith('//') ? url : null;
};

const decode = text => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

// _redirects: "from to status", "*" splat at the end of "from" only
const parseRedirects = text => text
  .split('\n')
  .map(line => line.trim())
  .filter(line => line && !line.startsWith('#'))
  .map(line => {
    const [from, to] = line.split(/\s+/);
    return { from, to };
  });

const htmlFilesOf = dir => readdirSync(dir).flatMap(name => {
  const path = join(dir, name);
  if (statSync(path).isDirectory()) return htmlFilesOf(path);
  return name.endsWith('.html') ? [path] : [];
});

// File of the build that answers a path: the file itself, its directory index
// or its .html, null when there is none
const fileFor = (dist, path) => {
  const decoded = decode(path);
  const file = join(dist, decoded);
  const index = join(file, 'index.html');
  if (decoded.endsWith('/')) return existsSync(index) ? index : null;
  if (existsSync(file) && statSync(file).isFile()) return file;
  if (existsSync(index)) return index;
  return existsSync(`${file}.html`) ? `${file}.html` : null;
};

// Where a URL ends up: { file, fragment } in the build, { external: true }
// when a redirect leaves the site, null when nothing answers. The fragment
// follows the redirects unless a target brings its own, as browsers do.
const locate = (dist, redirects, url, seen = new Set()) => {
  const [beforeFragment, ...rest] = url.split('#');
  const fragment = rest.join('#');
  const path = beforeFragment.split('?')[0] || '/';
  const file = fileFor(dist, path);
  if (file) return { file, fragment };
  if (seen.has(path)) return null;
  seen.add(path);
  const rule = redirects.find(({ from }) =>
    from.endsWith('*') ? path.startsWith(from.slice(0, -1)) : path === from
  );
  if (!rule) return null;
  const target = toPath(rule.to);
  if (target === null) return { external: true };
  return locate(dist, redirects, target.includes('#') || !fragment ? target : `${target}#${fragment}`, seen);
};

const idsOf = html => new Set(
  [...html.matchAll(/\s(?:id|name)="([^"]*)"/g)].map(([, id]) => id.replaceAll('&amp;', '&'))
);

// An empty fragment and "top" scroll to the top of any page; what follows
// ":~:" is a directive for the browser (text fragments), not part of the id
const hasAnchor = (ids, fragment) => {
  const id = fragment.split(':~:')[0];
  return !id || id.toLowerCase() === 'top' || ids.has(id) || ids.has(decode(id));
};

// What is wrong with an internal URL: 'lien' when nothing answers it, 'ancre'
// when the page it reaches has no such id, null when all is well
const problemOf = (build, url) => {
  const target = locate(build.dist, build.redirects, url);
  if (!target) return 'lien';
  if (!target.file?.endsWith('.html')) return null;
  if (!build.ids.has(target.file)) build.ids.set(target.file, idsOf(readFileSync(target.file, 'utf8')));
  return hasAnchor(build.ids.get(target.file), target.fragment) ? null : 'ancre';
};

const linkLabels = { lien: 'lien cassé', ancre: 'ancre absente' };
const redirectLabels = { lien: 'cible absente', ancre: 'ancre absente' };

const attribute = /\s(?:href|src)="([^"]+)"/g;
const pageErrors = (build, file) => {
  const page = relative(build.dist, file);
  const errors = [];
  for (const [, raw] of readFileSync(file, 'utf8').matchAll(attribute)) {
    const url = raw.replaceAll('&amp;', '&');
    // A bare fragment links to an anchor of the page itself
    const path = url.startsWith('#') ? `/${page}${url}` : toPath(url);
    const found = path && problemOf(build, path);
    if (found) errors.push(`${page}: ${linkLabels[found]} ${url}`);
  }
  return errors;
};

const redirectErrors = build => build.redirects.flatMap(({ from, to }) => {
  const path = toPath(to);
  const found = path && problemOf(build, path);
  return found ? [`_redirects: ${redirectLabels[found]} ${from} -> ${to}`] : [];
});

// Checks the build in `dist`: every internal href/src resolves (file, directory
// index or _redirects rule) and its fragment, if any, is an id of the target
// page; every internal _redirects target resolves; every URL of `published`
// still resolves. Returns the problems found, without duplicates.
export function checkLinks(dist, published = []) {
  const htmlFiles = htmlFilesOf(dist);
  const redirectsFile = join(dist, '_redirects');
  const redirects = existsSync(redirectsFile) ? parseRedirects(readFileSync(redirectsFile, 'utf8')) : [];
  const build = { dist, redirects, ids: new Map() };

  const errors = [
    ...htmlFiles.flatMap(file => pageErrors(build, file)),
    ...redirectErrors(build),
    ...published
      .filter(url => !locate(dist, redirects, url))
      .map(url => `URL publiée perdue : ${url}`),
  ];
  return { errors: [...new Set(errors)], pages: htmlFiles.length, redirects: redirects.length };
}
