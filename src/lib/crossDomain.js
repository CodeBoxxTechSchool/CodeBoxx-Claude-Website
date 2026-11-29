/**
 * The Forge 20 order configurator lives on another domain, buildorder.codeboxx.com, which can't
 * read codeboxx.ai's cookies, so an ad click's ID would stop at the link and a deposit paid there
 * would count for no campaign. Google's click ID travels by itself: google-ads.js and
 * google-analytics.js set gtag's linker for that host, which adds a _gl parameter to the link.
 * This does the same for Microsoft Advertising's click ID (msclkid), which UET keeps in its
 * _uetmsclkid cookie ("_uet" + the ID): on the way to the configurator, the link gets
 * ?msclkid=<ID>, and UET there picks it up from the address. The ID comes from that cookie, or
 * from this page's own address when UET has not stored it yet. Only with advertising consent.
 *
 * Tracking.astro inlines this function's source in the <head>, so it must not use anything from
 * outside its own body.
 */
export function carryMsclkid() {
  try {
    const add = (event) => {
      try {
        const link = event.target?.closest?.('a[href]');
        if (!link || link.hostname !== 'buildorder.codeboxx.com') return;
        if (window.getCkyConsent?.()?.categories?.advertisement !== true) return;
        const cookie = document.cookie.split('; ').find((c) => c.startsWith('_uetmsclkid='));
        const id =
          (cookie ? decodeURIComponent(cookie.slice(12)).replace(/^_uet/, '') : '') ||
          new URLSearchParams(window.location.search).get('msclkid') ||
          '';
        if (!/^[\w-]{1,100}$/.test(id)) return;
        const url = new URL(link.href);
        url.searchParams.set('msclkid', id);
        link.href = url.href;
      } catch {
        // Tracking must never break the page.
      }
    };
    // Before the browser follows the link: a press of any mouse button (new tab, context menu
    // included), Enter on a focused link, and the click itself.
    for (const type of ['mousedown', 'keydown', 'click'])
      document.addEventListener(type, add, true);
  } catch {
    // Tracking must never break the page.
  }
}
