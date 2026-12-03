import React from 'react';
import EnrollForm from '../EnrollForm';
import ContactForm from '../ContactForm';

// One form of a landing page's Forms section (LandingForms.astro), the same as elsewhere on the
// site, so leads go where they always go: the Academy application (EnrollForm.jsx, /api/enroll,
// for the Full-Stack or the Advanced AI program, as /academy's drawer) or the "Learn More"
// contact form (ContactForm.jsx, /api/contact, as the homepage's). `form` is the editor's pick:
// enrollFsd, enrollAi or learnMore. `strings`: home.js's enroll and contact strings, and the
// division names.
export default function LandingForm({ form, lang, strings }) {
  const { enroll, contact, divisions } = strings;
  if (form === 'learnMore')
    return <ContactForm contact={contact} enroll={enroll} divisions={divisions} lang={lang} />;
  const program = form === 'enrollFsd' ? 'fsd' : 'ai';
  return (
    <div className="panel">
      <div className="d-flex flex-column gap-3 align-items-start">
        <span className="kicker">{enroll.kicker}</span>
        <h2 className="h2 h2-tight">{enroll.titles[program]}</h2>
      </div>
      <EnrollForm program={program} enroll={enroll} lang={lang} />
    </div>
  );
}
