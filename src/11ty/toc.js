// Table of contents of an article: a nested list of links to its h2 and h3
// that have an id, or undefined without any. An h3 goes under the h2 before it.
// Reads the HTML written by markdown-it, so headings are never nested or
// unclosed, and their text is already escaped.
const HEADING = /<h([23])\b[^>]*?\sid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g;

const list = items => `<ol>${items.map(({ id, text, children }) =>
  `<li><a href="#${id}">${text}</a>${children.length ? list(children) : ''}</li>`).join('')}</ol>`;

export function toc(html) {
  const top = [];
  let section;
  for (const [, level, id, content] of html.matchAll(HEADING)) {
    // Without the tags, nor the « # » of the heading's own link
    const heading = { id, text: content.replace(/<[^>]*>/g, '').replace(' #', ''), children: [] };
    if (level === '3' && section) section.children.push(heading);
    else top.push(heading);
    if (level === '2') section = heading;
  }
  return top.length ? `<div class="toc-nav">${list(top)}</div>` : undefined;
}
