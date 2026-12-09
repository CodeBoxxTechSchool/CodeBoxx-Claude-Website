import React from 'react';
import { Button, Form, Spinner } from 'react-bootstrap';
import { localizedHref } from '../lib/i18nRoutes';
import { NEWSLETTER_CONSENT_VERSION, newsletterShown } from '../lib/newsletter';
import { pageUrl, useRelaySubmit } from '../lib/useRelaySubmit';

// The AI newsletter's sign-up box, in the footer. The visitor is subscribed in the page's language;
// pressing Subscribe after the consent sentence is the consent, so there is no checkbox. Posts to
// the relay's /api/newsletter, which passes it to the portal with the wording's version.
export default function NewsletterSignup({ lang, pathname, t }) {
  // Decided in the browser, because ?newsletter=pilot isn't known when the page is prerendered.
  const [shown, setShown] = React.useState(false);
  React.useEffect(() => setShown(newsletterShown(location.search)), []);
  const [email, setEmail] = React.useState('');
  const [website, setWebsite] = React.useState('');
  const { status, submit } = useRelaySubmit('/api/newsletter');
  if (!shown) return null;

  const invalid = email.length > 0 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const sending = status === 'sending';
  const send = async (e) => {
    e.preventDefault();
    if (!email.trim() || invalid || sending) return;
    const fields = {
      email: email.trim(),
      lang,
      consentVersion: NEWSLETTER_CONSENT_VERSION,
      pageUrl: pageUrl(),
      website,
    };
    if (await submit(fields)) setEmail('');
  };
  const note = { sent: t.sent, error: t.error, busy: t.busy }[status];

  return (
    <section className="footer-newsletter" aria-labelledby="footer-newsletter-title">
      <div className="footer-newsletter-intro">
        <h3 id="footer-newsletter-title" className="footer-newsletter-title">
          {t.title}
        </h3>
        <p className="footer-newsletter-lead">{t.lead}</p>
      </div>
      <Form className="footer-newsletter-form" noValidate onSubmit={send}>
        <div className="footer-newsletter-row">
          <Form.Group className="footer-newsletter-field">
            <Form.Control
              type="email"
              aria-label={t.emailLabel}
              placeholder={t.emailLabel}
              autoComplete="email"
              maxLength={254}
              value={email}
              isInvalid={invalid}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Form.Control.Feedback type="invalid">{t.invalidEmail}</Form.Control.Feedback>
          </Form.Group>
          <Button type="submit" disabled={!email.trim() || invalid || sending}>
            {sending && <Spinner size="sm" aria-hidden="true" />}
            {sending ? t.sending : t.submit}
          </Button>
        </div>
        <div className="enroll-hp" aria-hidden="true">
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>
        <p className="footer-newsletter-consent">
          {t.consent} <a href={localizedHref('/privacy-policy', lang, pathname)}>{t.privacyLink}</a>
        </p>
        <p
          className={
            'footer-newsletter-note' + (status === 'sent' ? ' sent' : note ? ' error' : '')
          }
          aria-live="polite"
        >
          {note}
        </p>
      </Form>
    </section>
  );
}
