// Nav, footer, and other strings shared across every page. NAV/footer structure
// (hrefs, column keys) stays in ChromeIsland.jsx — only the display text lives here.
export default {
  nav: {
    about: 'About',
    aboutTeam: 'Team',
    aboutHistory: 'History',
    aboutVisionMission: 'Vision & Mission',
    aboutAiDoneRight: '#AIDoneRight',
    solutions: 'Solutions',
    solutionsServices: 'Services',
    forge: 'CodeBoxx Forge',
    solutionsWorks: 'Works',
    corporateTraining: 'Corporate Training',
    caseStudies: 'Case Studies',
    academy: 'Academy',
    academyCourses: 'Courses',
    academyCalendar: 'Calendar',
    academyFinancing: 'Financing Options',
    academyFaq: 'FAQ',
    ventures: 'Ventures',
    blog: 'CodeBlog',
    contact: 'Contact Us',
  },
  actions: {
    enrollNow: 'Learn More',
    contactUs: 'Contact Us',
    talkWithCodi: 'Talk With Codi',
    close: 'Close',
    language: 'Language',
    skipToContent: 'Skip to main content',
  },
  // Header social bar: the nav's name, and what follows each network's name in its
  // link label (the links open in a new tab).
  social: { label: 'Social media', newTab: ' (opens in a new tab)' },
  // The notice at the top of every page (src/lib/siteNotice.js).
  notice: {
    label: 'Legal update',
    text: [
      'On December 29, 2026, we updated our ',
      { label: 'Privacy Policy', href: '/privacy-policy' },
      ' and ',
      { label: 'Terms and Conditions', href: '/terms-conditions' },
      ', and published the ',
      { label: 'CodeBoxx Forge Terms of Use', href: '/forge-terms-of-use' },
      '.',
    ],
    close: 'Close this notice',
  },
  footer: {
    tagline: 'We build AI-Native teams and software that outwork the old way.',
    columns: {
      // Only titles here — ChromeIsland.jsx builds every column's
      // actual links straight from nav.* + the same hrefs the top menu uses,
      // so the footer can't silently drift out of sync with it.
      codeboxx: { title: 'CodeBoxx' },
      solutions: { title: 'Solutions' },
      academy: { title: 'Academy' },
    },
    // Footer only: not in the top menu, so not under nav.
    careers: 'Careers',
    // [city label, street address] — shown under the tagline.
    addresses: [
      ['St. Pete', '1101 4th Street South, Suite 300, St.\u00a0Petersburg, FL 33701'],
      ['Quebec City', '400-1020 Bouvier Street, Quebec City, QC G2K 2C9'],
    ],
    phone: { label: 'Phone', display: '1-800-887-2497', tel: '+18008872497' },
    // [label, path] — shown in the middle of the subfooter.
    // Florida CIE licensure disclosure. Rule 6E-2.004(11)(c)16, F.A.C. (as amended
    // 8-27-24) requires this exact phrase in all advertising, websites included;
    // "any other phrase or form" is a violation. So it's identical, in English, on
    // the FR site too (rendered lang="en"), and must not be reworded or translated.
    licensure: 'Licensed by the Florida Commission for Independent Education, License No. 9103.',
    legalLabel: 'Legal',
    legal: [
      ['Privacy Policy', '/privacy-policy'],
      ['Terms and Conditions', '/terms-conditions'],
      ['Forge Terms of Use', '/forge-terms-of-use'],
    ],
    copyright: 'Copyright © 2026 CodeBoxx Technology Corporation. All Rights Reserved.',
    // The AI newsletter's sign-up box. Changing `consent` (here or in French) needs a new
    // NEWSLETTER_CONSENT_VERSION in src/lib/newsletter.js: the portal keeps which wording was read.
    newsletter: {
      title: 'The CodeBoxx AI newsletter',
      lead: 'News from the AI makers and the coding tools, in a few short lines, every week.',
      emailLabel: 'Email address',
      invalidEmail: 'Enter a valid email address.',
      submit: 'Subscribe',
      sending: 'Subscribing…',
      consent:
        'By subscribing, you agree to receive the CodeBoxx AI newsletter by email every week. You can unsubscribe at any time.',
      privacyLink: 'Privacy Policy',
      sent: 'One more step: click the button in the email we just sent you to confirm your subscription. Can’t find it? Check your spam folder.',
      error: 'Something went wrong. Please try again.',
      busy: 'Too many attempts. Please wait a minute and try again.',
      unverified: 'We couldn’t verify that you’re not a robot. Please try again.',
    },
  },
};
