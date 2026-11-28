import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { trackLead } from '../trackLead.js';

// A page where CookieYes recorded `categories`, gtag records every call, and the UET queue
// (window.uetq, there for every visitor) holds what was pushed to it.
const page = (categories = { analytics: true, advertisement: true }) => {
  const calls = [];
  globalThis.window = {
    gtag: (...args) => calls.push(args),
    getCkyConsent: () => ({ categories }),
    uetq: [],
  };
  return calls;
};
const uet = () => globalThis.window.uetq;

const LEAD = [
  'event',
  'generate_lead',
  { send_to: 'G-7L7VBFGNTF', form_id: 'enroll', page_language: 'fr', program: 'fsd' },
];
const CONVERSION = ['event', 'conversion', { send_to: 'AW-16665523741/J94oCPfX3PYZEJ3s3oo-' }];
const UET_LEAD = (formId) => [
  'event',
  'submit_lead_form',
  { event_category: 'lead', event_label: formId },
];

afterEach(() => {
  delete globalThis.window;
});

test('sends the GA4 lead event, the Ads conversion and the Microsoft lead event', () => {
  const calls = page();
  trackLead({ formId: 'enroll', program: 'fsd', language: 'fr' });
  assert.deepEqual(calls, [LEAD, CONVERSION]);
  assert.deepEqual(uet(), UET_LEAD('enroll'));
});

test('leaves program out when the form has none', () => {
  const calls = page();
  trackLead({ formId: 'contact', language: 'en' });
  assert.deepEqual(calls[0][2], {
    send_to: 'G-7L7VBFGNTF',
    form_id: 'contact',
    page_language: 'en',
  });
});

test('sends only what the visitor consented to', () => {
  let calls = page({ analytics: true, advertisement: false });
  trackLead({ formId: 'enroll', program: 'fsd', language: 'fr' });
  assert.deepEqual(calls, [LEAD]);
  assert.deepEqual(uet(), []);
  calls = page({ analytics: false, advertisement: true });
  trackLead({ formId: 'enroll', program: 'fsd', language: 'fr' });
  assert.deepEqual(calls, [CONVERSION]);
  assert.deepEqual(uet(), UET_LEAD('enroll'));
  calls = page({ analytics: false, advertisement: false });
  trackLead({ formId: 'enroll', program: 'fsd', language: 'fr' });
  assert.deepEqual(calls, []);
  assert.deepEqual(uet(), []);
});

test('sends the Microsoft lead event without gtag, and nothing to a missing UET queue', () => {
  globalThis.window = { getCkyConsent: () => ({ categories: { advertisement: true } }), uetq: [] };
  trackLead({ formId: 'contact', language: 'en' });
  assert.deepEqual(uet(), UET_LEAD('contact'));
  const calls = page();
  delete globalThis.window.uetq;
  assert.doesNotThrow(() => trackLead({ formId: 'contact', language: 'en' }));
  assert.deepEqual(calls, [
    [
      'event',
      'generate_lead',
      { send_to: 'G-7L7VBFGNTF', form_id: 'contact', page_language: 'en' },
    ],
    CONVERSION,
  ]);
});

test('sends nothing without CookieYes', () => {
  const calls = page();
  delete globalThis.window.getCkyConsent;
  trackLead({ formId: 'pitch', language: 'en' });
  assert.deepEqual(calls, []);
  assert.deepEqual(uet(), []);
});

test('does nothing without gtag (no consent yet), in or out of a browser', () => {
  assert.doesNotThrow(() => trackLead({ formId: 'pitch', language: 'en' }));
  globalThis.window = { getCkyConsent: () => ({ categories: { analytics: true } }) };
  assert.doesNotThrow(() => trackLead({ formId: 'pitch', language: 'en' }));
  assert.equal(globalThis.window.gtag, undefined);
});

test('never throws when gtag, UET or CookieYes does', () => {
  page();
  globalThis.window.gtag = () => {
    throw new Error('blocked');
  };
  assert.doesNotThrow(() => trackLead({ formId: 'pitch', language: 'en' }));
  // A failing gtag doesn't cost the Microsoft event.
  assert.deepEqual(uet(), UET_LEAD('pitch'));
  page();
  globalThis.window.uetq = {
    push: () => {
      throw new Error('blocked');
    },
  };
  assert.doesNotThrow(() => trackLead({ formId: 'pitch', language: 'en' }));
  page();
  globalThis.window.getCkyConsent = () => {
    throw new Error('not ready');
  };
  assert.doesNotThrow(() => trackLead({ formId: 'pitch', language: 'en' }));
});
