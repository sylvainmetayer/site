// Tools for the AI agents of a browser (WebMCP, https://developer.chrome.com/docs/ai/webmcp):
// search the site, read an article. Read-only, nothing leaves the site.
// shortcut: Chrome's API, behind a flag or an origin trial token (site.originTrialToken,
// for www.sylvain.dev until 2027-05-25).
// The draft of December 2026 moves it to window.toolManager: follow when a browser ships it.

const normalize = text => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replaceAll('œ', 'oe').replaceAll('æ', 'ae');
const MAX_RESULTS = 20;

// l’api and api, find api: cut like the index (src/11ty/search-words.js), as js/palette.js does
function has(text, word) {
  if (text.includes(word)) return true;
  const parts = (word.match(/[a-z0-9][a-z0-9_.-]*[a-z0-9]/g) ?? []).filter(part => part.length > 2);
  return parts.length > 0 && parts.every(part => text.includes(part));
}

// Every word must be found in an entry of the search index, titles first
export function search(entries, query, origin) {
  const words = normalize(query).split(/\s+/).filter(word => /[a-z0-9]/.test(word));
  if (!words.length) return [];
  const inTitle = entry => words.filter(word => has(normalize(entry.t), word)).length;
  return entries
    .filter(entry => entry.u && entry.k !== 'action')
    .filter(entry => words.every(word => has(normalize([entry.t, entry.s, entry.d, entry.k, entry.b].join(' ')), word)))
    .sort((a, b) => inTitle(b) - inTitle(a))
    .slice(0, MAX_RESULTS)
    .map(entry => ({ title: entry.t, url: origin + entry.u, kind: entry.k, detail: entry.d }));
}

// Address of the Markdown version of an article, null for any other address
export function markdownUrl(url, origin) {
  const target = URL.canParse(url, origin) ? new URL(url, origin) : null;
  return target?.origin === origin && /^\/(en\/)?article\/[\w-]+\/$/.test(target.pathname) ? `${target.pathname}index.md` : null;
}

export function tools({ index, origin, load }) {
  const annotations = { readOnlyHint: true };
  return [
    {
      name: 'search_site',
      description: 'Search the personal site of Sylvain Métayer: articles, talks, projects, notes and pages. Returns titles and addresses.',
      inputSchema: {
        type: 'object',
        properties: { query: { type: 'string', description: 'Words to look for, all of them must match. The site is mostly in French.' } },
        required: ['query'],
      },
      annotations,
      execute: async ({ query }) => search(JSON.parse(await load(index)), query, origin),
    },
    {
      name: 'read_article',
      description: 'Read an article of this site in full, as Markdown.',
      inputSchema: {
        type: 'object',
        properties: { url: { type: 'string', description: 'Address of a result of kind article given by search_site, e.g. /article/ansible/' } },
        required: ['url'],
      },
      annotations,
      execute: async ({ url }) => {
        const markdown = markdownUrl(url, origin);
        return markdown ? load(markdown) : 'Not an article of this site: only the results of kind article of search_site can be read.';
      },
    },
  ];
}

if (typeof document !== 'undefined' && document.modelContext?.registerTool) {
  const load = async url => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response.text();
  };
  const index = document.documentElement.lang === 'en' ? '/en/search.json' : '/search.json';
  for (const tool of tools({ index, origin: location.origin, load })) {
    // An experimental API: a refusal must not show as an error of the site
    Promise.try(() => document.modelContext.registerTool(tool)).catch(error => console.info(`[webmcp] ${tool.name}: ${error.message}`));
  }
}
