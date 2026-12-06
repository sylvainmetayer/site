// Structured data of the built pages: npm test, after a build (skipped without dist/).
// Fields search engines ask for, per schema.org type: a missing one used to be
// found by a Search Console e-mail, days after the merge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const REQUIRED = {
  Event: ['name', 'startDate', 'url', 'eventAttendanceMode', 'location', 'description', 'image', 'organizer', 'performer'],
  BlogPosting: ['headline', 'description', 'url', 'datePublished', 'dateModified', 'image', 'author'],
  Person: ['name', 'url'],
  WebSite: ['name', 'url'],
  BreadcrumbList: ['itemListElement'],
};

const built = existsSync('dist/talks/index.html');
const graph = file => {
  const [, json] = readFileSync(file, 'utf8').match(/<script type="application\/ld\+json">(.*?)<\/script>/s) || [];
  assert.ok(json, `${file}: no JSON-LD`);
  return JSON.parse(json)['@graph'];
};
const empty = value => value == null || value === '' || (Array.isArray(value) && !value.length);

// Every node of a known type has its fields, and nothing anywhere is null or empty
const check = (file, node, path = '@graph') => {
  if (Array.isArray(node)) return node.forEach((item, index) => check(file, item, `${path}[${index}]`));
  if (!node || typeof node !== 'object') return;
  for (const field of REQUIRED[node['@type']] || []) {
    assert.ok(!empty(node[field]), `${file}: ${path} (${node['@type']}) has no ${field}`);
  }
  for (const [key, value] of Object.entries(node)) {
    assert.ok(!empty(value), `${file}: ${path}.${key} is empty`);
    check(file, value, `${path}.${key}`);
  }
};

test('JSON-LD: required fields per type on the home page, /talks/ and an article', { skip: !built && 'no dist/: build first' }, () => {
  const article = readdirSync('dist/article').find(slug => existsSync(`dist/article/${slug}/index.html`));
  for (const file of ['dist/index.html', 'dist/talks/index.html', 'dist/en/talks/index.html', `dist/article/${article}/index.html`]) {
    check(file, graph(file));
  }
});

test('JSON-LD: an Event on site has an address, an online one a URL', { skip: !built && 'no dist/: build first' }, () => {
  const events = graph('dist/talks/index.html').filter(node => node['@type'] === 'Event');
  assert.ok(events.length > 0, 'no Event on /talks/');
  for (const { name, startDate, location } of events) {
    const field = location['@type'] === 'VirtualLocation' ? 'url' : 'address';
    assert.ok(location[field], `${name} (${startDate}): location has no ${field}`);
  }
});
