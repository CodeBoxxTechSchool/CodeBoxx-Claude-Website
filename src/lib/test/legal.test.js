import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { frTypography } from '../frTypography.js';
import { ROUTE_TABLE, localizedHref } from '../i18nRoutes.js';
import { legalAnchor } from '../legalAnchors.js';

const NAMES = ['forge-terms', 'privacy', 'terms'];
const read = (file) =>
  JSON.parse(readFileSync(new URL(`../../data/legal/${file}.json`, import.meta.url), 'utf8'));
const docs = NAMES.map((name) => ({ name, en: read(name), fr: read(name + '.fr') }));
const forge = docs[0];

// Every string a reader sees: all but the internal `source` note.
function strings(value) {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object')
    return Object.entries(value).flatMap(([key, v]) => (key === 'source' ? [] : strings(v)));
  return [];
}

function links(value) {
  if (Array.isArray(value)) return value.flatMap(links);
  if (!value || typeof value !== 'object') return [];
  return value.href ? [value.href] : Object.values(value).flatMap(links);
}

// What must match between the two languages: the type, the id, the list's style and length, the
// table's size.
const shape = (b) => ({
  type: b.type,
  id: legalAnchor(b),
  style: b.style,
  items: b.items?.length,
  head: b.head?.length,
  rows: b.rows?.map((row) => row.length),
});

for (const { name, en, fr } of docs) {
  test(`${name}: English and French have the same blocks, in the same order, and version`, () => {
    assert.deepEqual(fr.blocks.map(shape), en.blocks.map(shape));
    assert.equal(fr.version, en.version);
  });

  test(`${name}: every row of a table has a cell per column`, () => {
    for (const b of en.blocks.filter((block) => block.type === 'table'))
      for (const row of b.rows) assert.equal(row.length, b.head.length);
  });

  test(`${name}: no two headings share an id`, () => {
    const ids = en.blocks.map(legalAnchor).filter(Boolean);
    assert.deepEqual(
      ids.filter((id, i) => ids.indexOf(id) !== i),
      []
    );
  });

  test(`${name}: internal links lead to a page of the site`, () => {
    const pages = new Set(ROUTE_TABLE.flatMap((r) => [r.en, r.fr]));
    for (const href of [...links(en.blocks), ...links(fr.blocks)]) {
      const path = href.replace(/^https:\/\/(?:www\.)?codeboxx\.ai(?=\/)/, '');
      if (!path.startsWith('/')) continue;
      // A file (the AI Done Right PDF) rather than a page.
      if (/\.\w+$/.test(path))
        assert.ok(existsSync(new URL('../../../public' + path, import.meta.url)), href);
      else assert.ok(pages.has(path.replace(/[?#].*$/, '').replace(/(.)\/$/, '$1')), href);
    }
  });

  // Square brackets mark wording that is not settled: it must not be published.
  test(`${name}: no text in square brackets remains`, () => {
    const open = [en, fr].flatMap((doc) =>
      strings(doc).flatMap((s) => s.match(/\[[^\]]*\]?|\]/g) || [])
    );
    assert.deepEqual(open, []);
  });
}

test('the Forge Terms have a version, 13 numbered sections, both schedules and 6 tables', () => {
  for (const { version, effectiveDate, blocks } of [forge.en, forge.fr]) {
    assert.ok(version && effectiveDate);
    const ids = blocks.filter((b) => b.type === 'h2').map(legalAnchor);
    assert.deepEqual(ids, [
      'power-and-responsibility',
      ...Array.from({ length: 13 }, (_, i) => `s-${i + 1}`),
      'schedule-a',
      'schedule-b',
    ]);
    assert.equal(blocks.filter((b) => b.type === 'table').length, 6);
  }
});

test('every numbered clause of the Forge Terms is a heading, so it can be linked to', () => {
  for (const { blocks } of [forge.en, forge.fr])
    for (const b of blocks.filter((block) => block.type === 'p'))
      assert.doesNotMatch(strings(b.content).join(''), /^\d+\.\d+\s/);
});

// The ordering site compares its copy with /legal/forge-terms.fr.json, which goes through the
// French typography at build time: the file already follows it, so all three are identical.
test('the French Forge Terms already follow the French typography', () => {
  assert.deepEqual(frTypography(forge.fr), forge.fr);
});

test('the Forge Terms page pairs its two languages', () => {
  assert.equal(localizedHref('/forge-terms-of-use', 'fr'), '/fr/conditions-utilisation-forge/');
  assert.equal(localizedHref('/fr/conditions-utilisation-forge/', 'en'), '/forge-terms-of-use/');
});

test('legalAnchor names sections, clauses and schedules in both languages', () => {
  const id = (content, extra) => legalAnchor({ type: 'h2', content, ...extra });
  assert.equal(id('7. Acceptable use'), 's-7');
  assert.equal(id('7.4 If something goes wrong.'), 's-7-4');
  assert.equal(id('13.7 Contact.'), 's-13-7');
  assert.equal(id('Schedule A: Conditions'), 'schedule-a');
  assert.equal(id('Annexe B\u00a0: Conditions locales'), 'schedule-b');
  assert.equal(id('Effective Date: August 4th 2020'), undefined);
  assert.equal(id('Power and responsibility', { id: 'power' }), 'power');
  assert.equal(legalAnchor({ type: 'p', content: '1. Not a heading' }), undefined);
});
