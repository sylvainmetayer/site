import { createHash } from 'node:crypto';
import { transformSync } from 'esbuild';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import matter from 'gray-matter';
import markdownIt from 'markdown-it';
import QRCode from 'qrcode';
import rssPlugin from '@11ty/eleventy-plugin-rss';

import indexnow from './src/11ty/indexnow.js';
import filters from './src/11ty/filters/index.js';
import baseline from './src/11ty/shortcodes/baseline.js';
import youtube from './src/11ty/shortcodes/youtube.js';
import { mastodonAccount } from './src/11ty/fediverse.js';
import { bars, countByYear } from './src/11ty/today.js';
import { cityMap, cityName, sessionCities, worldMap } from './src/11ty/world-map.js';
import { searchWords } from './src/11ty/search-words.js';
import { toc } from './src/11ty/toc.js';
import parseTransform from './src/transforms/parse-transform.js';
import markdownLibrary from './src/utils/markdown.js';
import site from './src/_data/site.json' with { type: 'json' };
import helpers from './src/_data/helpers.js';
import i18n from './src/_data/i18n.js';
import { DEFAULT_LANG, baseSlug, isEnglishFile, otherLang, translationIndex, urlIndex } from './src/11ty/i18n.js';

// Cloudflare Pages builds: production on main, preview elsewhere. Set here rather
// than as project env vars (homelab tofu/site), so the repository owns it.
if (!process.env.ELEVENTY_ENV && process.env.CF_PAGES) {
  process.env.ELEVENTY_ENV = process.env.CF_PAGES_BRANCH === 'main' ? 'production' : 'preview';
}

const passthroughItems = {
  'src/_headers': '_headers',
  'src/feed.xsl': 'feed.xsl',
  // Served on the old apex origin by Pangolin, see the file header.
  'src/service-worker-retired.js': 'service-worker-retired.js',
  'src/images': 'images',
  // Requested at the root by browsers and feed readers that ignore <link rel="icon">
  'src/images/icons/favicon.ico': 'favicon.ico',
  'src/uploads': 'uploads',
  // Fonts are self-hosted to respect `font-src 'self'`.
  'node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2':
    'fonts/jetbrains-mono-latin-wght-normal.woff2',
  'node_modules/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2':
    'fonts/ibm-plex-sans-latin-wght-normal.woff2',
  'node_modules/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-italic.woff2':
    'fonts/ibm-plex-sans-latin-wght-italic.woff2',
  // Static weights for the CV PDF (/cv/pdf/): Chromium turns variable fonts into Type 3
  // fonts in PDFs, which applicant tracking systems read badly
  ...Object.fromEntries([
    'ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2',
    'ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff2',
    'ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2',
    'ibm-plex-sans/files/ibm-plex-sans-latin-700-normal.woff2',
    'jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2',
    'jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2',
  ].map(file => [`node_modules/@fontsource/${file}`, `fonts/cv/${file.split('/').pop()}`])),
};

// Inline CSS and /js/v/ scripts are minified, except under `eleventy --serve`
// where they stay readable in the browser tools
const minify = (code, loader) => (process.env.ELEVENTY_RUN_MODE === 'serve' ? code : transformSync(code, { loader, minify: true }).code);

const byNewest = (a, b) => b.date - a.date;

// English translations are `*.en.md` files next to the French ones: the French
// collections leave them out, English pages map items with the `translated` filter
const isFrench = item => !isEnglishFile(item.inputPath);

