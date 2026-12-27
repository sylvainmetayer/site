// Path of the site page a webmention targets (src/_data/webmentions.js)
import { readdirSync, readFileSync } from 'node:fs';
import matter from 'gray-matter';
import { baseSlug, isEnglishFile } from './i18n.js';

const withSlash = path => (path.endsWith('/') ? path : `${path}/`);

// Old URLs redirected to an article (src/_redirects) keep their mentions...
const manual = readFileSync(new URL('../_redirects', import.meta.url), 'utf8')
  .split('\n')
  .map(line => line.trim().split(/\s+/))
  .filter(([from, to]) => from && to && from.startsWith('/') && to.startsWith('/'))
  .map(([from, to]) => [withSlash(from), withSlash(to.split('#')[0])]);

// ...and so do the short links and the old URLs in the front matter of the articles (src/redirects.njk)
const posts = new URL('../posts/', import.meta.url);
const fromPosts = readdirSync(posts)
  .filter(file => file.endsWith('.md'))
  .flatMap(file => {
    const { short, redirect_from: old } = matter(readFileSync(new URL(file, posts), 'utf8')).data;
    const path = `${isEnglishFile(file) ? '/en' : ''}/article/${baseSlug(file.slice(0, -3))}/`;
    // A wrong value is left to the front matter check, which names it
    return [old || [], short ? `/s/${short}` : []].flat().filter(from => typeof from === 'string' && from).map(from => [withSlash(from), path]);
  });

const redirects = new Map([...fromPosts, ...manual]);

// Whatever the host the mention was sent for (apex, www, old Netlify domain)
export function targetPath(target) {
  try {
    const path = withSlash(new URL(target).pathname);
    return redirects.get(path) || path;
  } catch {
    return null;
  }
}
