// The terminal of /terminal/ and /en/terminal/: ls, cd, cat, open… over the search
// index (/search.json) and the Markdown version of the articles. createShell() holds the
// commands, without the DOM, for the tests; the page is wired at the end of the file.

const normalize = text => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replaceAll('œ', 'oe').replaceAll('æ', 'ae');

// '/en/article/ansible/' -> ['articles', 'ansible']; '/projets/#ardoise' -> ['projets', 'ardoise'];
// '/uses/' -> ['', 'uses'], a file of the home directory
function place(url) {
  const path = url.replace(/^\/en(?=\/)/, '').replace('/#', '/').split('/').filter(Boolean);
  if (path.length < 2) return ['', path[0] ?? 'index'];
  return [path[0] === 'article' ? 'articles' : path[0], path.at(-1)];
}

// text: the strings of the page. run(line) resolves to
// { lines: [string | [{ text, url }]], clear, open, theme }
export function createShell({ entries, text, load }) {
  const dirs = new Map([['', new Map()]]);
  for (const entry of entries) {
    if (!entry.u || entry.k === 'action') continue;
    const [dir, name] = place(entry.u);
    if (!dirs.has(dir)) dirs.set(dir, new Map());
    dirs.get(dir).set(name, entry);
  }
  let cwd = '';
  const here = () => (cwd ? `~/${cwd}` : '~');

  const fill = (message, values) => message.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
  const fail = (message, name) => ({ lines: [fill(message, { name })] });
  const link = (name, entry) => ({ text: name, url: entry.u });

  // 'articles/ansible', '../talks', '~/uses' -> { dir, name }; null above the home directory
  function resolve(path = '') {
    const absolute = /^[~/]/.test(path);
    const steps = absolute || !cwd ? [] : [cwd];
    for (const step of path.replace(/^~/, '').split('/')) {
      if (step === '..') {
        if (!steps.length) return null;
        steps.pop();
      } else if (step && step !== '.') steps.push(step);
    }
    // The tree has one level of directories: nothing is deeper
    if (steps.length > 2) return null;
    // A name that is both a page and a directory (/talks/) is a directory
    if (steps.length < 2 && dirs.has(steps[0] ?? '')) return { dir: steps[0] ?? '' };
    return { dir: steps.length > 1 ? steps[0] : '', name: steps.at(-1) };
  }

  // The entry behind a path: a page, or the list page of a directory
  function find(path) {
    const target = resolve(path);
    return target && (target.name ? dirs.get(target.dir)?.get(target.name) : dirs.get('').get(target.dir || 'index'));
  }

  const commands = {
    help: () => ({ lines: text.help }),
    pwd: () => ({ lines: [here()] }),
    whoami: () => ({ lines: [text.whoami] }),
    clear: () => ({ clear: true, lines: [] }),
    exit: () => ({ open: dirs.get('').get('index')?.u ?? '/', lines: [] }),
    sudo: () => ({ lines: [text.sudo] }),

    ls(path) {
      const target = resolve(path);
      if (!target) return fail(text.missing, path);
      const files = dirs.get(target.dir);
      if (target.name) return files?.has(target.name) ? { lines: [[link(target.name, files.get(target.name))]] } : fail(text.missing, path);
      const folders = target.dir ? [] : [...dirs.keys()].filter(Boolean).sort((a, b) => a.localeCompare(b)).map(name => ({ text: `${name}/`, cd: name }));
      const pages = [...files].filter(([name]) => target.dir || !dirs.has(name));
      return { lines: [[...folders, ...pages.map(([name, entry]) => link(name, entry))]] };
    },

    cd(path) {
      const target = resolve(path || '~');
      if (!target) return fail(text.missing, path);
      if (target.name) return fail(dirs.get(target.dir)?.has(target.name) ? text.notDirectory : text.missing, path);
      cwd = target.dir;
      return { lines: [] };
    },

    async cat(path) {
      if (!path) return fail(text.usage, 'cat');
      const target = resolve(path);
      if (target && !target.name) return fail(text.isDirectory, path);
      const entry = find(path);
      if (!entry) return fail(text.missing, path);
      const lines = [entry.d ? `${entry.t} (${entry.d})` : entry.t, [{ text: entry.u, url: entry.u }]];
      // Only the articles have a Markdown version
      if (!entry.u.includes('/article/')) return { lines };
      try {
        return { lines: [...(await load(`${entry.u}index.md`)).trimEnd().split('\n'), [{ text: entry.u, url: entry.u }]] };
      } catch {
        return { lines: [...lines, text.unavailable] };
      }
    },

    open(path) {
      if (!path) return fail(text.usage, 'open');
      const entry = find(path);
      if (entry) return { open: entry.u, lines: [entry.u] };
      // /en/ has the tags and the notes, not their list page
      const target = resolve(path);
      return fail(target && !target.name ? text.noPage : text.missing, path);
    },

    grep(...words) {
      const wanted = words.map(normalize).filter(Boolean);
      if (!wanted.length) return fail(text.usage, 'grep');
      const found = entries.filter(entry => {
        if (!entry.u || entry.k === 'action') return false;
        const head = normalize([entry.t, entry.s, entry.d].join(' '));
        return wanted.every(word => {
          if (head.includes(word) || entry.b?.includes(word)) return true;
          // Cut like the index (src/11ty/search-words.js): l'api finds api
          const parts = (word.match(/[a-z0-9][a-z0-9_.-]*[a-z0-9]/g) ?? []).filter(part => part.length > 2);
          return parts.length > 0 && parts.every(part => entry.b?.includes(part));
        });
      });
      return { lines: found.length ? found.map(entry => [{ text: entry.t, url: entry.u }]) : [fill(text.none, { name: words.join(' ') })] };
    },

    theme: name => (['dark', 'light', 'auto'].includes(name) ? { theme: name, lines: [] } : fail(text.usage, 'theme')),
  };

  return {
    prompt: () => `${here()} $`,

    async run(line) {
      const [name, ...args] = line.trim().split(/\s+/);
      if (!name) return { lines: [] };
      return Object.hasOwn(commands, name) ? commands[name](...args) : fail(text.unknown, name);
    },

    // The line completed as far as the names allow, the same line when there is nothing to add
    complete(line) {
      const [, before, word] = /^(.*\s)?(\S*)$/.exec(line);
      if (!word) return line;
      let names = Object.keys(commands).filter(name => name !== 'sudo');
      let folder = '';
      if (before?.trim() === 'theme') names = ['auto', 'dark', 'light'];
      else if (before?.trim()) {
        folder = word.slice(0, word.lastIndexOf('/') + 1);
        const target = resolve(folder);
        if (!target || target.name) return line;
        names = [...dirs.get(target.dir).keys()].map(name => (!target.dir && dirs.has(name) ? `${name}/` : name));
      }
      const start = word.slice(folder.length);
      const matches = names.filter(name => name.startsWith(start));
      if (!matches.length) return line;
      let common = matches[0];
      while (!matches.every(name => name.startsWith(common))) common = common.slice(0, -1);
      return (before ?? '') + folder + common;
    },
  };
}

