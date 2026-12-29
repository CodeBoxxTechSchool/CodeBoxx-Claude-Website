export default {
  nav: {
    about: 'À propos',
    aboutTeam: 'Équipe',
    aboutHistory: 'Historique',
    aboutAiDoneRight: '#AIDoneRight',
    aboutVisionMission: 'Vision et mission',
    solutions: 'Solutions',
    solutionsServices: 'Services',
    forge: 'CodeBoxx Forge',
    solutionsWorks: 'Réalisations',
    corporateTraining: 'Formation en entreprise',
    caseStudies: 'Études de cas',
    academy: 'Académie',
    academyCourses: 'Cours',
    academyCalendar: 'Calendrier',
    academyFinancing: 'Options de financement',
    academyFaq: 'FAQ',
    ventures: 'Ventures',
    blog: 'CodeBlog',
    contact: 'Nous joindre',
  },
  actions: {
    enrollNow: 'En savoir plus',
    contactUs: 'Nous joindre',
    talkWithCodi: 'Parler à Codi',
    close: 'Fermer',
    language: 'Langue',
    skipToContent: 'Passer au contenu principal',
  },
  social: { label: 'Réseaux sociaux', newTab: ' (s’ouvre dans un nouvel onglet)' },
  // See common.js (EN).
  notice: {
    label: 'Mise à jour juridique',
    text: [
      'Le 29 décembre 2026, nous avons mis à jour notre ',
      { label: 'Politique de confidentialité', href: '/privacy-policy' },
      ' et nos ',
      { label: 'Conditions générales', href: '/terms-conditions' },
      ', et publié les ',
      { label: 'Conditions d’utilisation de CodeBoxx Forge', href: '/forge-terms-of-use' },
      '.',
    ],
    close: 'Fermer cet avis',
  },
  footer: {
    tagline:
      'On bâtit des équipes natives en IA et des logiciels qui vont plus loin que les anciennes façons de faire.',
    columns: {
      // See common.js (EN) for why these only carry titles.
      codeboxx: { title: 'CodeBoxx' },
      solutions: { title: 'Solutions' },
      academy: { title: 'Académie' },
    },
    careers: 'Carrières',
    addresses: [
      ['St. Pete', '1101 4th Street South, Suite 300, St.\u00a0Petersburg, FL 33701'],
      ['Québec', '1020, rue Bouvier, bureau 400, Québec (Québec) G2K 2C9'],
    ],
    phone: { label: 'Téléphone', display: '1-800-887-2497', tel: '+18008872497' },
    // Florida CIE licensure disclosure. Rule 6E-2.004(11)(c)16, F.A.C. (as amended
    // 8-27-24) requires this exact phrase in all advertising, websites included;
    // "any other phrase or form" is a violation. So it's identical, in English, on
    // the FR site too (rendered lang="en"), and must not be reworded or translated.
    licensure: 'Licensed by the Florida Commission for Independent Education, License No. 9103.',
    legalLabel: 'Mentions légales',
    legal: [
      ['Politique de confidentialité', '/privacy-policy'],
      ['Conditions générales', '/terms-conditions'],
      ['Conditions d’utilisation Forge', '/forge-terms-of-use'],
    ],
    copyright: 'Copyright © 2026 CodeBoxx Technology Corporation. Tous droits réservés.',
    // See common.js (EN): changing `consent` needs a new NEWSLETTER_CONSENT_VERSION.
    newsletter: {
      title: 'L’infolettre IA de CodeBoxx',
      lead: 'L’essentiel de l’IA et des outils de codage, en quelques lignes, chaque semaine.',
      emailLabel: 'Adresse courriel',
      invalidEmail: 'Entrez une adresse courriel valide.',
      submit: 'M’abonner',
      sending: 'Abonnement…',
      consent:
        'En vous abonnant, vous acceptez de recevoir l’infolettre IA de CodeBoxx par courriel chaque semaine. Vous pouvez vous désabonner en tout temps.',
      privacyLink: 'Politique de confidentialité',
      sent: 'Il reste une étape : cliquez sur le bouton dans le courriel que nous venons de vous envoyer pour confirmer votre abonnement. Vous ne le trouvez pas? Vérifiez vos courriels indésirables.',
      error: 'Une erreur est survenue. Veuillez réessayer.',
      busy: 'Trop de tentatives. Veuillez patienter une minute, puis réessayer.',
      unverified: 'Nous n’avons pas pu vérifier que vous n’êtes pas un robot. Veuillez réessayer.',
    },
  },
};
