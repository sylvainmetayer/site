// Table of contents of an article: a nested list of links to its h2 and h3
// that have an id and a text, or undefined without any. An h3 goes under the h2
// before it. Reads the HTML written by markdown-it (and the raw HTML of the
// article): headings are never nested or unclosed, their text is already escaped.
// The first branch skips the comments
const HEADING = /<!--[\s\S]*?-->|<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/g;
const ID = /\sid=(?:"([^"]+)"|'([^'"]+)')/;
const FOOTNOTE = /<sup class="footnote-ref">[\s\S]*?<\/sup>/g;

const item = ({ id, text, children }) => `<li><a href="#${id}">${text}</a>${children.length ? list(children) : ''}</li>`;
const list = items => `<ol>${items.map(item).join('')}</ol>`;

export function toc(html) {
  const top = [];
  let section;
  for (const [, level, attributes, content] of html.matchAll(HEADING)) {
    if (!level) continue;
    const [, double, single] = attributes.match(ID) ?? [];
    const id = double ?? single;
    // Without the footnote numbers, nor the tags
    const text = content.replace(FOOTNOTE, '').split(/<[^>]*>?/).join('').trim();
    const heading = id && text ? { id, text, children: [] } : undefined;
    if (heading) (level === '3' && section ? section.children : top).push(heading);
    // An h2 left out takes its h3 with it to the top level, not under the h2 before
    if (level === '2') section = heading;
  }
  return top.length ? `<div class="toc-nav">${list(top)}</div>` : undefined;
}
