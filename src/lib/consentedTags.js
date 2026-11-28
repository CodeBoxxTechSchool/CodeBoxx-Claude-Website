/**
 * Runs the consent-gated tags from Tracking.astro (type="text/plain" + data-cookieyes) that are
 * still in the page and whose category the visitor accepted. CookieYes only runs the tags it held
 * back itself: when consent was saved on an earlier page view, it leaves them in the page as
 * text/plain and they would never run. Tags of a refused category stay off, and nothing runs
 * without CookieYes. Running it again finds nothing to do, since a switched-on tag is no longer
 * text/plain.
 *
 * Tracking.astro inlines this function's source in the <head>, so it must not use anything from
 * outside its own body.
 */
export function enableConsentedTags() {
  try {
    const consent = window.getCkyConsent?.()?.categories ?? {};
    for (const old of document.querySelectorAll('script[type="text/plain"][data-cookieyes]')) {
      const category = old.getAttribute('data-cookieyes');
      if (!consent[category.replace('cookieyes-', '')]) continue;
      const tag = document.createElement('script');
      tag.src = old.src;
      // A script added from code is async unless told otherwise; this keeps the local files
      // running in page order, like the parsed tags they replace.
      tag.async = old.async;
      tag.setAttribute('data-cookieyes', category);
      old.replaceWith(tag);
    }
  } catch {
    // Tracking must never break the page.
  }
}

/**
 * Google's and Microsoft's Consent Modes, from the visitor's CookieYes choice, for the tags that
 * run through Google Tag Manager (the Microsoft Advertising UET tag 97296573 is one, in
 * GTM-MB4RNSWK: it takes its consent from Google's signals, and counts their absence as consent).
 *
 * The defaults come from the choice saved in the cookieyes-consent cookie, read before any tag
 * loads: a returning visitor's tags start with their real consent, a new visitor's with all
 * denied. Each CookieYes event (its banner loaded with the saved choice, or a choice made on the
 * page) then sends an update, both ways. analytics drives analytics_storage; advertisement drives
 * ad_storage, ad_user_data and ad_personalization, and UET's ad_storage.
 *
 * Tracking.astro inlines this function's source in the <head> ahead of every tag (and ahead of
 * enableConsentedTags, so an update lands before the tags it lets run), so it must not use
 * anything from outside its own body.
 */
export function consentModes() {
  try {
    // cookieyes-consent: "consentid:…,consent:yes,action:yes,necessary:yes,analytics:no,…".
    const saved = () => {
      const choice = {};
      try {
        const cookie = document.cookie.split('; ').find((c) => c.startsWith('cookieyes-consent='));
        for (const pair of decodeURIComponent(cookie ? cookie.slice(18) : '').split(',')) {
          const [key, value] = pair.split(':');
          choice[key] = value === 'yes';
        }
      } catch {
        // No readable choice: everything stays denied.
      }
      return choice;
    };
    const signals = ({ analytics, advertisement }) => {
      const ads = advertisement === true ? 'granted' : 'denied';
      return {
        google: {
          analytics_storage: analytics === true ? 'granted' : 'denied',
          ad_storage: ads,
          ad_user_data: ads,
          ad_personalization: ads,
        },
        microsoft: { ad_storage: ads },
      };
    };
    window.dataLayer = window.dataLayer || [];
    const gtag = function () {
      window.dataLayer.push(arguments);
    };
    const first = signals(saved());
    gtag('consent', 'default', { ...first.google, wait_for_update: 500 });
    window.uetq = window.uetq || [];
    window.uetq.push('consent', 'default', first.microsoft);
    const update = () => {
      try {
        const next = signals(window.getCkyConsent?.()?.categories ?? saved());
        gtag('consent', 'update', next.google);
        window.uetq = window.uetq || [];
        window.uetq.push('consent', 'update', next.microsoft);
      } catch {
        // Tracking must never break the page.
      }
    };
    for (const type of ['cookieyes_banner_load', 'cookieyes_consent_update'])
      document.addEventListener(type, update);
  } catch {
    // Tracking must never break the page.
  }
}
