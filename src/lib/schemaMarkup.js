// Schema markup (JSON-LD) pasted in the Studio's "Schema markup (JSON-LD)" documents, for
// instance what ChatRank recommends for a page (Studio repo: schemaTypes/schemaMarkup.js, whose
// validation mirrors jsonBlocks/parseSchemaMarkup here). SeoHead.astro adds the schemas of every
// document that targets the page to its <head>, after the JSON-LD the site builds itself.

// The JSON blocks in what was pasted: the content of each <script> tag, or the whole text when
// there is none.
function jsonBlocks(text) {
  const scripts = [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map((m) => m[1]);
  return (scripts.length ? scripts : [text]).map((s) => s.trim()).filter(Boolean);
}

// Pasted text -> the schema objects in it. A block that is not valid JSON, and any item that is
// not an object with an @type or @graph, is left out (with a build warning) rather than breaking
// the page or shipping markup search engines reject.
export function parseSchemaMarkup(text, label = 'schema markup') {
  if (typeof text !== 'string') return [];
  const out = [];
  for (const block of jsonBlocks(text)) {
    let data;
    try {
      data = JSON.parse(block);
    } catch (err) {
      console.warn('[schemaMarkup] ' + label + ': not valid JSON, left out (' + err.message + ')');
      continue;
    }
    for (const item of Array.isArray(data) ? data : [data]) {
      if (
        item &&
        typeof item === 'object' &&
        !Array.isArray(item) &&
        (item['@type'] || item['@graph'])
      ) {
        out.push(item['@context'] ? item : { '@context': 'https://schema.org', ...item });
      } else {
        console.warn('[schemaMarkup] ' + label + ': an item without @type was left out');
      }
    }
  }
  return out;
}

// '/academy', '/academy/' and '/academy/index.html' are one page.
function normalizePath(path) {
  const p = String(path || '')
    .trim()
    .replace(/index\.html$/, '')
    .replace(/\/+$/, '');
  return (p.startsWith('/') ? p : '/' + p) || '/';
}

// Whether a page address the editor typed names this page: exact, or a section when it ends in
// '*' ('/blog/*' is every post, not /blog/ itself; '/blog*' is both).
export function pathMatches(pattern, pathname) {
  if (typeof pattern !== 'string' || !pattern.trim()) return false;
  const page = normalizePath(pathname);
  const raw = pattern.trim();
  if (raw.endsWith('*')) {
    const prefix = raw.slice(0, -1);
    const withSlash = (page === '/' ? '' : page) + '/';
    return (
      withSlash.startsWith(prefix.startsWith('/') ? prefix : '/' + prefix) && withSlash !== prefix
    );
  }
  return normalizePath(raw) === page;
}

// The schemas of every enabled document that targets this page, in the order the documents
// were fetched.
export function schemasForPage(docs, pathname) {
  if (!Array.isArray(docs)) return [];
  return docs
    .filter(
      (doc) =>
        doc &&
        doc.enabled !== false &&
        (doc.scope === 'site' || (doc.paths || []).some((p) => pathMatches(p, pathname)))
    )
    .flatMap((doc) => parseSchemaMarkup(doc.json, doc.name || doc._id));
}

// JSON for a <script type="application/ld+json">: a '<' in pasted text could otherwise close the
// script tag ('</script>') and run what follows as HTML.
export function jsonLdText(schema) {
  return JSON.stringify(schema)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
