import React from 'react';
import { flushSync } from 'react-dom';
import { Button, Form, Spinner } from 'react-bootstrap';
import { suggestEmail } from '../lib/emailTypos';
import { useRelaySubmit } from '../lib/useRelaySubmit';
import { trackLead } from '../lib/trackLead';

// The Academy application form: posts to the relay (/api/enroll), which creates the lead in the
// student portal; the portal then emails the link to create the portal account. Shown in the
// enroll drawer (EnrollDrawer.jsx, on /academy and the homepage) and inline in a landing page's
// Forms section (LandingForms.astro). `program` is 'fsd' or 'ai'; `enroll` is home.js's `enroll`
// strings. `Body` wraps each of its two views (the form, and the "received" note), e.g.
// Offcanvas.Body in the drawer. `openKey` changes when the drawer reopens, which clears an old
// "sent" or error state but keeps what was typed.

// Phone country codes/abbreviations — not translated (not prose).
const DIAL_CODES = [
  ['+1', 'US/CA'],
  ['+33', 'FR'],
  ['+44', 'UK'],
  ['+52', 'MX'],
  ['+55', 'BR'],
  ['+61', 'AU'],
  ['+91', 'IN'],
  ['+234', 'NG'],
];

// options: [{ value, label }] — value is a stable, language-independent key so a
// language switch mid-form can't leave `value` holding a now-nonexistent old-language
// option string (which is what plain-string options did before, and which is why
// EnrollDrawer's radios below pass value/label pairs instead of the display text).
function RadioRow({ label, options, value, onChange }) {
  const id = React.useId();
  return (
    <div className="d-flex flex-column gap-2" role="group" aria-labelledby={id}>
      <Form.Label className="mb-0" id={id}>
        {label}
      </Form.Label>
      <div className="d-flex gap-3 flex-wrap">
        {options.map((o) => (
          <Form.Check
            key={o.value}
            id={`${id}-${o.value}`}
            type="checkbox"
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            label={o.label}
          />
        ))}
      </div>
    </div>
  );
}

const ENROLL_BLANK = {
  first: '',
  last: '',
  email: '',
  dial: '+1',
  phone: '',
  website: '',
};