export default function eleventyConfig(config) {
  Object.entries(filters).forEach(([name, filter]) => {
    config.addFilter(name, filter);
  });

  config.addTransform('parse', parseTransform);

  config.addNunjucksAsyncShortcode('baseline', baseline);
  config.addNunjucksAsyncShortcode('youtube', youtube);

  config.addPassthroughCopy(passthroughItems);

  config.addWatchTarget('src/_includes/partials/service-worker.js');

  const isStarredPost = post => post.data.star;

  config.addCollection('posts', collection => {
    return collection.getFilteredByGlob('./src/posts/*.md').filter(isFrench).sort(byNewest);
  });

  // English translations of the articles, newest first (/en/feed.xml, neighbours)
  config.addCollection('postsEn', collection => {
    return collection.getFilteredByGlob('./src/posts/*.en.md').sort(byNewest);
  });

  // Every article for the English pages: its translation when there is one,
  // the French original otherwise (/en/articles/, English home page)
  config.addCollection('postsAllEn', collection => {
    const translations = new Map(collection.getFilteredByGlob('./src/posts/*.en.md')
      .map(post => [post.data.translationKey, post]));
    return collection.getFilteredByGlob('./src/posts/*.md')
      .filter(isFrench)
      .sort(byNewest)
      .map(post => translations.get(post.data.translationKey) || post);
  });

  config.addCollection('postFeed', collection => {
    return collection.getFilteredByGlob('./src/posts/*.md')
      .filter(isFrench)
      .sort(byNewest)
      .slice(0, site.maxPostsPerPage);
  });

  config.addCollection('starFeed', collection => {
    return collection.getFilteredByGlob('./src/posts/*.md')
      .filter(isFrench)
      .filter(isStarredPost)
      .sort(byNewest)
      .slice(0, site.maxPostsPerPage);
  });

  // Short notes (src/notes/), newest first: /notes/
  config.addCollection('notes', collection => {
    return collection.getFilteredByGlob('./src/notes/*.md').sort(byNewest);
  });

  config.addCollection('work', collection => {
    return collection.getFilteredByGlob('./src/work/*.md')
      .filter(isFrench)
      .sort((a, b) => b.data.start - a.data.start);
  });

  config.addCollection('projets', collection => {
    return collection.getFilteredByGlob('./src/projets/*.md')
      .filter(isFrench)
      .sort((a, b) => b.data.year - a.data.year || a.data.title.localeCompare(b.data.title));
  });

  // Items whose front matter `key` is truthy
  config.addFilter('withData', (items, key) => items.filter(item => item.data[key]));

  // Display name of the site hosting a URL: "LinkedIn", "dev.to", or the host name
  // without www or a language subdomain (fr.linkedin.com)
  const siteNames = { 'linkedin.com': 'LinkedIn', 'medium.com': 'Medium' };
  config.addFilter('siteName', url => {
    let labels;
    try {
      labels = new URL(url).hostname.split('.');
    } catch {
      // Not an absolute URL (typed without https:// in the CMS): show it as is
      return url;
    }
    if (labels.length > 2 && /^(www|[a-z]{2})$/.test(labels[0])) labels.shift();
    const host = labels.join('.');
    return siteNames[host] || host;
  });

  // URL without scheme, www or trailing slash, for display: "github.com/sylvainmetayer"
  config.addFilter('displayUrl', url => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''));

  // Distinct values of `key` across items, in order of first appearance
  config.addFilter('uniqueValues', (items, key) => [...new Set(items.map(item => item[key]))]);

  // Tags used by posts, sorted (the same ones that get a /tags/<tag>/ page)
  const postTags = posts => [...new Set(posts.flatMap(post => post.data.tags || []))].sort((a, b) => a.localeCompare(b));
  config.addFilter('postTags', postTags);

  // The tags of the French articles, one /tags/<tag>/ page each (src/tags.njk)
  config.addCollection('postTagList', collection => postTags(collection.getFilteredByGlob('./src/posts/*.md').filter(isFrench)));

  // Pages listed on the sitemap page (/plan/, /en/sitemap/): the HTML pages of a
  // language, without articles, notes and tags (listed apart), the later pages
  // of a list or the print version of the CV
  config.addFilter('sitePages', (all, lang) => all
    .filter(item => typeof item.url === 'string' && item.url.endsWith('/') && item.data.lang === lang && item.data.title)
    .filter(item => !/^\/(en\/)?article\/|^\/tags\/.|^\/notes\/.|\/pdf\/$/.test(item.url))
    .filter(item => !item.data.pagination?.pageNumber)
    .sort((a, b) => a.url.localeCompare(b.url)));

  // Charts of /today/ (src/11ty/today.js): dates counted per year (dates, or
  // items with the date in `key`), and each row's share of the highest value
  const dates = (items, key) => items.map(item => key ? item[key] : item);
  config.addFilter('perYear', (items, key) => countByYear(dates(items, key)));
  // Items dated (in `key`, YYYY-MM-DD) before the current month, like the rest of /today/
  config.addFilter('beforeThisMonth', (items, key) => {
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10);
    return items.filter(item => item[key] < monthStart);
  });
  config.addFilter('bars', bars);
  // SVG world map of /pays/, the countries ({ code }) of the list filled
  config.addFilter('worldMap', countries => worldMap(countries.map(country => country.code)));
  // Map and names of the cities of the talks
  config.addFilter('talksMap', (talks, lang) => cityMap(sessionCities(talks), lang));
  config.addFilter('talkCities', (talks, lang) => sessionCities(talks).map(city => cityName(city.address, lang)));
  // 23979 → « 23 979 », French thousands separator
  config.addFilter('number', value => Math.round(value).toLocaleString('fr-FR'));

  // The first `count` items of a list
  config.addFilter('head', (items, count) => items.slice(0, count));

  // Items whose front matter `key` equals `value`
  config.addFilter('whereData', (items, key, value) => items.filter(item => item.data[key] === value));

  // Interface string of the page language (src/_data/i18n.js), French when the
  // English one is missing: {{ 'posts.count' | t({ count: 3 }) }}. With a
  // `count`, a key that has `.one` and `.other` forms takes the matching one.
  config.addFilter('t', function (key, options, lang) {
    const values = options || {};
    const language = lang || this.ctx?.lang || DEFAULT_LANG;
    const plural = `${key}.${values.count === 1 ? 'one' : 'other'}`;
    const form = 'count' in values && plural in i18n.fr ? plural : key;
    const text = i18n[language]?.[form] ?? i18n.fr[form];
    if (text === undefined) throw new Error(`Texte d'interface inconnu : ${form}`);
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in values ? values[name] : match));
  });

  // Items (posts, projects, work) in the language of the page: each one is
  // replaced by its translation when there is one, and kept otherwise
  config.addFilter('translated', function (items, all, lang) {
    const language = lang || this.ctx?.lang || DEFAULT_LANG;
    if (language === DEFAULT_LANG) return items;
    const index = translationIndex(all);
    return items.map(item => index.get(item.data.translationKey)?.[language] || item);
  });

  // The same page in the other language, if it has one (a published page):
  // {% set alternate = translationKey | alternate(collections.all) %}
  config.addFilter('alternate', function (key, all, lang) {
    if (!key) return null;
    const language = lang || this.ctx?.lang || DEFAULT_LANG;
    const other = translationIndex(all).get(key)?.[otherLang(language)];
    return other?.url ? other : null;
  });

  // A link to a page of the site, in the language of the page: the URL of its
  // translation when there is one, otherwise the page itself with its language,
  // so the template can say it is in French. { url, lang }
  config.addFilter('localLink', function (url, all, lang) {
    const language = lang || this.ctx?.lang || DEFAULT_LANG;
    const target = urlIndex(all).get(url);
    if (!target) return { url, lang: language };
    const translation = translationIndex(all).get(target.data.translationKey)?.[language];
    return translation?.url ? { url: translation.url, lang: language } : { url, lang: target.data.lang };
  });

  // One line of Markdown without the <p> (comments of src/_data/links.json)
  // No raw HTML here: the notes of the Karakeep bookmarks come through an API
  const inlineMarkdown = markdownIt({ breaks: true, linkify: true, typographer: true });
  config.addFilter('markdownInline', text => inlineMarkdown.renderInline(text));
  // Inline Markdown as plain text (JSON-LD): emphasis and code marks dropped.
  // shortcut: links stay as [text](url), strip them if a tldr point ever has one
  config.addFilter('markdownText', text => text.replaceAll('*', '').replaceAll('`', ''));

  // "@user@instance" -> { user, instance, url } (src/_data/site.json `mastodon`)
  config.addFilter('mastodonAccount', mastodonAccount);

  // JSON for a <script type="application/ld+json">: "<" escaped so a value
  // cannot close the script element
  config.addFilter('jsonLd', value => JSON.stringify(value, (_key, item) => item ?? undefined).replace(/</g, '\\u003c'));

  // /js/x.js -> /js/v/x.<hash>.js: a minified copy named after its content, written to
  // dist/js/v/ at the end of the build, the only copy published. Those names
  // are cached as immutable (src/_headers).
  const hashes = new Map();
  config.on('eleventy.before', () => hashes.clear());
  config.addFilter('hashed', path => {
    if (!hashes.has(path)) hashes.set(path, createHash('sha256').update(readFileSync(`src${path}`)).digest('hex').slice(0, 10));
    return path.replace(/^\/js\/(.+)\.js$/, `/js/v/$1.${hashes.get(path)}.js`);
  });
  config.on('eleventy.after', ({ directories }) => {
    mkdirSync(`${directories.output}js/v`, { recursive: true });
    for (const [path, hash] of hashes) {
      writeFileSync(`${directories.output}${path.slice(1).replace(/^js\/(.+)\.js$/, `js/v/$1.${hash}.js`)}`, minify(readFileSync(`src${path}`, 'utf8'), 'js'));
    }
  });

  config.on('eleventy.after', ({ directories }) => indexnow(directories.output, helpers.url()));

  // Size in kilobytes of a file of the site, rounded up: '/uploads/CV-METAYER-Sylvain.pdf' -> 87
  config.addFilter('fileSizeKb', path => Math.ceil(statSync(`src${path}`).size / 1024));

  // The same stylesheet is inlined in every page: minified once per build
  const minifiedCss = new Map();
  config.on('eleventy.before', () => minifiedCss.clear());
  config.addFilter('cssmin', css => {
    if (!minifiedCss.has(css)) minifiedCss.set(css, minify(css, 'css'));
    return minifiedCss.get(css);
  });

  // QR code of a URL, as an SVG (print version of the articles)
  config.addAsyncFilter('qrSvg', url => QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }));

  // Body of a Markdown file, without its front matter (src/article-markdown.njk)
  // and without the {% raw %} markers, which only exist for Nunjucks.
  // {% youtube 'id', 'Titre', 212 %} becomes a link to the video.
  // shortcut: other shortcodes ({% baseline %}) stay as written, render them if an article uses one.
  config.addFilter('rawMarkdown', inputPath => matter(readFileSync(inputPath, 'utf8')).content
    .replace(/\{%-?\s*(end)?raw\s*-?%\}/g, '')
    .replace(/\{%-?\s*youtube\s+(["'])([\w-]{11})\1\s*,\s*(["'])(.*?)\3(?:\s*,\s*\d+)?\s*-?%\}/g,
      (_, _q, id, _q2, title) => `[${title.replace(/\\(["'])/g, '$1')}](https://www.youtube.com/watch?v=${id})`)
    .trim());

  // Up to `count` posts sharing the most tags with the one at `url`, newest first
  // on a tie; posts without a shared tag, in `exclude` (backlinks) or in the same
  // series (already listed above the article) are left out
  config.addFilter('related', (posts, url, exclude = [], count = 3) => {
    const current = posts.find(post => post.url === url);
    const tags = new Set(current?.data.tags || []);
    return posts
      .filter(post => post.url !== url && !exclude.includes(post))
      .filter(post => !current?.data.series || post.data.series !== current.data.series)
      .map(post => ({ post, shared: (post.data.tags || []).filter(tag => tags.has(tag)).length }))
      .filter(({ shared }) => shared > 0)
      .sort((a, b) => b.shared - a.shared || b.post.date - a.post.date)
      .slice(0, count)
      .map(({ post }) => post);
  });

  // The `count` posts most visited (src/_data/popularPaths.js: article slugs,
  // the French and English views of an article added up, most visited first)
  config.addFilter('popular', (posts, slugs, count = 5) => {
    const rank = new Map(slugs.map((slug, index) => [slug, index]));
    return posts
      .filter(post => rank.has(baseSlug(post.fileSlug)))
      .sort((a, b) => rank.get(baseSlug(a.fileSlug)) - rank.get(baseSlug(b.fileSlug)))
      .slice(0, count);
  });

  // Posts whose Markdown body links to the article `slug` (in either language):
  // rawInput, without front matter, templateContent is not ready for every page yet
  config.addFilter('backlinks', (posts, slug) => {
    const link = new RegExp(`/article/${slug}(/|#|\\)|"|$)`, 'm');
    return posts.filter(post => baseSlug(post.fileSlug) !== slug && link.test(post.rawInput));
  });

  // Words of the body of a page, for the search index
  config.addFilter('searchWords', searchWords);

  // Slug shared by an entry and its translation: anchors, search index
  config.addFilter('baseSlug', baseSlug);

  // Posts grouped by publication year, newest first: [{ year, posts }]
  config.addFilter('groupByYear', posts => {
    const groups = new Map();
    posts.forEach(post => {
      const year = post.date.getFullYear();
      if (!groups.has(year)) groups.set(year, []);
      groups.get(year).push(post);
    });
    return [...groups].map(([year, items]) => ({ year, posts: items }));
  });

  config.addPlugin(rssPlugin);
  config.addFilter('toc', toc);

  config.setLibrary('md', markdownLibrary);

  config.setFrontMatterParsingOptions({
    excerpt: true,
    excerpt_separator: '---'
  });

  return {
    templateFormats: ['md', 'njk'],
    markdownTemplateEngine: 'njk',
    htmlTemplateEngine: 'njk',
    dir: {
      input: 'src',
      output: 'dist'
    }
  };
}
