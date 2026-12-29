import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROUTE_TABLE } from '../i18nRoutes.js';
import { SITE_NOTICE, noticeShown } from '../siteNotice.js';
import en from '../../locales/en/common.js';
import fr from '../../locales/fr/common.js';

test('the notice shows until its last day, then goes away', () => {
  assert.equal(noticeShown(new Date('2026-12-29T12:00:00Z')), true);
  assert.equal(noticeShown(new Date('2027-01-28T23:59:00Z')), true);
  assert.equal(noticeShown(new Date('2027-01-29T00:00:00Z')), false);
  assert.ok(!Number.isNaN(Date.parse(SITE_NOTICE.until)));
});

test('the notice links to the same pages in both languages', () => {
  const hrefs = ({ notice }) => notice.text.flatMap((part) => part.href ?? []);
  assert.deepEqual(hrefs(fr), hrefs(en));
  const pages = new Set(ROUTE_TABLE.map((route) => route.en));
  for (const href of hrefs(en)) assert.ok(pages.has(href), href);
});
