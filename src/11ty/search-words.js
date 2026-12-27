// Words of a Markdown body for the Ctrl+K palette index (`b` field of
// src/_includes/layouts/search-index.njk): each once, lower case without
// accents like the palette normalizes a query, 3 characters or more. Template
// tags, comments and link targets are left out: they are not on the page. What
// {% raw %} protects is on it. A tag starts with a letter: `<3` or `<<<` do not.
const HIDDEN = [/\{#[\s\S]*?#\}/g, /\{%[\s\S]*?%\}/g, /\{\{[\s\S]*?\}\}/g, /<!--[\s\S]*?-->/g];
const withoutHidden = text => HIDDEN.reduce((rest, pattern) => rest.replace(pattern, ' '), text);

export function searchWords(markdown) {
  const text = markdown
    // One part in two is between {% raw %} and {% endraw %}
    .split(/\{%-?\s*(?:end)?raw\s*-?%\}/)
    .map((part, index) => (index % 2 ? part : withoutHidden(part)))
    .join('')
    .replace(/\]\([^)\s]*/g, '] ')
    .replace(/<\/?[a-z][^<>]*>|https?:\/\/\S+/gi, ' ')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replaceAll('œ', 'oe').replaceAll('æ', 'ae');
  return [...new Set(text.match(/[a-z0-9][a-z0-9_.-]*[a-z0-9]/g))].filter(word => word.length > 2).join(' ');
}
