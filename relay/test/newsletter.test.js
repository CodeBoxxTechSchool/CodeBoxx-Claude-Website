import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toNewsletter, validateNewsletter } from '../newsletter.js';
import { NEWSLETTER } from './fixtures.js';

const NOW = Date.parse('2026-12-03T15:00:00Z');
const errors = (changes) => validateNewsletter({ ...NEWSLETTER, ...changes }).errors ?? [];

test('maps a valid sign-up to the portal subscription, with the time of consent', () => {
  const result = validateNewsletter({ ...NEWSLETTER, extra: 'ignored' });
  assert.equal(result.ok, true);
  assert.deepEqual(toNewsletter(result.data, NOW), {
    submissionId: '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b',
    email: 'ada@example.com',
    language: 'fr',
    consentVersion: 'website-2026-12',
    consentAt: '2026-12-03T15:00:00.000Z',
    pageUrl: 'https://codeboxx.ai/fr/blogue/',
  });
  const bare = toNewsletter(validateNewsletter({ ...NEWSLETTER, pageUrl: undefined }).data, NOW);
  assert.equal('pageUrl' in bare, false);
});

test('requires a real email, the page language, a consent version and a submission ID', () => {
  assert.deepEqual(errors({ email: 'ada@example' }), ['email']);
  assert.deepEqual(errors({ email: `${'a'.repeat(250)}@x.io` }), ['email']);
  assert.deepEqual(errors({ email: 42 }), ['email']);
  assert.deepEqual(errors({ lang: 'de' }), ['lang']);
  assert.deepEqual(errors({ lang: undefined }), ['lang']);
  assert.deepEqual(errors({ consentVersion: '' }), ['consentVersion']);
  assert.deepEqual(errors({ consentVersion: 'Website v1' }), ['consentVersion']);
  assert.deepEqual(errors({ consentVersion: 'v'.repeat(51) }), ['consentVersion']);
  assert.deepEqual(errors({ submissionId: undefined }), ['submissionId']);
  assert.deepEqual(errors({ submissionId: '00000000-0000-0000-0000-000000000000' }), [
    'submissionId',
  ]);
  assert.deepEqual(errors({ pageUrl: 'javascript:alert(1)' }), ['pageUrl']);
});
