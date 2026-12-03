import React from 'react';
import { Button, Form, Spinner } from 'react-bootstrap';
import CountryCombobox from './CountryCombobox';
import { localizedHref } from '../lib/i18nRoutes';
import { pageUrl, useRelaySubmit } from '../lib/useRelaySubmit';
import { trackLead } from '../lib/trackLead';

// The "Learn More" contact form: posts to the relay (/api/contact), which sends it to the portal
// routed by division. On the homepage (Contact in HomeIsland.jsx) and in a landing page's Forms
// section (LandingForms.astro). `contact` and `enroll` are home.js's strings of those names
// (enroll for the country field); `divisions` maps solutions/academy/ventures to their names.
// Field ids carry a per-form prefix, so two forms can share a page.

const CONTACT_BLANK = {
  first: '',
  last: '',
  email: '',
  country: '',
  phone: '',
  message: '',
  website: '',
};

// The divisions: the values the relay accepts and the portal routes on
// (relay/forms.js), unchanged when the homepage pipeline was regrouped.
const CONTACT_DIVISIONS = ['codeboxx', 'solutions', 'academy', 'ventures'];

export default function ContactForm({ contact, enroll, divisions, lang }) {
  const uid = React.useId();
  const [f, setF] = React.useState(CONTACT_BLANK);
  const [division, setDivision] = React.useState('codeboxx');
  const [mobile, setMobile] = React.useState('yes');
  const [lg, setLg] = React.useState(lang === 'fr' ? 'fr' : 'en');
  const [consent, setConsent] = React.useState(false);
  const { status, submit } = useRelaySubmit('/api/contact');
  const set = (k) => (e) => setF((v) => Object.assign({}, v, { [k]: e.target.value }));
  const invalid = f.email.length > 0 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email);
  const ready = f.first && f.last && f.email && !invalid && f.country && f.phone && consent;
  const sending = status === 'sending';
  const send = async () => {
    const fields = { ...f, division, mobile, lang: lg, consent, pageUrl: pageUrl() };
    // Blank again after a success, so a second click can't send the same message twice.
    if (await submit(fields)) {
      trackLead({
        formId: 'contact',
        language: lang,
        email: f.email,
        phone: f.phone,
        country: f.country,
      });
      setF(CONTACT_BLANK);
      setConsent(false);
    }
  };
  const note = {
    sent: contact.sentNote,
    error: contact.errorNote,
    busy: contact.busyNote,
  }[status];
  return (
    <div className="panel">
      <h2 className="h2 h2-tight">{contact.formTitle}</h2>
      <div className="d-flex flex-column gap-2">
        <span className="field-label">{contact.divisionLabel}</span>
        <div className="d-flex gap-2 flex-wrap">
          {CONTACT_DIVISIONS.map((id) => (
            <Form.Check
              key={id}
              id={uid + 'division-' + id}
              type="checkbox"
              checked={division === id}
              onChange={() => setDivision(id)}
              label={id === 'codeboxx' ? 'CodeBoxx' : divisions[id].replace('CodeBoxx ', '')}
            />
          ))}
        </div>
      </div>
      <div className="form-row-2">
        <Form.Control
          placeholder={contact.firstPlaceholder}
          value={f.first}
          onChange={set('first')}
        />
        <Form.Control placeholder={contact.lastPlaceholder} value={f.last} onChange={set('last')} />
      </div>
      <Form.Group>
        <Form.Control
          placeholder={contact.emailPlaceholder}
          value={f.email}
          isInvalid={invalid}
          onChange={set('email')}
        />
        <Form.Control.Feedback type="invalid">{contact.invalidEmail}</Form.Control.Feedback>
      </Form.Group>
      <div className="form-row-2">
        <CountryCombobox
          id={uid + 'country'}
          label={enroll.countryLabel}
          lang={lang}
          value={f.country}
          onChange={(country) => setF((v) => ({ ...v, country }))}
          strings={enroll}
        />
        <Form.Control
          className="align-self-end"
          placeholder={contact.phonePlaceholder}
          value={f.phone}
          onChange={set('phone')}
        />
      </div>
      <div className="d-flex flex-column gap-2">
        <span className="field-label">{contact.mobileQ}</span>
        <div className="d-flex gap-2">
          <Form.Check
            id={uid + 'mobile-yes'}
            type="checkbox"
            checked={mobile === 'yes'}
            onChange={() => setMobile('yes')}
            label={contact.yes}
          />
          <Form.Check
            id={uid + 'mobile-no'}
            type="checkbox"
            checked={mobile === 'no'}
            onChange={() => setMobile('no')}
            label={contact.no}
          />
        </div>
      </div>
      <div className="d-flex flex-column gap-2">
        <span className="field-label">{contact.languageQ}</span>
        <div className="d-flex gap-2">
          <Form.Check
            id={uid + 'lang-en'}
            type="checkbox"
            checked={lg === 'en'}
            onChange={() => setLg('en')}
            label={contact.english}
          />
          <Form.Check
            id={uid + 'lang-fr'}
            type="checkbox"
            checked={lg === 'fr'}
            onChange={() => setLg('fr')}
            label={contact.french}
          />
        </div>
      </div>
      <Form.Group>
        <Form.Label htmlFor={uid + 'message'}>{contact.messageLabel}</Form.Label>
        <Form.Control
          id={uid + 'message'}
          as="textarea"
          rows={4}
          maxLength={2000}
          value={f.message}
          onChange={set('message')}
        />
      </Form.Group>
      <div className="d-flex gap-2 align-items-start">
        <Form.Check
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          aria-label={contact.consentTextPart1}
        />
        <span className="consent-text">
          {contact.consentTextPart1}
          <a href="mailto:info@codeboxx.com">info@codeboxx.com</a>
          {contact.consentTextPart2}
          <a href={localizedHref('/privacy-policy', lang)}>{contact.consentLinkText}</a>
          {contact.consentTextPart3}
        </span>
      </div>
      <div className="enroll-hp" aria-hidden="true">
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={f.website}
          onChange={set('website')}
        />
      </div>
      <div className="rule" />
      <div className="form-actions">
        <span
          className={'form-actions-note' + (status === 'sent' ? ' sent' : note ? ' error' : '')}
          aria-live="polite"
        >
          {note ?? contact.notSentNote}
        </span>
        <Button size="lg" disabled={!ready || sending} onClick={send}>
          {sending && <Spinner size="sm" aria-hidden="true" />}
          {sending ? contact.sending : contact.submit}
        </Button>
      </div>
    </div>
  );
}

// The division names the form shows, from home.js.
export const divisionNames = (home) => ({
  solutions: home.divisions.solutions.name,
  academy: home.divisions.academy.name,
  ventures: home.divisions.ventures.name,
});
