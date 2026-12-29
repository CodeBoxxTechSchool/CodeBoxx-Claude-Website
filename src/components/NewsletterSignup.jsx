import React from 'react';
import { Button, Form, Spinner } from 'react-bootstrap';
import { localizedHref } from '../lib/i18nRoutes';
import { NEWSLETTER_CONSENT_VERSION, NEWSLETTER_LIVE, newsletterShown } from '../lib/newsletter';
import { pageUrl, useRelaySubmit } from '../lib/useRelaySubmit';
import { useTurnstile } from '../lib/useTurnstile';

// The AI newsletter's sign-up form. The newsletter is sent in the page's language; pressing
// Subscribe after the consent sentence is the consent, so there is no checkbox. Posts to the
// relay's /api/newsletter, which checks the Turnstile pass, then passes the sign-up to the portal
// with the wording's version. The visitor is subscribed once they click the button the portal
// emails them.
// `prefix` names the classes: the footer's box keeps its own look (_chrome.scss), the page and the
// post card share theirs (_newsletter.scss). `free` is the line shown above the consent sentence.
function NewsletterForm({ lang, pathname, t, prefix, free }) {
  const [email, setEmail] = React.useState('');
  const [website, setWebsite] = React.useState('');
  const { status, setStatus, submit, errors } = useRelaySubmit('/api/newsletter');
  const { boxRef, start, getPass, discard } = useTurnstile('newsletter', lang);

  const invalid = email.length > 0 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const sending = status === 'sending';
  const send = async (e) => {
    e.preventDefault();
    if (!email.trim() || invalid || sending) return;
    setStatus('sending');
    const turnstileToken = await getPass();
    if (!turnstileToken) {
      setStatus('unverified');
      return;
    }
    const fields = {
      email: email.trim(),
      lang,
      consentVersion: NEWSLETTER_CONSENT_VERSION,
      pageUrl: pageUrl(),
      website,
      turnstileToken,
    };
    if (await submit(fields)) setEmail('');
    discard();
  };
  const note = {
    sent: t.sent,
    error: errors?.includes('turnstile') ? t.unverified : t.error,
    busy: t.busy,
    unverified: t.unverified,
  }[status];

  return (
    <Form className={prefix + '-form'} noValidate onSubmit={send}>
      <div className={prefix + '-row'}>
        <Form.Group className={prefix + '-field'}>
          <Form.Control
            type="email"
            aria-label={t.emailLabel}
            placeholder={t.emailLabel}
            autoComplete="email"
            maxLength={254}
            value={email}
            isInvalid={invalid}
            // The bot check can hold a submit for as long as the visitor takes to click.
            readOnly={sending}
            onFocus={start}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Form.Control.Feedback type="invalid">{t.invalidEmail}</Form.Control.Feedback>
        </Form.Group>
        <Button type="submit" disabled={!email.trim() || invalid || sending}>
          {sending && <Spinner size="sm" aria-hidden="true" />}
          {sending ? t.sending : t.submit}
        </Button>
      </div>
      <div ref={boxRef} className={prefix + '-check'} />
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
      {free && <p className={prefix + '-free'}>{free}</p>}
      <p className={prefix + '-consent'}>
        {t.consent} <a href={localizedHref('/privacy-policy', lang, pathname)}>{t.privacyLink}</a>
      </p>
      <p
        className={prefix + '-note' + (status === 'sent' ? ' sent' : note ? ' error' : '')}
        aria-live="polite"
      >
        {note}
      </p>
    </Form>
  );
}

// `variant`: 'footer' (the box in every page's footer), 'page' (the form alone, in the
// newsletter page's hero) or 'card' (the box at the end of a blog post, with its own heading).
// `t` is common.js footer.newsletter; `free` and `card` ({ kicker, title, lead }) come from
// newsletter.js, for the page and the card.
export default function NewsletterSignup({ lang, pathname, t, variant = 'footer', free, card }) {
  // Starts at NEWSLETTER_LIVE so a live sign-up is in the prerendered HTML. ?newsletter=pilot isn't
  // known when the page is prerendered, so the browser has the last word.
  const [shown, setShown] = React.useState(NEWSLETTER_LIVE);
  React.useEffect(() => setShown(newsletterShown(location.search)), []);
  if (!shown) return null;

  if (variant === 'page') {
    return <NewsletterForm lang={lang} pathname={pathname} t={t} prefix="nl" free={free} />;
  }
  if (variant === 'card') {
    return (
      // lang: a French post not translated yet is marked English around the card.
      <aside className="nl-card" lang={lang} aria-labelledby="nl-card-title">
        <p className="nl-kicker">{card.kicker}</p>
        <h2 id="nl-card-title" className="nl-card-title">
          {card.title}
        </h2>
        <p className="nl-lead">{card.lead}</p>
        <NewsletterForm lang={lang} pathname={pathname} t={t} prefix="nl" free={free} />
      </aside>
    );
  }
  return (
    <section className="footer-newsletter" aria-labelledby="footer-newsletter-title">
      <div className="footer-newsletter-intro">
        <h3 id="footer-newsletter-title" className="footer-newsletter-title">
          {t.title}
        </h3>
        <p className="footer-newsletter-lead">{t.lead}</p>
      </div>
      <NewsletterForm lang={lang} pathname={pathname} t={t} prefix="footer-newsletter" />
    </section>
  );
}
