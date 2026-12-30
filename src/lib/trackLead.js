// Where a received lead is reported. The tags themselves load in Tracking.astro.
const GA4_ID = 'G-7L7VBFGNTF';
const ADS_CONVERSION = 'AW-16665523741/J94oCPfX3PYZEJ3s3oo-';
// A conversation booked from a Forge page's contact form, in the account that runs the Forge
// campaign (label from Nicolas Genest, Dec 2026).
const ADS_FORGE_BOOKING = 'AW-11226981671/ZMTtCMmxkdgdEKfKuOkp';
// The contact forms' countries (ISO codes) whose numbers take +1 and 10 digits.
const NANP = new Set(['US', 'CA', 'PR']);

/**
 * A phone number as typed, in E.164 (+ then 8 to 15 digits), or '' when its country code can't be
 * told: written with its own + (or 00), or with the enroll form's dial code (a national 0 dropped
 * outside +1), or 10 digits (or 11 starting with 1) from a US or Canadian contact form.
 */
export function e164({ phone = '', dial = '', country = '' } = {}) {
  const raw = String(phone).trim();
  const digits = raw.replace(/\D/g, '');
  const nanp = (d) => (d.length === 10 ? '1' + d : d.length === 11 && d[0] === '1' ? d : '');
  let full = '';
  if (raw.startsWith('+')) full = digits;
  else if (raw.startsWith('00')) full = digits.slice(2);
  else if (dial) {
    const code = String(dial).replace(/\D/g, '');
    full = code === '1' ? nanp(digits) : digits && code + digits.replace(/^0/, '');
  } else if (NANP.has(country)) full = nanp(digits);
  return full.length >= 8 && full.length <= 15 ? '+' + full : '';
}

/**
 * Reports a received enroll, contact or pitch form as a GA4 generate_lead event (analytics
 * consent), a Google Ads conversion and a Microsoft Advertising submit_lead_form event
 * (advertising consent). Nothing is sent or queued without the matching CookieYes consent.
 * `forge`: sent from a Forge page's contact form, which also counts as a Forge booking in Google Ads.
 *
 * With advertising consent, the visitor's email and phone (`dial`: the enroll form's country code;
 * `country`: the contact forms' ISO code) also go to Microsoft's enhanced conversions, which the
 * UET tag hashes in the browser before sending.
 */
export function trackLead({ formId, program, language, email, phone, dial, country, forge }) {
  if (typeof window === 'undefined') return;
  let consent;
  try {
    consent = window.getCkyConsent?.()?.categories ?? {};
  } catch {
    return; // Tracking must never break the form's success.
  }
  try {
    const gtag = window.gtag;
    // Checked per tag: gtag exists for every visitor (GTM-MB4RNSWK's snippet defines it), and an
    // event sent to a tag that wasn't configured still makes gtag.js fetch that tag's code.
    if (typeof gtag === 'function') {
      if (consent.analytics) {
        // page_language, not language: gtag.js reads `language` as the visitor's browser language.
        const params = { send_to: GA4_ID, form_id: formId, page_language: language };
        if (program) params.program = program;
        gtag('event', 'generate_lead', params);
      }
      // No value: Ads applies the conversion action's default, so bidding history carries over.
      if (consent.advertisement) {
        gtag('event', 'conversion', { send_to: ADS_CONVERSION });
        if (forge) gtag('event', 'conversion', { send_to: ADS_FORGE_BOOKING });
      }
    }
  } catch {
    // Tracking must never break the form's success.
  }
  try {
    // The UET queue exists for every visitor (its Consent Mode default), so consent is checked
    // here too. A Microsoft Ads conversion goal counts it: custom event, action submit_lead_form.
    if (consent.advertisement && window.uetq) {
      // Enhanced conversions: set ahead of the event it's matched to; '' for a missing field.
      const em = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const ph = e164({ phone, dial, country });
      if (em || ph) window.uetq.push('set', { pid: { em, ph } });
      const params = { event_category: 'lead', event_label: formId };
      window.uetq.push('event', 'submit_lead_form', params);
    }
  } catch {
    // Tracking must never break the form's success.
  }
}
