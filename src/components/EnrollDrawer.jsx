import React from 'react';
import { Button, Offcanvas } from 'react-bootstrap';
import EnrollForm from './EnrollForm';

// The Academy application drawer, around EnrollForm.jsx (which posts to /api/enroll). Mounted
// on /academy (AcademyApply.jsx) and the homepage (HomeIsland.jsx, opened from TopBar's mobile
// enroll button). `home` only needs home.js's `enroll`; `common` is common.js (for the Close label).

export default function EnrollDrawer({ course, onClose, home, common, lang }) {
  const [renderCourse, setRenderCourse] = React.useState(course);
  React.useEffect(() => {
    if (course) setRenderCourse(course);
  }, [course]);
  // Matches both the legacy hyphenated "Full-Stack" and Sanity's real Program
  // title "Full Stack" (space-separated) — a real cohort's title now comes
  // straight from a live Program document, not just this file's own hardcoded
  // strings, so the space form has to match too.
  const program = renderCourse && /full[\s-]?stack|fsd/i.test(renderCourse) ? 'fsd' : 'ai';
  const title = home.enroll.titles[program];
  return (
    <Offcanvas show={!!course} onHide={onClose} placement="end" className="enroll-offcanvas">
      <Offcanvas.Header className="site-header">
        <div className="d-flex flex-column gap-3 align-items-start">
          <span className="kicker">{home.enroll.kicker}</span>
          <h3 className="ptitle">{title}</h3>
        </div>
        <Button size="sm" variant="ghost" onClick={onClose}>
          {common.actions.close}
        </Button>
      </Offcanvas.Header>
      <EnrollForm
        program={program}
        enroll={home.enroll}
        lang={lang}
        Body={Offcanvas.Body}
        openKey={course}
      />
    </Offcanvas>
  );
}
