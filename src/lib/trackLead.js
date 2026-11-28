// Where a received lead is reported. The tags themselves load in Tracking.astro.
const GA4_ID = 'G-7L7VBFGNTF';
const ADS_CONVERSION = 'AW-16665523741/J94oCPfX3PYZEJ3s3oo-';

/**
 * Reports a received enroll, contact or pitch form as a GA4 generate_lead event (analytics
 * consent), a Google Ads conversion and a Microsoft Advertising submit_lead_form event
 * (advertising consent). Nothing is sent or queued without the matching CookieYes consent.
 */
export function trackLead({ formId, program, language }) {
  if (typeof window === 'undefined') return;
  let consent;
  try {
    consent = window.getCkyConsent?.()?.categories ?? {};
  } catch {
    return; // Tracking must never break the form's success.
  }
  try {
    const gtag = window.gtag;
    // Checked per tag: gtag exists once either consent is given, and an event sent to a tag that
    // wasn't configured still makes gtag.js fetch that tag's code.
    if (typeof gtag === 'function') {
      if (consent.analytics) {
        // page_language, not language: gtag.js reads `language` as the visitor's browser language.
        const params = { send_to: GA4_ID, form_id: formId, page_language: language };
        if (program) params.program = program;
        gtag('event', 'generate_lead', params);
      }
      // No value: Ads applies the conversion action's default, so bidding history carries over.
      if (consent.advertisement) gtag('event', 'conversion', { send_to: ADS_CONVERSION });
    }
  } catch {
    // Tracking must never break the form's success.
  }
  try {
    // The UET queue exists for every visitor (its Consent Mode default), so consent is checked
    // here too. A Microsoft Ads conversion goal counts it: custom event, action submit_lead_form.
    if (consent.advertisement && window.uetq) {
      const params = { event_category: 'lead', event_label: formId };
      window.uetq.push('event', 'submit_lead_form', params);
    }
  } catch {
    // Tracking must never break the form's success.
  }
}