export default function EnrollForm({ program, enroll, lang: pageLang, Body = 'div', openKey }) {
  const [form, setForm] = React.useState(ENROLL_BLANK);
  // The portal emails the applicant in the page's language.
  const lang = pageLang === 'fr' ? 'fr' : 'en';
  const [contactBy, setContactBy] = React.useState('');
  const { status, setStatus, submit } = useRelaySubmit('/api/enroll');
  const [emailHint, setEmailHint] = React.useState(null);
  const emailRef = React.useRef(null);
  const sentRef = React.useRef(null);
  React.useEffect(() => {
    if (openKey) setStatus((s) => (s === 'sending' ? s : 'idle'));
  }, [openKey]);
  React.useEffect(() => {
    if (status === 'sent') sentRef.current?.focus();
  }, [status]);
  const set = (k) => (e) => setForm((f) => Object.assign({}, f, { [k]: e.target.value }));
  const invalid = form.email.length > 0 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email);
  const ready = form.first && form.last && form.email && !invalid && form.dial && form.phone;
  const submitAgain = () => {
    flushSync(() => setStatus('idle'));
    emailRef.current?.focus();
  };
  const sending = status === 'sending';
  const note = { error: enroll.errorNote, busy: enroll.busyNote }[status];
  return (
    <React.Fragment>
      {status === 'sent' && (
        <Body className="d-flex flex-column gap-3">
          <h3 className="ptitle" ref={sentRef} tabIndex={-1}>
            {enroll.receivedNote}
          </h3>
          <p className="pbody">
            {enroll.linkSentBefore}
            <strong>{form.email.trim()}</strong>
            {enroll.linkSentAfter}
          </p>
          <p className="pbody">
            {enroll.wrongAddress}{' '}
            <button type="button" className="inline-link" onClick={submitAgain}>
              {enroll.submitAgain}
            </button>
          </p>
        </Body>
      )}
      {/* Hidden rather than unmounted after sending, so "Submit again" finds it as it was. */}
      <Body className={status === 'sent' ? 'd-none' : 'd-flex flex-column gap-4'}>
        <h3 className="ptitle">{enroll.applyTitle}</h3>
        <p className="pbody">
          {enroll.alreadyHave}
          <a
            href="https://portal.codeboxx.dev/Identity/Account/Login"
            target="_blank"
            rel="noopener"
          >
            {enroll.logIn}
          </a>
        </p>
        <div className="form-row-2">
          <Form.Control
            placeholder={enroll.firstPlaceholder}
            value={form.first}
            onChange={set('first')}
          />
          <Form.Control
            placeholder={enroll.lastPlaceholder}
            value={form.last}
            onChange={set('last')}
          />
        </div>
        <Form.Group>
          <Form.Control
            ref={emailRef}
            placeholder={enroll.emailPlaceholder}
            value={form.email}
            isInvalid={invalid}
            onChange={(e) => {
              set('email')(e);
              setEmailHint(null);
            }}
            onBlur={() => setEmailHint(suggestEmail(form.email))}
          />
          <Form.Control.Feedback type="invalid">{enroll.invalidEmail}</Form.Control.Feedback>
          {emailHint && (
            <Form.Text as="p" className="mb-0">
              {enroll.didYouMean}
              <button
                type="button"
                className="inline-link"
                onClick={() => {
                  setForm((f) => ({ ...f, email: emailHint }));
                  setEmailHint(null);
                }}
              >
                {emailHint}
              </button>
              {enroll.didYouMeanEnd}
            </Form.Text>
          )}
        </Form.Group>
        <Form.Group>
          <Form.Label>{enroll.phoneNumberLabel}</Form.Label>
          <div className="phone-row">
            <Form.Select
              aria-label={enroll.countryCodeLabel}
              value={form.dial}
              onChange={set('dial')}
            >
              {DIAL_CODES.map(([c, n]) => (
                <option key={c} value={c}>
                  {c} {n}
                </option>
              ))}
            </Form.Select>
            <Form.Control
              aria-label={enroll.phoneNumberLabel}
              placeholder={enroll.phonePlaceholder}
              value={form.phone}
              onChange={set('phone')}
            />
          </div>
        </Form.Group>
        <RadioRow
          label={enroll.contactMethodQ}
          options={[
            { value: 'phone', label: enroll.phone },
            { value: 'sms', label: enroll.sms },
            { value: 'email', label: enroll.email },
          ]}
          value={contactBy}
          // Optional: clicking the chosen one again clears it.
          onChange={(v) => setContactBy((c) => (c === v ? '' : v))}
        />
        <p className="pbody">{enroll.nextStepNote}</p>
        {/* Honeypot: off-screen rather than display:none, which some bots skip. */}
        <div className="enroll-hp" aria-hidden="true">
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={form.website}
            onChange={set('website')}
          />
        </div>
        <div className="rule" />
        <div className="form-actions">
          <span className={'form-actions-note' + (note ? ' error' : '')} aria-live="polite">
            {note}
          </span>
          <Button
            size="lg"
            disabled={!ready || sending}
            onClick={async () => {
              const fields = { ...form, lang, program };
              if (contactBy) fields.contactBy = contactBy;
              if (await submit(fields))
                trackLead({
                  formId: 'enroll',
                  program,
                  language: pageLang,
                  email: form.email,
                  phone: form.phone,
                  dial: form.dial,
                });
            }}
          >
            {sending && <Spinner size="sm" aria-hidden="true" />}
            {sending ? enroll.sending : enroll.submit}
          </Button>
        </div>
      </Body>
    </React.Fragment>
  );
}
