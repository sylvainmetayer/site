// Unit tests of the build helpers: npm test (node --test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import matter from 'gray-matter';
import { wrap } from '../src/11ty/og-image.js';
import { mastodonAccount } from '../src/11ty/fediverse.js';
import { pangolinHeaders } from '../src/11ty/pangolin.js';
import markdown from '../src/utils/markdown.js';
import check from '../src/11ty/front-matter.js';
import { targetPath } from '../src/11ty/target-path.js';
import { frenchCountries } from '../src/11ty/countries.js';
import { concerts } from '../src/11ty/concerts.js';
import { pastTrips, tripCountries } from '../src/11ty/trips.js';
import { CITIES, countryAt, sessionCities, worldMap } from '../src/11ty/world-map.js';
import talks from '../src/_data/talks.json' with { type: 'json' };
import { bars, countByYear, dawarichStats, lastMonths } from '../src/11ty/today.js';
import { playlistVideos } from '../src/11ty/playlist.js';
import { searchWords } from '../src/11ty/search-words.js';
import { toc } from '../src/11ty/toc.js';
import { JSDOM } from 'jsdom';
import { videoLength } from '../src/11ty/shortcodes/youtube.js';
import { markAbbreviations } from '../src/transforms/abbreviations.js';

test('wrap: words kept whole, at most 4 lines, ellipsis when cut', () => {
  assert.deepEqual(wrap('a b c', 3), ['a b', 'c']);
  const lines = wrap('un deux trois quatre cinq six sept huit', 9);
  assert.equal(lines.length, 4);
  assert.ok(lines[3].endsWith('…'));
});

test('mastodonAccount: @user@instance only', () => {
  assert.deepEqual(mastodonAccount('@me@piaille.fr'), { user: 'me', instance: 'piaille.fr', url: 'https://piaille.fr/@me' });
  assert.equal(mastodonAccount('https://piaille.fr/@me'), null);
  assert.equal(mastodonAccount(''), null);
});

