import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FORGE_BROCHURE } from '../forgeBrochure.js';

const at = (path) => new URL('../../../public' + path, import.meta.url);

test('the brochure is there, and is what its link says', () => {
  const pdf = readFileSync(at(FORGE_BROCHURE.href));
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.equal(Math.round(pdf.length / 1e6), FORGE_BROCHURE.megabytes);
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g);
  assert.equal(pages.length, FORGE_BROCHURE.pages);
});

test('its cover is there in both sizes', () => {
  for (const size of ['', '-sm']) assert.ok(existsSync(at(`/assets/forge/brochure${size}.webp`)));
});
