// A submission as the enroll drawer sends it, without a contact method.
export const VALID = {
  first: ' Ada ',
  last: 'Lovelace',
  email: ' Ada@Example.COM ',
  dial: '+1',
  phone: '(555) 555-0100',
  lang: 'fr',
  program: 'ai',
};

// A submission as Codi sends it: every field the drawer used to ask (until CLP-1438).
export const FULL = {
  ...VALID,
  birth: '1990-02-28',
  mobile: 'yes',
  contactBy: 'sms',
  street: '1 Main St',
  city: 'Québec',
  region: 'QC',
  country: 'ca',
  postal: 'G1A 1A1',
  heard: 'Recommandé par un ami',
};

// Submissions as the contact form and the pitch drawer send them.
export const CONTACT = {
  division: 'solutions',
  first: ' Ada ',
  last: 'Lovelace',
  email: ' Ada@Example.COM ',
  phone: ' +1 (555) 555-0100 ',
  mobile: 'no',
  lang: 'fr',
  country: 'ca',
  message: ' We need a team. ',
  consent: true,
  pageUrl: 'https://codeboxx.com/fr/#contact',
  submissionId: '3F2B8C1E-9A4D-4E6F-8B7A-1C2D3E4F5A6B',
};

export const PITCH = {
  first: 'Ada',
  last: 'Lovelace',
  email: 'ada@example.com',
  phone: '555-555-0100',
  projectType: 'web-app',
  description: 'An app for engines.',
  lang: 'en',
  consent: true,
  pageUrl: 'https://codeboxx.com/ventures/',
  submissionId: '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b',
};

export const NEWSLETTER = {
  email: ' Ada@Example.com ',
  lang: 'fr',
  consentVersion: 'website-2026-12',
  pageUrl: 'https://codeboxx.ai/fr/blogue/',
  turnstileToken: '0.browser-pass',
  submissionId: '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b',
};

// A file's content as the careers form sends it: plain base64.
export const base64 = (bytes) => Buffer.from(bytes).toString('base64');

export const PDF = Buffer.from('%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n');

export const CAREERS = {
  first: ' Ada ',
  last: 'Lovelace',
  email: ' Ada@Example.COM ',
  phone: '+1 (555) 555-0100',
  position: ' Full-stack developer ',
  startDate: '2026-11-02',
  lang: 'fr',
  consent: true,
  pageUrl: 'https://codeboxx.com/fr/carrieres/',
  submissionId: '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b',
  cv: { fileName: 'Ada Lovelace CV.pdf', content: base64(PDF) },
};