test('markdown: callouts become notes with a translated title', () => {
  const fr = markdown.render('> [!WARNING]\n> Attention', { lang: 'fr' });
  assert.match(fr, /<div class="callout callout-warning" role="note">/);
  assert.match(fr, /<p class="callout-title">Attention<\/p>/);
  assert.match(markdown.render('> [!TIP]\n> x', { lang: 'en' }), /callout-title">Tip</);
  assert.match(markdown.render('> a quote', {}), /<blockquote>/);
});

test('markdown: code blocks get classes, no inline style, file name and options', () => {
  const html = markdown.render('```js {2} title="a.js" showLineNumbers\nconst a = 1;\nconst b = 2;\n```', {});
  assert.ok(!html.includes('style='));
  assert.match(html, /^<div class="code-title">a\.js<\/div>/);
  assert.match(html, /class="shiki sylvain-dev line-numbers"/);
  assert.match(html, /class="line highlighted"/);
  assert.match(html, /class="tok-[0-9a-f]{6}/);
});

test('checkPostFrontMatter: names every invalid field', () => {
  const page = { date: new Date('2020-01-01') };
  assert.doesNotThrow(() => check({ title: 'Ok', date: page.date, page, tags: ['devops', 'k8s'], short: 'tf' }));
  assert.doesNotThrow(() => check({ title: 'Brouillon', date: page.date, page, socialImage: false }));
  assert.throws(() => check({ title: 'Sans date', page }), /date : obligatoire/);
  assert.throws(() => check({ title: 'Date vide', date: null, page }), /date : obligatoire/);
  assert.doesNotThrow(() => check({ title: 'Brouillon sans date', draft: true, page }));
  assert.doesNotThrow(() => check({ title: 'En bref', date: page.date, page, tldr: ['Un point.', 'Un autre.'] }));
  assert.doesNotThrow(() => check({ title: 'Champs vides du CMS', date: page.date, page, tldr: [], tags: [], short: '', series: '', canonical: '', original: null }));
  assert.throws(() => check({ title: 'En bref', date: page.date, page, tldr: 'pas une liste' }), /tldr : liste de phrases/);
  assert.throws(() => check({ title: 'Brouillon ?', date: page.date, page, draft: null }), /draft : true ou false/);
  assert.throws(() => check({ title: 'IA', date: page.date, page, aiAssisted: 'oui' }), /aiAssisted : true ou false/);
  assert.throws(() => check({ title: '', date: page.date, page, tags: ['Bad Tag'], canonical: 'dev.to/x' }), /title.*tags.*canonical/);
});

test('targetPath: old URLs and short links lead to their article, whatever the host', () => {
  assert.equal(targetPath('https://www.sylvain.dev/s/kdvc'), '/article/kdrive-version-cleaner/');
  assert.equal(targetPath('https://sylvain.dev/blog/l-effet-parthenay/'), '/article/l-effet-parthenay/');
  assert.equal(targetPath('https://www.sylvain.dev/article/ansible'), '/article/ansible/');
  assert.equal(targetPath('not a url'), null);
});

test('videoLength: clock on the thumbnail, words for screen readers', () => {
  assert.deepEqual(videoLength(2727), { clock: '45:27', words: '45 min' });
  assert.deepEqual(videoLength(10190), { clock: '2:49:50', words: '2 h 50 min' });
  assert.deepEqual(videoLength(20), { clock: '0:20', words: '1 min' });
});

test('markAbbreviations: first occurrence only, whole words, language of the text, not in code', () => {
  const { document } = new JSDOM(`<main><p>API et PHP7 MÉTAYER</p><p lang="en">API <code>CSS</code> CSS</p></main>`).window;
  markAbbreviations(document, {
    API: { fr: 'interface', en: 'interface (en)' },
    CSS: { fr: 'feuilles de style', en: 'style sheets' },
    PHP: { fr: 'php', en: 'php' },
    TAYER: { fr: 'x', en: 'x' },
  });
  const abbrs = [...document.querySelectorAll('abbr')].map(abbr => `${abbr.textContent}=${abbr.title}`);
  assert.deepEqual(abbrs, ['API=interface', 'CSS=style sheets']);
});

test('vcard: escaped text, CRLF, social profiles', async () => {
  const { vcard } = await import('../src/11ty/vcard.js');
  const card = vcard(
    { authorName: 'Jo DOE', role: 'Dev, ops; et plus', location: 'Talence', authorEmail: 'a@b.c', url: 'https://x.dev', shortDesc: 'd', mastodon: '@jo@bdx.town', bluesky: 'x.dev' },
    [{ label: 'dev.to', url: 'https://dev.to/jo' }],
  );
  assert.ok(card.startsWith('BEGIN:VCARD\r\nVERSION:4.0\r\n') && card.endsWith('END:VCARD\r\n'));
  assert.match(card, /\r\nN:DOE;Jo;;;\r\n/);
  assert.ok(card.includes('\r\nTITLE:Dev\\, ops\\; et plus\r\n'));
  assert.match(card, /X-SOCIALPROFILE;TYPE=devto:https:\/\/dev\.to\/jo\r\n/);
  assert.match(card, /X-SOCIALPROFILE;TYPE=mastodon:https:\/\/bdx\.town\/@jo\r\n/);
  assert.match(card, /\r\nURL;TYPE=devto:https:\/\/dev\.to\/jo\r\n/);
  assert.match(vcard({ authorName: 'Jo', url: 'https://x.dev' }, [{ label: 'é', url: 'https://y.dev' }]), /\r\nX-SOCIALPROFILE:https:\/\/y\.dev\r\n/);
  const bare = vcard({ authorName: 'Jo DOE', url: 'https://x.dev' });
  assert.doesNotMatch(bare, /undefined|TITLE|ADR|NOTE|EMAIL/);
});

test('socialProfiles: links, then Mastodon and Bluesky when set', async () => {
  const { socialProfiles } = await import('../src/11ty/fediverse.js');
  assert.deepEqual(socialProfiles({ mastodon: '@jo@bdx.town', bluesky: 'x.dev' }, [{ label: 'github', url: 'https://github.com/jo', icon: 'github' }]), [
    { label: 'github', url: 'https://github.com/jo' },
    { label: 'mastodon', url: 'https://bdx.town/@jo' },
    { label: 'bluesky', url: 'https://bsky.app/profile/x.dev' },
  ]);
  assert.deepEqual(socialProfiles({}), []);
});

test('freshrss: OPML kept, anything else dropped without logging the URL', async t => {
  process.env.FRESHRSS_OPML_URL = 'https://rss.example/?t=secret';
  process.env.FRESHRSS_ACCESS_TOKEN_ID = 'id';
  process.env.FRESHRSS_ACCESS_TOKEN = 'token';
  const { default: freshrss } = await import(`../src/_data/freshrss.js?${Date.now()}`);
  const warnings = [];
  t.mock.method(console, 'warn', message => warnings.push(message));
  let sent;
  let answer;
  // One mock for the three answers: mocking fetch three times left a fake one in place for the next tests
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = options.headers;
    return answer;
  });
  const reply = (body, status = 200) => { answer = new Response(body, { status }); };
  reply('<?xml version="1.0"?><opml version="2.0"><body/></opml>');
  assert.match(await freshrss(), /<opml version/);
  assert.deepEqual(sent, { 'P-Access-Token-Id': 'id', 'P-Access-Token': 'token' });
  reply('<!DOCTYPE html><html>login</html>');
  assert.equal(await freshrss(), '');
  reply('<opml/>', 401);
  assert.equal(await freshrss(), '');
  assert.deepEqual(warnings, ['[freshrss] not an OPML document', '[freshrss] HTTP 401']);
  for (const name of ['FRESHRSS_OPML_URL', 'FRESHRSS_ACCESS_TOKEN_ID', 'FRESHRSS_ACCESS_TOKEN']) delete process.env[name];
});

