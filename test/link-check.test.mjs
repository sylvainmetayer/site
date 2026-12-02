// Unit tests of the internal link check (scripts/lib/link-check.mjs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkLinks } from '../scripts/lib/link-check.mjs';

// A build made of the given files, checked then removed
const check = (files, published = []) => {
  const dist = mkdtempSync(join(tmpdir(), 'link-check-'));
  try {
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(dist, path)), { recursive: true });
      writeFileSync(join(dist, path), content);
    }
    return checkLinks(dist, published).errors;
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
};

const talks = '<h1 id="page-title">Talks</h1><ol><li id="sops-clean-up-your-plaintext-secrets">SOPS</li><li id="déjà-vu">y</li></ol>';

test('checkLinks: a fragment must be an id of the target page', () => {
  const errors = check({
    'en/talks/index.html': talks,
    'index.html': [
      '<a href="/en/talks/#sops-clean-up-your-plaintext-secrets">ok</a>',
      '<a href="/en/talks/#sops-passez-un-savon-a-vos-secrets-en-clair">id of the French page</a>',
      '<a href="https://www.sylvain.dev/en/talks/#nope">absolute</a>',
      '<a href="/en/talks#page-title">without the trailing slash</a>',
      '<a href="/en/talks/#d%C3%A9j%C3%A0-vu">percent-encoded</a>',
      '<a href="/en/talks/?a=1&amp;b=2#page-title">query string</a>',
    ].join(''),
  });
  assert.deepEqual(errors, [
    'index.html: ancre absente /en/talks/#sops-passez-un-savon-a-vos-secrets-en-clair',
    'index.html: ancre absente https://www.sylvain.dev/en/talks/#nope',
  ]);
});

test('checkLinks: anchors of the page itself, top of the page and text fragments', () => {
  const errors = check({
    'index.html': '<h2 id="here">x</h2><a href="#here">ok</a><a href="#gone">ko</a><a href="#">top</a><a href="#top">top</a>'
      + '<a href="/#:~:text=x">text fragment</a><a href="/#here:~:text=x">both</a><a href="/#gone:~:text=x">ko</a>',
  });
  assert.deepEqual(errors, ['index.html: ancre absente #gone', 'index.html: ancre absente /#gone:~:text=x']);
});

test('checkLinks: the fragment follows the redirects, unless the target has its own', () => {
  const errors = check({
    '_redirects': [
      '/old/ /en/talks/ 301',
      '/sops /en/talks/#sops-clean-up-your-plaintext-secrets 302',
      '/lost /en/talks/#nope 302',
      '/elsewhere/* https://example.com/:splat 301',
    ].join('\n'),
    'en/talks/index.html': talks,
    'index.html': '<a href="/old/#page-title">ok</a><a href="/old/#nope">ko</a><a href="/sops#ignored">ok</a><a href="/elsewhere/x#y">external</a>',
  });
  assert.deepEqual(errors, [
    'index.html: ancre absente /old/#nope',
    '_redirects: ancre absente /lost -> /en/talks/#nope',
  ]);
});

test('checkLinks: broken links, redirect targets and published URLs, fragments of other files ignored', () => {
  const errors = check({
    '_redirects': '/a /missing/ 301',
    'feed.xml': '<feed/>',
    'index.html': '<a href="/feed.xml#x">not a page</a><a href="/nowhere/#x">ko</a><img src="/img.png">',
  }, ['/', '/feed.xml', '/gone/']);
  assert.deepEqual(errors, [
    'index.html: lien cassé /nowhere/#x',
    'index.html: lien cassé /img.png',
    '_redirects: cible absente /a -> /missing/',
    'URL publiée perdue : /gone/',
  ]);
});
