// The AI newsletter's sign-up box in the footer (NewsletterSignup.jsx).

// Sent with each sign-up, so the portal records which consent wording the visitor read. Change it
// whenever the wording in common.js (footer.newsletter) changes in either language.
export const NEWSLETTER_CONSENT_VERSION = 'website-2026-12';

// false hides the box everywhere, except on a page opened with ?newsletter=pilot.
export const NEWSLETTER_LIVE = true;

export const newsletterShown = (search) =>
  NEWSLETTER_LIVE || new URLSearchParams(search).get('newsletter') === 'pilot';
