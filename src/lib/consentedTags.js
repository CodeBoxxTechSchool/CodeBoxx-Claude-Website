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
 * Microsoft Advertising's Consent Mode for the UET tag (public/assets/js/microsoft-uet.js): queues
 * ad_storage "denied" for every visitor, then follows each CookieYes choice made on the page, so
 * withdrawing advertising consent reaches a UET tag that is already running. The tag itself loads
 * only after advertising consent, and grants ad_storage as it does.
 *
 * Tracking.astro inlines this function's source in the <head>, so it must not use anything from
 * outside its own body.
 */
export function microsoftConsent() {
  try {
    window.uetq = window.uetq || [];
    window.uetq.push('consent', 'default', { ad_storage: 'denied' });
    document.addEventListener('cookieyes_consent_update', () => {
      try {
        const granted = window.getCkyConsent?.()?.categories?.advertisement === true;
        window.uetq = window.uetq || [];
        window.uetq.push('consent', 'update', { ad_storage: granted ? 'granted' : 'denied' });
      } catch {
        // Tracking must never break the page.
      }
    });
  } catch {
    // Tracking must never break the page.
  }
}
