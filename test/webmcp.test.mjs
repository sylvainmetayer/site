// Tools for the AI agents of a browser (src/js/webmcp.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markdownUrl, search, tools } from '../src/js/webmcp.js';

const origin = 'https://www.sylvain.dev';
const entries = [
  { t: 'Notes', u: '/notes/', k: 'page', b: 'ansible' },
  { t: 'Configurer un serveur avec Ansible', u: '/article/ansible/', k: 'article', d: '2018', b: 'secrets chiffrés' },
  { t: 'Thème sombre', a: 'theme:dark', k: 'action', s: 'ansible' },
];

test('webmcp: search, all words, titles first, no action', () => {
  assert.deepEqual(search(entries, 'ansible', origin).map(({ url }) => url), [`${origin}/article/ansible/`, `${origin}/notes/`]);
  assert.deepEqual(search(entries, 'SECRETS chiffres', origin), [{ title: entries[1].t, url: `${origin}/article/ansible/`, kind: 'article', detail: '2018' }]);
  assert.deepEqual(search(entries, 'ansible absent', origin), []);
  assert.deepEqual(search(entries, ' ', origin), []);
  assert.deepEqual(search(entries, ' ? ', origin), []);
  assert.equal(search(entries, 'l’Ansible, secrets ?', origin).length, 1);
  assert.equal(search(entries, 'article ansible', origin).length, 1);
  assert.equal(search([{ t: 'Cœur', u: '/a/' }], 'coeur', origin).length, 1);
  assert.equal(search([{ t: 'A', u: '/a/', b: 'oeuvre' }], 'œuvre', origin).length, 1);
});

test('webmcp: only the articles of the site can be read', async () => {
  assert.equal(markdownUrl('/article/ansible/', origin), '/article/ansible/index.md');
  assert.equal(markdownUrl(`${origin}/en/article/ansible/?a=1#b`, origin), '/en/article/ansible/index.md');
  for (const url of ['https://example.org/article/ansible/', '/uses/', '/article/../cv/', '/article/a/b/', '//example.org/article/a/', 'javascript:alert(1)', undefined]) {
    assert.equal(markdownUrl(url, origin), null, String(url));
  }
  const loaded = [];
  const [, read] = tools({ index: '/search.json', origin, load: async url => { loaded.push(url); return '# A'; } });
  assert.equal(await read.execute({ url: '/article/ansible/' }), '# A');
  await read.execute({ url: 'https://example.org/' });
  assert.deepEqual(loaded, ['/article/ansible/index.md']);
});
