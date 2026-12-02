// The HTML content section of the landing pages (sectionHtml in Sanity): an editor pastes HTML,
// and cleanHtml() keeps its content and structure but never its look, so every page stays in the
// site's design whatever the source (Google Docs, Word, another site, a generator).
//
// - Dropped with their content: scripts, styles, forms, embeds and anything else that runs code or
//   carries its own look (DROP).
// - Kept: text structure (headings, paragraphs, lists, quotes, tables, links, pictures, YouTube and
//   Vimeo players), with the site's classes added (CLASSES); h1 becomes h2 (the page's hero has
//   the h1).
// - Unwrapped (the content stays, the tag goes): every other tag, e.g. <span>, <font>, <center>.
// - Pills: an element whose class names it an eyebrow, pill, badge, kicker or overline (e.g.
//   <p class="eyebrow">, pasted from one of the site's own pages) becomes the site's pill,
//   "01 — LABEL" (ScriptTitle in landing/shared.jsx). The first one carries the section's number
//   (`index`), the next ones their label only.
// - Text: a stray < or > is escaped, so no text can turn into a tag in the browser.
// - Attributes: only the ones in ATTRS survive, never class or style. Links keep http(s), mailto,
//   tel, site paths and #anchors; pictures only https; an id stays (for #anchor links) when it is
//   a plain word.
import { parse, renderSync, ELEMENT_NODE, TEXT_NODE } from 'ultrahtml';

const DROP = new Set([
  'script', 'style', 'link', 'meta', 'base', 'title', 'head', 'noscript', 'template',
  'form', 'input', 'button', 'select', 'option', 'textarea', 'label', 'fieldset',
  'object', 'embed', 'applet', 'frame', 'frameset', 'canvas', 'svg', 'math',
  'audio', 'video', 'source', 'track', 'map', 'area', 'dialog', 'slot',
]); // prettier-ignore

const KEEP = new Set([
  'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'div', 'section', 'article', 'aside', 'header',
  'footer', 'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup', 'small', 'mark', 'abbr', 'q',
  'cite', 'code', 'pre', 'kbd', 'a', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'blockquote', 'figure',
  'figcaption', 'img', 'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  'details', 'summary', 'iframe',
]); // prettier-ignore

const ATTRS = {
  '*': ['id'],
  a: ['href', 'title'],
  img: ['src', 'alt', 'width', 'height'],
  abbr: ['title'],
  ol: ['start', 'reversed'],
  li: ['value'],
  th: ['colspan', 'rowspan', 'scope'],
  td: ['colspan', 'rowspan'],
  details: ['open'],
  iframe: ['src', 'title'],
};

// The site's look, by tag (styles: _blog.scss and _typography.scss, plus .lp-html in
// _static-pages.scss for the rest).
const CLASSES = {
  h2: 'h2',
  h3: 'ptitle',
  p: 'pbody',
  ul: 'post-list',
  ol: 'post-list',
  blockquote: 'post-blockquote',
  table: 'post-table',
};

const PILL_CLASS = /(^|\s)(eyebrow|pill|badge|kicker|overline|script-title)(\s|-|$)/i;

const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i;
const VIDEO_PLAYER =
  /^https:\/\/(www\.youtube(-nocookie)?\.com\/embed\/|player\.vimeo\.com\/video\/)/;
const INTERNAL = /^(\/(?!\/)|#|https?:\/\/(www\.)?codeboxx\.(ai|com)(\/|$))/i;

function cleanAttributes(name, attributes) {
  const allowed = new Set([...ATTRS['*'], ...(ATTRS[name] || [])]);
  const out = {};
  for (const [key, raw] of Object.entries(attributes || {})) {
    const k = key.toLowerCase();
    const v = String(raw).trim();
    if (!allowed.has(k) || v === '') continue;
    if (k === 'href' && !SAFE_HREF.test(v)) continue;
    if (k === 'src' && name === 'img' && !/^https:\/\//i.test(v)) continue;
    if (k === 'src' && name === 'iframe' && !VIDEO_PLAYER.test(v)) continue;
    if (k === 'id' && !/^[A-Za-z][\w-]*$/.test(v)) continue;
    if (['width', 'height', 'colspan', 'rowspan', 'start', 'value'].includes(k) && !/^\d+$/.test(v))
      continue;
    // A value can't close its quotes or open a tag (ultrahtml writes it back as is).
    out[k] = v.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  return out;
}

const el = (name, cls, children) => ({
  type: ELEMENT_NODE,
  name,
  attributes: cls ? { class: cls } : {},
  children,
});
const text = (value) => ({ type: TEXT_NODE, value });

const hasText = (nodes) =>
  nodes.some((n) => (n.type === TEXT_NODE ? n.value.trim() : hasText(n.children || [])));

// The site's pill around `children`, numbered when `index` is given.
function pill(children, index) {
  const label = el('span', 'script-title-label', children);
  const parts = index
    ? [el('span', '', [text(index)]), el('span', '', [text('&mdash;')]), label]
    : [label];
  return el('p', 'script-title', [el('span', 'script-title-index', parts)]);
}

// Returns the cleaned children of `node` as a list (an unwrapped tag contributes its children).
// `state.index` is the number for the next pill, used once.
function cleanChildren(node, state) {
  const out = [];
  for (const child of node.children || []) {
    if (child.type === TEXT_NODE) {
      // Text the parser didn't read as a tag must not become one in the browser
      // (e.g. "<img/src=x onerror=…>"); entities such as &amp; stay as they are.
      out.push({ type: TEXT_NODE, value: child.value.replace(/</g, '&lt;').replace(/>/g, '&gt;') });
      continue;
    }
    if (child.type !== ELEMENT_NODE) continue; // comments, doctype
    let name = child.name.toLowerCase();
    if (DROP.has(name)) continue;
    if (name === 'h1') name = 'h2';
    const children = cleanChildren(child, state);
    if (PILL_CLASS.test(child.attributes?.class || '') && hasText(children)) {
      out.push(pill(children, state.index));
      state.index = '';
      continue;
    }
    if (!KEEP.has(name)) {
      out.push(...children);
      continue;
    }
    const attributes = cleanAttributes(name, child.attributes);
    if (name === 'a' && !attributes.href) {
      out.push(...children);
      continue;
    }
    if ((name === 'img' || name === 'iframe') && !attributes.src) continue;
    if (CLASSES[name]) attributes.class = CLASSES[name];
    if (name === 'a' && !INTERNAL.test(attributes.href)) {
      attributes.target = '_blank';
      attributes.rel = 'noopener';
    }
    if (name === 'img') {
      attributes.loading = 'lazy';
      attributes.decoding = 'async';
      if (!('alt' in attributes)) attributes.alt = '';
    }
    if (name === 'iframe') {
      attributes.loading = 'lazy';
      attributes.allow = 'fullscreen; picture-in-picture';
      attributes.title ||= 'Video';
    }
    let node = { type: ELEMENT_NODE, name, attributes, children };
    // Wide content scrolls on its own instead of widening the page.
    if (name === 'table') node = wrap('post-table-wrap', node);
    if (name === 'iframe') node = wrap('lp-html-video', node);
    out.push(node);
  }
  return out;
}

const wrap = (cls, child) => ({
  type: ELEMENT_NODE,
  name: 'div',
  attributes: { class: cls },
  children: [child],
});

// `index`: the section's number, shown in its first pill ("01"); none by default.
export function cleanHtml(input, { index = '' } = {}) {
  if (!input || !String(input).trim()) return '';
  const doc = parse(String(input));
  const children = cleanChildren(doc, { index });
  return renderSync({ ...doc, children }).trim();
}
