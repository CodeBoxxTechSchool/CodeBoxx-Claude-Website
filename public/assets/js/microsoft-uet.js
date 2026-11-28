// Microsoft Advertising UET tag (ti 97296573, single-page navigation tracked). Loaded by
// Tracking.astro only after CookieYes advertising consent, so it first grants ad_storage under
// Microsoft's Consent Mode; the default, "denied", is queued in the <head> for every visitor
// (microsoftConsent in src/lib/consentedTags.js). Both reach UET ahead of its pageLoad.
window.uetq = window.uetq || [];
window.uetq.push('consent', 'update', { ad_storage: 'granted' });
(function (w, d, t, u, o) {
  w[u] = w[u] || [];
  o.ts = new Date().getTime();
  var n = d.createElement(t);
  n.src = 'https://bat.bing.net/bat.js?ti=' + o.ti + ('uetq' != u ? '&q=' + u : '');
  n.async = 1;
  n.onload = n.onreadystatechange = function () {
    var s = this.readyState;
    if (!s || s === 'loaded' || s === 'complete') {
      o.q = w[u];
      w[u] = new UET(o);
      w[u].push('pageLoad');
      n.onload = n.onreadystatechange = null;
    }
  };
  var i = d.getElementsByTagName(t)[0];
  i.parentNode.insertBefore(n, i);
})(window, document, 'script', 'uetq', { ti: '97296573', enableAutoSpaTracking: true });
