// Commands of the terminal page (src/js/terminal.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShell } from '../src/js/terminal.js';
import text from '../src/_data/terminal.json' with { type: 'json' };

const entries = [
  { t: 'Accueil', u: '/', k: 'page' },
  { t: 'talks', u: '/talks/', k: 'page' },
  { t: 'Ce que j\'utilise', u: '/uses/', k: 'page' },
  { t: 'Configuration d\'un serveur avec Ansible', u: '/article/ansible/', k: 'article', d: '2018', b: 'playbook fail2ban' },
  { t: 'Les étés', u: '/article/anniversaire/', k: 'article' },
  { t: 'SOPS', u: '/talks/#sops', k: 'talk' },
  { t: 'Thème sombre', a: 'theme:dark', k: 'action' },
];
const shell = (load = async url => `# ${url}`) => createShell({ entries, text, load });
const names = result => result.lines[0].map(part => part.text);
const session = async (sh, ...lines) => {
  let result;
  for (const line of lines) result = await sh.run(line);
  return result;
};

test('terminal: ls and cd over the directories made from the URLs', async () => {
  const sh = shell();
  assert.deepEqual(names(await sh.run('ls')), ['articles/', 'talks/', 'index', 'uses']);
  assert.deepEqual(names(await sh.run('ls articles')), ['ansible', 'anniversaire']);
  assert.deepEqual(names(await session(sh, 'cd articles', 'ls')), ['ansible', 'anniversaire']);
  assert.equal(sh.prompt(), '~/articles $');
  assert.deepEqual(names(await session(sh, 'cd ../talks', 'ls')), ['sops']);
  await sh.run('cd');
  assert.equal(sh.prompt(), '~ $');
  for (const line of ['cd ..', 'cd nope', 'cd uses', 'ls nope', 'cat', 'cat talks', 'cat nope', 'open nope', 'open articles/nope', 'open articles', 'cat nope/articles/ansible', 'cd talks/talks/talks', 'grep', 'theme pink', 'nope', 'constructor']) {
    const { lines, open, theme } = await sh.run(line);
    assert.ok(lines.length === 1 && typeof lines[0] === 'string' && !open && !theme, line);
  }
  assert.equal(sh.prompt(), '~ $');
});

test('terminal: cat, open, grep and theme', async () => {
  const sh = shell();
  assert.equal((await sh.run('cat articles/ansible')).lines[0], '# /article/ansible/index.md');
  assert.equal((await shell(async () => { throw new Error('404'); }).run('cat articles/ansible')).lines.at(-1), text.unavailable);
  assert.equal((await sh.run('cat uses')).lines[0], 'Ce que j\'utilise');
  assert.equal((await sh.run('open ~/talks/sops')).open, '/talks/#sops');
  assert.equal((await sh.run('open talks')).open, '/talks/');
  assert.equal((await session(sh, 'cd talks', 'open sops')).open, '/talks/#sops');
  assert.equal((await sh.run('grep PLAYBOOK serveur')).lines[0][0].url, '/article/ansible/');
  assert.equal((await sh.run('grep etes')).lines[0][0].url, '/article/anniversaire/');
  assert.equal((await sh.run('grep sombre')).lines.length, 1);
  assert.equal((await sh.run('theme dark')).theme, 'dark');
  assert.equal((await sh.run('grep l\'playbook')).lines[0][0].url, '/article/ansible/');
  const ligature = createShell({ entries: [{ t: 'Œuvre', u: '/uses/', k: 'page' }], text });
  assert.equal((await ligature.run('grep oeuvre')).lines[0][0].url, '/uses/');
});

test('terminal: Tab completes as far as the names allow', async () => {
  const sh = shell();
  assert.equal(sh.complete('cat articles/an'), 'cat articles/an');
  assert.equal(sh.complete('cat articles/ans'), 'cat articles/ansible');
  assert.equal(sh.complete('cd ta'), 'cd talks/');
  assert.equal(sh.complete('op'), 'open');
  assert.equal(sh.complete('open zz'), 'open zz');
  assert.equal(sh.complete(''), '');
  assert.equal(sh.complete('theme d'), 'theme dark');
  await sh.run('cd articles');
  assert.equal(sh.complete('cat anni'), 'cat anniversaire');
});