test('frenchCountries: French names, sorted, unknown names kept', () => {
  assert.deepEqual(frenchCountries(['United Kingdom', 'Germany', 'France', 'Atlantis', 'germany']).map(country => country.name), ['Allemagne', 'Atlantis', 'France', 'Royaume-Uni']);
  assert.deepEqual(frenchCountries(['France', 'Atlantis', 'Germany', 'United Kingdom']).map(country => country.flag), ['🇩🇪', '', '🇫🇷', '🇬🇧']);
});

test('pangolinHeaders: the access token of one resource, or nothing', () => {
  assert.deepEqual(pangolinHeaders('TREK', { TREK_ACCESS_TOKEN_ID: '7', TREK_ACCESS_TOKEN: 'secret' }), { 'P-Access-Token-Id': '7', 'P-Access-Token': 'secret' });
  assert.deepEqual(pangolinHeaders('TREK', { TREK_ACCESS_TOKEN_ID: '7' }), {});
});

test('concerts: one show per day and city, newest first, headliner first, tapes not counted', () => {
  const setlist = (eventDate, artist, songs) => ({
    eventDate,
    url: `https://www.setlist.fm/${artist}`,
    artist: { name: artist },
    venue: { id: 'v1', name: 'Le Zénith', city: { name: 'Toulouse' } },
    sets: { set: [{ song: songs }] },
  });
  const shows = concerts([
    setlist('05-09-2019', 'Old', [{ name: 'a' }]),
    setlist('23-05-2023', 'Opener', [{ name: 'a' }, { name: 'intro', tape: true }, { name: 'outro', tape: true }]),
    setlist('23-05-2023', 'Headliner', [{ name: 'a' }, { name: 'b' }]),
    { ...setlist('23-05-2023', 'Empty', []), sets: {}, venue: { id: 'v2', name: 'Scène 2', city: { name: 'Toulouse' } } },
  ]);
  assert.equal(shows[0].venue, 'Le Zénith / Scène 2');
  assert.deepEqual(shows.map(show => [show.date, show.year, show.artists.map(artist => artist.name)]), [
    ['2023-05-23', '2023', ['Headliner', 'Opener', 'Empty']],
    ['2019-09-05', '2019', ['Old']],
  ]);
});

