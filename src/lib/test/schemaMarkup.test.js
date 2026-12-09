import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jsonLdText, parseSchemaMarkup, pathMatches, schemasForPage } from '../schemaMarkup.js';

const quiet = (fn) => {
  const warn = console.warn;
  console.warn = () => {};
  try {
    return fn();
  } finally {
    console.warn = warn;
  }
};

const FAQ = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [] };

test('parseSchemaMarkup reads bare JSON, script tags, arrays and @graph', () => {
  assert.deepEqual(parseSchemaMarkup(JSON.stringify(FAQ)), [FAQ]);
  const tagged =
    '<script type="application/ld+json">\n' +
    JSON.stringify(FAQ) +
    '\n</script>\n<script type="application/ld+json">{"@type":"Course","name":"X"}</script>';
  assert.deepEqual(parseSchemaMarkup(tagged), [
    FAQ,
    { '@context': 'https://schema.org', '@type': 'Course', name: 'X' },
  ]);
  assert.equal(parseSchemaMarkup(JSON.stringify([FAQ, FAQ])).length, 2);
  const graph = { '@context': 'https://schema.org', '@graph': [{ '@type': 'Thing' }] };
  assert.deepEqual(parseSchemaMarkup(JSON.stringify(graph)), [graph]);
});

test('parseSchemaMarkup leaves out invalid JSON and items without @type', () => {
  quiet(() => {
    assert.deepEqual(parseSchemaMarkup('{"@type": "FAQPage",'), []);
    assert.deepEqual(parseSchemaMarkup('{"name": "x"}'), []);
    assert.deepEqual(parseSchemaMarkup('[1, "a", null]'), []);
    assert.deepEqual(parseSchemaMarkup(''), []);
    assert.deepEqual(parseSchemaMarkup(null), []);
  });
});

test('pathMatches: exact pages, trailing slashes, and * sections', () => {
  assert.ok(pathMatches('/academy/', '/academy/'));
  assert.ok(pathMatches('/academy', '/academy/'));
  assert.ok(pathMatches('academy/', '/academy'));
  assert.ok(pathMatches('/', '/'));
  assert.ok(!pathMatches('/', '/academy/'));
  assert.ok(!pathMatches('/academy/', '/fr/academie/'));
  assert.ok(pathMatches('/blog/*', '/blog/some-post/'));
  assert.ok(!pathMatches('/blog/*', '/blog/'));
  assert.ok(pathMatches('/blog*', '/blog/'));
  assert.ok(!pathMatches('/blog/*', '/fr/blog/some-post/'));
  assert.ok(!pathMatches('', '/'));
});

test('schemasForPage keeps enabled documents that target the page', () => {
  const docs = [
    { _id: 'a', scope: 'site', json: '{"@type":"Organization"}' },
    { _id: 'b', scope: 'pages', paths: ['/academy/'], json: JSON.stringify(FAQ) },
    { _id: 'c', scope: 'pages', paths: ['/academy/'], enabled: false, json: JSON.stringify(FAQ) },
    { _id: 'd', scope: 'pages', paths: ['/solutions/'], json: JSON.stringify(FAQ) },
    { _id: 'e', scope: 'pages', json: JSON.stringify(FAQ) },
  ];
  assert.deepEqual(
    schemasForPage(docs, '/academy/').map((s) => s['@type']),
    ['Organization', 'FAQPage']
  );
  assert.deepEqual(
    schemasForPage(docs, '/').map((s) => s['@type']),
    ['Organization']
  );
  assert.deepEqual(schemasForPage(null, '/'), []);
});

test('jsonLdText cannot close the script tag', () => {
  const text = jsonLdText({ '@type': 'Thing', name: '</script><script>alert(1)</script>' });
  assert.ok(!text.includes('<'));
  assert.equal(JSON.parse(text).name, '</script><script>alert(1)</script>');
});
