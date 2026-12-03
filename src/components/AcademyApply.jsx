import React from 'react';
import EnrollDrawer from './EnrollDrawer';

// /academy's enroll drawer: the page's one island. The program cards' Learn More buttons
// (AcademyPage.astro, `data-enroll-program` = the program's title) open it for their program; the
// drawer reads the program from that title. Without JS those buttons are plain #programs links.
// `programs` is the program titles (academy.js); `enroll` comes from home.js, the same strings
// as the homepage's drawer.

export default function AcademyApply({ programs, enroll, common, lang }) {
  const [course, setCourse] = React.useState(null);
  React.useEffect(() => {
    const open = (e) => {
      const button = e.target.closest?.('[data-enroll-program]');
      const title = button?.getAttribute('data-enroll-program');
      if (!title || !programs.includes(title)) return;
      e.preventDefault();
      setCourse(title);
    };
    document.addEventListener('click', open);
    return () => document.removeEventListener('click', open);
  }, [programs]);
  return (
    <EnrollDrawer
      course={course}
      onClose={() => setCourse(null)}
      home={{ enroll }}
      common={common}
      lang={lang}
    />
  );
}
