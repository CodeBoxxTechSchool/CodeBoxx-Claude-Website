// Google Ads conversion tracking: AW-11226981671 (Forge bookings) and AW-16665523741 (every lead);
// src/lib/trackLead.js sends both conversions. Loaded by Tracking.astro only after CookieYes
// advertising consent, alongside gtag.js for AW-11226981671 (one gtag.js serves both IDs).
window.dataLayer = window.dataLayer || [];
function gtag() {
  window.dataLayer.push(arguments);
}
window.gtag = window.gtag || gtag;
gtag('js', new Date());
// The Forge 20 order configurator, on another domain: carry the visitor's Google IDs (click
// ID, Analytics client ID) to it in a _gl parameter. See src/lib/crossDomain.js.
gtag('set', 'linker', { domains: ['buildorder.codeboxx.com'] });
gtag('config', 'AW-11226981671');
gtag('config', 'AW-16665523741');
