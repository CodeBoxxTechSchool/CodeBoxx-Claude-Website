// The notice at the top of every page when a legal document changes significantly, as section 13
// of the Privacy Policy promises (SiteNotice.astro; text in common.js `notice`). For the next one,
// change the text, both dates and `id`: whoever closed the previous notice then sees the new one.
export const SITE_NOTICE = {
  id: 'legal-2026-12-29',
  // The first day without it. The site is rebuilt every day, so it goes away by itself.
  until: '2027-01-29',
};

// Where the browser remembers the id of the last notice the visitor closed.
export const NOTICE_KEY = 'codeboxx-notice-closed';

export const noticeShown = (now = new Date(), { until } = SITE_NOTICE) => now < new Date(until);
