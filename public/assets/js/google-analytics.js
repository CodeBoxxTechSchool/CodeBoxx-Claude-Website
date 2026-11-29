// Google Analytics 4 (G-7L7VBFGNTF), loaded directly with gtag.js. Loaded by
// Tracking.astro only after CookieYes analytics consent. (GTM-K83Z8XD carries a
// separate GA4 property, G-TWDY5EXTEZ.)
window.dataLayer = window.dataLayer || [];
function gtag() {
  window.dataLayer.push(arguments);
}
window.gtag = window.gtag || gtag;
gtag('js', new Date());
// The Forge 20 order configurator, on another domain: carry the visitor's Google IDs (click
// ID, Analytics client ID) to it in a _gl parameter. See src/lib/crossDomain.js.
gtag('set', 'linker', { domains: ['buildorder.codeboxx.com'] });
gtag('config', 'G-7L7VBFGNTF');
