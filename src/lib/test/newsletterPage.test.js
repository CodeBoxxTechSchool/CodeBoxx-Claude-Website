import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localizedHref } from '../i18nRoutes.js';
import { makeFilter } from '../sitemap.js';

test('the newsletter page and its French twin point at each other', () => {
  assert.equal(localizedHref('/ai-newsletter/', 'fr', '/ai-newsletter/'), '/fr/infolettre-ia/');
  assert.equal(localizedHref('/fr/infolettre-ia/', 'en', '/fr/infolettre-ia/'), '/ai-newsletter/');
});

test('the sitemap lists the newsletter page only once the newsletter is live', () => {
  const pages = ['https://codeboxx.ai/ai-newsletter/', 'https://codeboxx.ai/fr/infolettre-ia/'];
  const live = makeFilter(null, true);
  const notLive = makeFilter(null, false);
  for (const page of pages) {
    assert.equal(live(page), true, page);
    assert.equal(notLive(page), false, page);
  }
  assert.equal(notLive('https://codeboxx.ai/faq/'), true);
});