test('blogroll: feeds of an OPML, sorted, web links only', async () => {
  const { blogroll } = await import('../src/11ty/blogroll.js');
  const opml = `<?xml version="1.0"?><opml version="2.0"><body><outline text="IT">
    <outline text="Zed" type="rss" xmlUrl="https://z.example/feed?a=1&amp;b=2" htmlUrl="https://z.example/"/>
    <outline text="Alpha" type="rss" xmlUrl="https://a.example/feed"/>
    <outline text="Evil" type="rss" xmlUrl="https://e.example/feed" htmlUrl="javascript:alert(1)"/>
  </outline></body></opml>`;
  assert.deepEqual(blogroll(opml), [
    { title: 'Alpha', url: 'https://a.example/feed', feed: 'https://a.example/feed' },
    { title: 'Zed', url: 'https://z.example/', feed: 'https://z.example/feed?a=1&b=2' },
  ]);
  assert.deepEqual(blogroll(''), []);
});

test('playlistVideos: only the videos no session links to, newest first', () => {
  const entry = (id, title, date) => `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title><published>${date}T10:00:00+00:00</published></entry>`;
  const xml = `<feed><title>Talks</title>${entry('aaaaaaaaaaa', 'Known', '2024-01-01')}${entry('bbbbbbbbbbb', 'Old &amp; new', '2023-05-02')}${entry('ccccccccccc', 'Latest', '2025-03-04')}</feed>`;
  const talks = [{ sessions: [{ video: 'https://www.youtube.com/watch?v=aaaaaaaaaaa&list=PL1' }, { slides: 'https://example.org' }] }];
  assert.deepEqual(playlistVideos(xml, talks), [
    { title: 'Latest', date: '2025-03-04', url: 'https://www.youtube.com/watch?v=ccccccccccc' },
    { title: 'Old & new', date: '2023-05-02', url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb' },
  ]);
});

test('getReadingTime counts words, not tags', async () => {
  const { default: helpers } = await import('../src/_data/helpers.js');
  const code = '<span class="tok-a">x</span> '.repeat(400);
  assert.equal(helpers.getReadingTime(code), 2);
  assert.equal(helpers.getReadingTime('<p></p>'), 1);
  assert.equal(helpers.getReadingTime('mot <a>lien</a>, '.repeat(200)), 2);
});

test('sourceFailed stops the production build only', async () => {
  const { sourceFailed } = await import('../src/11ty/source-failed.js');
  assert.throws(() => sourceFailed('trek', 'HTTP 502', null, { CF_PAGES: '1', CF_PAGES_BRANCH: 'main' }), /\[trek\] HTTP 502/);
  assert.deepEqual(sourceFailed('trek', 'HTTP 502', [], { CF_PAGES: '1', CF_PAGES_BRANCH: 'feat/x' }), []);
  assert.equal(sourceFailed('trek', 'HTTP 502', null, {}), null);
});

test('retryAfter429: one more try after a 429, none after another error', async () => {
  const { retryAfter429 } = await import('../src/11ty/source-failed.js');
  const failing = (message, calls = { count: 0 }) => [calls, async () => { if (calls.count++ === 0) throw new Error(message); return 'ok'; }];
  const [refused, afterRefusal] = failing('Bad response for https://api.example/x (429): Too Many Requests');
  assert.equal(await retryAfter429(afterRefusal, 0), 'ok');
  assert.equal(refused.count, 2);
  const [down, afterOutage] = failing('Bad response for https://api.example/x (502): Bad Gateway');
  await assert.rejects(retryAfter429(afterOutage, 0), /502/);
  assert.equal(down.count, 1);
});

test('freshFetch: an answer kept too long is an error, a recent one is not', async () => {
  const { createServer } = await import('node:http');
  const { rmSync } = await import('node:fs');
  const { AssetCache } = await import('@11ty/eleventy-fetch');
  const { freshFetch } = await import('../src/11ty/source-failed.js');
  let requests = 0;
  // The source is down for good
  const server = createServer((request, response) => {
    requests++;
    response.writeHead(403).end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}/attended`;
  const options = { duration: '1s', type: 'json', directory: '.cache-test-fresh-fetch' };
  try {
    // A copy kept before the outage (eleventy-fetch keeps one instance per URL: it cannot be asked twice)
    await new AssetCache(url, options.directory, options).save({ concerts: 2 }, 'json');
    await new Promise(resolve => setTimeout(resolve, 1200));
    // The copy has expired and the request is refused: it is still answered while recent enough
    assert.deepEqual(await freshFetch(url, options), { concerts: 2 });
    assert.equal(requests, 1);
    await assert.rejects(freshFetch(url, options, 500), /no answer since \d{4}-\d{2}-\d{2}/);
  } finally {
    server.close();
    rmSync(options.directory, { recursive: true, force: true });
  }
});

test('today: twelve months over, the current one left out', () => {
  const months = lastMonths(new Date('2026-01-15T00:00:00Z'));
  assert.equal(months.length, 12);
  assert.equal(months[0], '2025-01');
  assert.equal(months.at(-1), '2025-12');
  assert.deepEqual(countByYear(['2024-05-01', '2025-01-01', '2025-02-01']),
    [{ label: '2025', value: 2 }, { label: '2024', value: 1 }]);
  assert.deepEqual(bars([{ value: 5 }, { value: 10 }]).map(row => row.share), [50, 100]);
  assert.deepEqual(bars([{ value: 0 }]).map(row => row.share), [0]);
});

test('today: Dawarich gives months and years over only', () => {
  const stats = {
    yearlyStats: [
      { year: 2026, totalDistanceKm: 900, totalCountriesVisited: 3, totalCitiesVisited: 9, monthlyDistanceKm: { november: 120, december: 777 } },
      { year: 1979, totalDistanceKm: 0, totalCountriesVisited: 1, totalCitiesVisited: 0, monthlyDistanceKm: {} },
      { year: 2025, totalDistanceKm: 500, totalCountriesVisited: 2, totalCitiesVisited: 7, monthlyDistanceKm: { december: 40 } },
    ],
  };
  const { months, years } = dawarichStats(stats, new Date('2026-12-03T00:00:00Z'));
  assert.deepEqual(months.at(-1), { label: '2026-11', value: 120 });
  assert.deepEqual(months[0], { label: '2025-12', value: 40 });
  assert.ok(!months.some(row => row.label === '2026-12'));
  assert.deepEqual(years, [{ year: 2025, km: 500, cities: 7, countries: 2, value: 500, share: 100 }]);
  assert.throws(() => dawarichStats({ yearlyStats: [{ year: 2025, totalDistanceKm: 'x' }] }, new Date('2026-12-03T00:00:00Z')));
});

test('pastTrips: dates only, trips over before the current month, newest first', () => {
  const trips = [
    { title: 'Secret', start_date: '2026-11-28', end_date: '2026-12-02' },
    { id: 2, title: 'Toscane', start_date: '2024-06-14', end_date: '2024-06-22' },
    { id: 3, title: 'Japon', start_date: '2025-03-01', end_date: '2025-03-01' },
    { title: 'Sans dates', start_date: null, end_date: null },
  ];
  assert.deepEqual(pastTrips(trips, new Date('2026-12-03T00:00:00Z')), [
    { id: 3, start: '2025-03-01', year: '2025', days: 1 },
    { id: 2, start: '2024-06-14', year: '2024', days: 9 },
  ]);
});

test('world map: the country of a point, visited countries filled', () => {
  assert.equal(countryAt(4.35, 50.85), 'BE');
  assert.equal(countryAt(-3.19, 55.95), 'GB');
  assert.equal(countryAt(-30, 40), '');
  // Small countries, out of the 1:110m map: found, and drawn as a dot
  assert.equal(countryAt(103.82, 1.35), 'SG');
  assert.equal(countryAt(14.5, 35.9), 'MT');
  assert.equal(worldMap(['MT']).match(/<circle class="visited"/g).length, 1);
  // Across the antimeridian (Fiji)
  assert.equal(countryAt(178.4, -18.1), 'FJ');
  const svg = worldMap(['FR']);
  assert.equal(svg.match(/class="visited"/g).length, 1);
  assert.ok(!worldMap(['']).includes('class="visited"'));
  assert.ok(svg.startsWith('<svg') && svg.includes('aria-hidden="true"'));
});

test('tripCountries: countries of the planned places, once each', () => {
  const trip = {
    days: [
      { places: [{ lat: 50.85, lng: 4.35 }, { lat: 51.21, lng: 3.22 }, { lat: null, lng: null }] },
      { places: [{ lat: 48.85, lng: 2.35 }] },
    ],
    unplanned_places: [{ lat: 35.68, lng: 139.69 }],
  };
  assert.deepEqual(tripCountries(trip, countryAt), ['BE', 'FR']);
});

test('missingVariables: an empty variable stops the production build only', async () => {
  const { missingVariables } = await import('../src/11ty/source-failed.js');
  const production = { CF_PAGES: '1', CF_PAGES_BRANCH: 'main' };
  assert.equal(missingVariables('trek', ['A', 'B'], { A: 'x', B: 'y', ...production }), false);
  assert.throws(() => missingVariables('trek', ['A', 'B'], { A: 'x', B: '', ...production }), /\[trek\] empty or missing: B/);
  assert.equal(missingVariables('trek', ['A'], { CF_PAGES: '1', CF_PAGES_BRANCH: 'feat' }), true);
  assert.throws(() => missingVariables('trek', ['A'], { A: ' \n', ...production }), /empty or missing: A/);
  assert.equal(missingVariables('trek', ['A'], {}), true);
});

test('searchWords: words of the page once, without accents, tags nor link targets', () => {
  assert.equal(searchWords('Récupérer un `mysqldump`, [récupérer](https://caché.example/chemin) {# secret #}{{ global.url }}'), 'recuperer mysqldump');
  assert.equal(searchWords('Un <a href="/x/">lien</a> vers https://exemple.fr/page <!-- todo --> docker-compose.yml.'), 'lien vers docker-compose.yml');
  assert.equal(searchWords('Merci <3\nnœud <<< fin > ok {% raw %}{% fa_svg %}{% endraw %}'), 'merci noeud fin fa_svg');
  assert.equal(searchWords(''), '');
});

test('projects: a page (`points`) exists in both languages, with its screenshot', () => {
  const read = file => matter(readFileSync(`src/projets/${file}`, 'utf8')).data;
  for (const file of readdirSync('src/projets').filter(name => name.endsWith('.md') && !name.endsWith('.en.md'))) {
    const translation = file.replace('.md', '.en.md');
    const [french, english] = [read(file), existsSync(`src/projets/${translation}`) ? read(translation) : {}];
    assert.equal(french.points?.length ?? 0, english.points?.length ?? 0, file);
    for (const { screenshot, screenshotAlt } of [french, english]) {
      assert.ok(!screenshot || (existsSync(`src${screenshot}`) && screenshotAlt), `${file}: screenshot`);
    }
  }
});

test('talks: every city of a session has its place on the map', () => {
  const cities = sessionCities(talks.talks);
  assert.ok(cities.length);
  assert.deepEqual(cities.map(city => city.address).filter(address => !CITIES[address]), []);
});

test('toc: h3 under the h2 before it, headings without id or text and comments left out, text kept escaped', () => {
  assert.equal(toc('<p>no heading</p><h2>no id</h2>'), undefined);
  assert.equal(
    toc('<h3 id="intro">Intro</h3><h2 id="a" tabindex="-1"><a href="#a">A &amp; <code>b</code></a></h2><h3 id="a1">A1 #2<sup class="footnote-ref"><a href="#fn1">1</a></sup></h3><h4 id="deep">Deep</h4><h2 id="b">B</h2>'),
    '<div class="toc-nav"><ol><li><a href="#intro">Intro</a></li><li><a href="#a">A &amp; b</a><ol><li><a href="#a1">A1 #2</a></li></ol></li><li><a href="#b">B</a></li></ol></div>'
  );
  assert.equal(
    toc('<h2 id="a">A</h2><!-- <h2 id="old">Old</h2> --><h2><img></h2><h3 id=\'b\'>B</h3><h2 id="-1"><img></h2>'),
    '<div class="toc-nav"><ol><li><a href="#a">A</a></li><li><a href="#b">B</a></li></ol></div>'
  );
});
