import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { e164, trackLead } from '../trackLead.js';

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
const FORGE_BOOKING = ['event', 'conversion', { send_to: 'AW-11226981671/ZMTtCMmxkdgdEKfKuOkp' }];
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

test('a Forge page’s contact form also counts as a Forge booking, with advertising consent', () => {
  let calls = page();
  trackLead({ formId: 'contact', language: 'en', forge: true });
  assert.deepEqual(calls.slice(1), [CONVERSION, FORGE_BOOKING]);
  calls = page();
  trackLead({ formId: 'contact', language: 'en', forge: false });
  assert.deepEqual(calls.slice(1), [CONVERSION]);
  calls = page({ analytics: true, advertisement: false });
  trackLead({ formId: 'contact', language: 'en', forge: true });
  assert.equal(calls.length, 1);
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

const SET = (em, ph) => ['set', { pid: { em, ph } }];

test('gives Microsoft the email and the E.164 phone, set ahead of the lead event', () => {
  page();
  trackLead({
    formId: 'enroll',
    program: 'fsd',
    language: 'en',
    email: ' Jane.Doe@Example.com ',
    phone: '(418) 555-0199',
    dial: '+1',
  });
  assert.deepEqual(uet(), [...SET('jane.doe@example.com', '+14185550199'), ...UET_LEAD('enroll')]);
});

test('sends an empty phone it cannot place, and no set without email or phone', () => {
  page();
  trackLead({ formId: 'pitch', language: 'fr', email: 'a@b.co', phone: '06 12 34 56 78' });
  assert.deepEqual(uet(), [...SET('a@b.co', ''), ...UET_LEAD('pitch')]);
  page();
  trackLead({ formId: 'contact', language: 'en' });
  assert.deepEqual(uet(), UET_LEAD('contact'));
});

test('gives Microsoft nothing about the visitor without advertising consent', () => {
  page({ analytics: true, advertisement: false });
  trackLead({ formId: 'contact', language: 'en', email: 'a@b.co', phone: '+1 418 555 0199' });
  assert.deepEqual(uet(), []);
});

test('e164: a typed +, the enroll dial code, or a US/Canadian number; else empty', () => {
  assert.equal(e164({ phone: '+33 6 12 34 56 78' }), '+33612345678');
  assert.equal(e164({ phone: '0033 6 12 34 56 78' }), '+33612345678');
  assert.equal(e164({ phone: '418-555-0199', dial: '+1' }), '+14185550199');
  assert.equal(e164({ phone: '1 418 555 0199', dial: '+1' }), '+14185550199');
  assert.equal(e164({ phone: '555-0199', dial: '+1' }), '');
  assert.equal(e164({ phone: '06 12 34 56 78', dial: '+33' }), '+33612345678');
  assert.equal(e164({ phone: '07700 900123', dial: '+44' }), '+447700900123');
  assert.equal(e164({ phone: '(813) 555-0142', country: 'US' }), '+18135550142');
  assert.equal(e164({ phone: '514 555 0142', country: 'CA' }), '+15145550142');
  assert.equal(e164({ phone: '06 12 34 56 78', country: 'FR' }), '');
  assert.equal(e164({ phone: '06 12 34 56 78' }), '');
  assert.equal(e164({ phone: '+1 234' }), '');
  assert.equal(e164({ phone: '+1234567890123456' }), '');
  assert.equal(e164({}), '');
  assert.equal(e164(), '');
});
