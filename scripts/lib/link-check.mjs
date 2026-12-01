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

// Checks the build in `dist`: every internal href/src resolves (file, directory
// index or _redirects rule) and its fragment, if any, is an id of the target
// page; every internal _redirects target resolves; every URL of `published`
// still resolves. Returns the problems found, without duplicates.
export function checkLinks(dist, published = []) {
  const htmlFiles = [];
  (function walk(dir) {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name.endsWith('.html')) htmlFiles.push(path);
    }
  })(dist);

  const redirectsFile = join(dist, '_redirects');
  const redirects = existsSync(redirectsFile) ? parseRedirects(readFileSync(redirectsFile, 'utf8')) : [];

  const fileFor = path => {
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
  const locate = (url, seen = new Set()) => {
    const [beforeFragment, ...rest] = url.split('#');
    const fragment = rest.join('#');
    const path = beforeFragment.split('?')[0] || '/';
    const file = fileFor(path);
    if (file) return { file, fragment };
    if (seen.has(path)) return null;
    seen.add(path);
    const rule = redirects.find(({ from }) =>
      from.endsWith('*') ? path.startsWith(from.slice(0, -1)) : path === from
    );
    if (!rule) return null;
    const target = toPath(rule.to);
    if (target === null) return { external: true };
    return locate(target.includes('#') || !fragment ? target : `${target}#${fragment}`, seen);
  };

  const idsByFile = new Map();
  const idsOf = file => {
    if (!idsByFile.has(file)) {
      const html = readFileSync(file, 'utf8');
      idsByFile.set(file, new Set(
        [...html.matchAll(/\s(?:id|name)="([^"]*)"/g)].map(([, id]) => id.replaceAll('&amp;', '&'))
      ));
    }
    return idsByFile.get(file);
  };

  // An empty fragment and "top" scroll to the top of any page; what follows
  // ":~:" is a directive for the browser (text fragments), not part of the id
  const hasAnchor = (file, fragment) => {
    const id = fragment.split(':~:')[0];
    if (!id || id.toLowerCase() === 'top' || !file.endsWith('.html')) return true;
    const ids = idsOf(file);
    return ids.has(id) || ids.has(decode(id));
  };

  const errors = [];

  const attribute = /\s(?:href|src)="([^"]+)"/g;
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    const page = relative(dist, file);
    for (const [, raw] of html.matchAll(attribute)) {
      const url = raw.replaceAll('&amp;', '&');
      // Link to an anchor of the page itself
      if (url.startsWith('#')) {
        if (!hasAnchor(file, url.slice(1))) errors.push(`${page}: ancre absente ${url}`);
        continue;
      }
      const path = toPath(url);
      if (path === null) continue;
      const target = locate(path);
      if (!target) errors.push(`${page}: lien cassé ${url}`);
      else if (target.file && !hasAnchor(target.file, target.fragment)) errors.push(`${page}: ancre absente ${url}`);
    }
  }

  for (const { from, to } of redirects) {
    const path = toPath(to);
    if (path === null) continue;
    const target = locate(path);
    if (!target) errors.push(`_redirects: cible absente ${from} -> ${to}`);
    else if (target.file && !hasAnchor(target.file, target.fragment)) errors.push(`_redirects: ancre absente ${from} -> ${to}`);
  }

  for (const url of published) {
    if (!locate(url)) errors.push(`URL publiée perdue : ${url}`);
  }

  return { errors: [...new Set(errors)], pages: htmlFiles.length, redirects: redirects.length };
}
