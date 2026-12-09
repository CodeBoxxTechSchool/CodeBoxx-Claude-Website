// The AI newsletter's sign-up: the footer's box, its page (/ai-newsletter/, /fr/infolettre-ia/)
// and the card at the end of each blog post, all through NewsletterSignup.jsx.

// Sent with each sign-up, so the portal records which consent wording the visitor read. Change it
// whenever the wording in common.js (footer.newsletter) changes in either language.
export const NEWSLETTER_CONSENT_VERSION = 'website-2026-12';

// false hides the sign-up everywhere, except on a page opened with ?newsletter=pilot. The
// newsletter's page is still built then, but kept out of search engines and the sitemap.
export const NEWSLETTER_LIVE = true;

export const newsletterShown = (search) =>
  NEWSLETTER_LIVE || new URLSearchParams(search).get('newsletter') === 'pilot';
