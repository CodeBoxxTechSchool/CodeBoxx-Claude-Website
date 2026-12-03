import { isEmail, readFields } from './fields.js';
import { isSubmissionId } from './outbox.js';

// The portal's own limits: email 256 (254 is the most an address can be), wording version 50.
const MAX_LENGTH = { email: 254, consentVersion: 50 };
const LANGUAGES = new Set(['en', 'fr']);
// Names the wording the visitor saw next to the box (NEWSLETTER_CONSENT_VERSION in the site).
const CONSENT_VERSION = /^[a-z0-9][a-z0-9.-]*$/;

/**
 * Checks a newsletter sign-up from the site's footer box. Returns { ok: true, data } with trimmed
 * values, or { ok: false, errors } listing the offending field names. Unknown fields are ignored.
 */
export function validateNewsletter(body) {
  const { data, errors } = readFields(body, {
    required: ['email', 'lang', 'consentVersion'],
    maxLength: MAX_LENGTH,
  });
  data.email = data.email?.toLowerCase();
  if (!isEmail(data.email)) errors.add('email');
  if (data.lang && !LANGUAGES.has(data.lang)) errors.add('lang');
  if (data.consentVersion && !CONSENT_VERSION.test(data.consentVersion)) {
    errors.add('consentVersion');
  }
  if (isSubmissionId(body.submissionId)) data.submissionId = body.submissionId.toLowerCase();
  else errors.add('submissionId');
  if (body.pageUrl !== undefined) {
    if (isPageUrl(body.pageUrl)) data.pageUrl = body.pageUrl;
    else errors.add('pageUrl');
  }
  return errors.size ? { ok: false, errors: [...errors] } : { ok: true, data };
}

function isPageUrl(value) {
  if (typeof value !== 'string' || value.length > 500 || !URL.canParse(value)) return false;
  return ['http:', 'https:'].includes(new URL(value).protocol);
}

/** Maps a validated sign-up to the portal's POST /api/v1/newsletter/subscriptions. */
export function toNewsletter(data, now = Date.now()) {
  return {
    submissionId: data.submissionId,
    email: data.email,
    language: data.lang,
    consentVersion: data.consentVersion,
    // Stamped here, not by the portal: a queued copy may reach it up to 72 hours later.
    consentAt: new Date(now).toISOString(),
    ...(data.pageUrl && { pageUrl: data.pageUrl }),
  };
}