function start(root) {
  const form = root.querySelector('form');
  const input = root.querySelector('input');
  const output = root.querySelector('[data-output]');
  const prompt = root.querySelector('[data-prompt]');
  const text = { ...JSON.parse(root.dataset.text), whoami: root.dataset.whoami };
  const get = async (url, type) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(response.status);
    return response[type]();
  };

  let shell;
  let loading;
  // The index is fetched once, and again after a failure
  function ready() {
    loading ??= get(root.dataset.index, 'json').then(entries => {
      shell = createShell({ entries, text, load: url => get(url, 'text') });
      return shell;
    });
    loading.catch(() => { loading = undefined; });
    return loading;
  }

  const history = [];
  let position = 0;

  function print(line, className) {
    const row = document.createElement('div');
    if (className) row.className = className;
    if (typeof line === 'string') row.textContent = line || '\u00a0'; // an empty line keeps its height
    else {
      line.forEach((part, index) => {
        if (index) row.append('  ');
        const item = document.createElement(part.url ? 'a' : 'button');
        item.textContent = part.text;
        if (part.url) item.href = part.url;
        else {
          item.type = 'button';
          // From ~: the button of an earlier listing still works after a cd
          item.addEventListener('click', () => {
            submit(`cd ~/${part.cd}`);
            submit('ls');
          });
        }
        row.append(item);
      });
    }
    output.append(row);
    return row;
  }

  async function execute(line) {
    let sh;
    try {
      sh = await ready();
    } catch {
      print(text.unavailable);
      return;
    }
    const typed = print(`${sh.prompt()} ${line}`, 'terminal-typed');
    const result = await sh.run(line);
    if (result.clear) output.textContent = '';
    result.lines.forEach(item => print(item));
    prompt.textContent = sh.prompt();
    if (result.theme) window.siteTheme?.set(result.theme);
    if (result.open) window.location.href = result.open;
    // A long answer is read from its beginning
    output.scrollTop = typed.offsetTop - output.offsetTop;
  }

  // One command at a time: a slow answer is printed before the next command
  let queue = Promise.resolve();
  function submit(line) {
    queue = queue.then(() => execute(line)).catch(() => { print(text.unavailable); });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const line = input.value;
    input.value = '';
    if (line.trim()) history.push(line);
    position = history.length;
    submit(line);
  });

  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = Math.min(history.length, Math.max(0, position + (event.key === 'ArrowUp' ? -1 : 1)));
      // Nowhere to go: what is being typed stays
      if (next === position) return;
      position = next;
      input.value = history[position] ?? '';
    } else if (event.key === 'Tab' && !event.shiftKey && shell) {
      // With nothing to complete, Tab leaves the field as everywhere else
      const completed = shell.complete(input.value);
      if (completed === input.value) return;
      event.preventDefault();
      input.value = completed;
    }
  });

  // A failure shows at the first command
  ready().catch(() => {});
  print(root.dataset.welcome);
  root.hidden = false;
}

if (typeof document !== 'undefined') {
  const root = document.querySelector('[data-terminal]');
  if (root) start(root);
}
