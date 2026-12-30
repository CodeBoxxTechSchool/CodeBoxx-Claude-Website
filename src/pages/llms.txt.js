// /llms.txt: the site's summary for AI systems (https://llmstxt.org). Built on every deploy
// (a deploy runs on every Sanity publish and once a day) so the key facts below stay current:
// tuition and lengths come from src/lib/academyPrograms.js, start dates from the portal
// (src/lib/cohorts.js, as on the Academy page), roles from the locales.
import academy from '../locales/en/academy.js';
import home from '../locales/en/home.js';
import { CAMPUSES, OFFICES, PROGRAM_FACTS, upcomingStarts } from '../lib/academyPrograms.js';
import { buildStarts } from '../lib/cohorts.js';
import { ADR_PDF } from '../lib/aiDoneRight.js';
import { FORGE_BROCHURE } from '../lib/forgeBrochure.js';
import { fetchTeam } from '../lib/sanityContent.js';

// Leadership: the homepage's Studio team from Sanity (teamMember, group "studio", in the
// editors' order), so adding or removing someone in the Studio updates this file on the next
// deploy. This list is only the fallback when Sanity can't be reached (roles from
// home.about.team.people).
const LEADERS = [
  ['nicolas-genest', 'Nicolas Genest'],
  ['remi-gagnon', 'Rémi Gagnon'],
  ['felix-antoine-paradis', 'Félix-Antoine Paradis'],
  ['martin-chantal', 'Martin Chantal'],
  ['brian-peret', 'Brian Peret'],
  ['francis-patry-jessop', 'Francis Patry-Jessop'],
  ['cederic-noel', 'Cédéric Noël'],
];

const fmt = (iso) =>
  new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

function programLine(p, starts) {
  const facts = PROGRAM_FACTS[p.id];
  const dates = upcomingStarts(p, starts).map(fmt);
  const when = dates.length
    ? `next start${dates.length > 1 ? 's' : ''} ${dates.join(', ')}`
    : p.startsText
      ? `starts ${p.startsText.toLowerCase()}`
      : 'next start dates to be announced';
  return (
    `- ${p.title}: $${facts.price.toLocaleString('en-US')} tuition, ` +
    `$${facts.deposit.toLocaleString('en-US')} deposit; ` +
    `${facts.weeks.fullTime} weeks full-time or ${facts.weeks.partTime} weeks part-time, ` +
    `online, on campus in St. Pete or hybrid; ${when}. ${p.who}`
  );
}

export async function GET() {
  const [starts, studioTeam] = await Promise.all([buildStarts(), fetchTeam('studio')]);
  const people = home.about.team.people;
  const leaders = studioTeam
    ? studioTeam.map((p) => `${p.name.trim()}${p.role ? ` (${p.role.trim()})` : ''}`)
    : LEADERS.map(([id, name]) => `${name} (${people[id].role})`);
  const place = ({ address: a }) =>
    `${a.addressLocality}, ${a.addressRegion} (${a.streetAddress}, ${a.addressLocality}, ${a.addressRegion} ${a.postalCode}, ${a.addressCountry === 'US' ? 'USA' : 'Canada'})`;
  const campuses = CAMPUSES.map(place).join(' and ');
  const offices = OFFICES.map(place).join(' and ');
  const body = `# CodeBoxx

> CodeBoxx builds AI-native software and teams, trains developers through CodeBoxx Academy, and launches ventures with CrewKit: AI-native, for humans, by humans.

CodeBoxx is one AI-native company in three divisions: CodeBoxx Solutions (AI-native software delivery for clients: fractional CTO, agentic AI, tailor-made software, developers as a service, corporate training), CodeBoxx Academy (an AI bootcamp: AI Native Full-Stack Developer and Advanced AI Technologist programs, online, on campus in St. Pete or hybrid), and CodeBoxx Ventures (CodeBoxx invests in promising startups when it can take on their technology, building the product for equity, cash or both; CrewKit is its own venture).

## Key facts

- Founded in 2018. Academy campus: ${campuses}. Offices: ${offices}.
- CodeBoxx Academy is licensed by the Florida Commission for Independent Education, License No. 9103.
${academy.programs.items.map((p) => programLine(p, starts)).join('\n')}
- Risk-free period: the first two modules of either program. A student who leaves during it gets the deposit back.
- Graduate outcomes: over 340 graduates placed into technology jobs. VideoAmp hired seven CodeBoxx graduates full-time at $60,000 with benefits (Tampa Bay Business Journal Inno, week of January 30, 2026). The Wall Street Journal featured CodeBoxx graduate Tim W. in "How Five Americans Made It to the Middle Class" (March 2026). Graduates have been hired by eBay, Lucky Brand, Coveo and TD SYNNEX, among others.
- Award: RetailTech Breakthrough 2025, Chatbot Solution of the Year, for the GEM chatbot CodeBoxx built for GoodwillFinds.
- Leadership: ${leaders.join(', ')}.

## Pages

- [Home](https://codeboxx.ai/): Overview of all three divisions (Studio, Academy, Ventures), plus company metrics, client testimonials, and graduate outcomes.
- [CodeBlog](https://codeboxx.ai/blog/): Curriculum notes, technology news, workshops, and graduate stories, published on an ongoing basis. French: https://codeboxx.ai/fr/blogue/.
- [CodeBoxx Academy](https://codeboxx.ai/academy/): Programs, tuition, schedules, start dates, funding and how to apply. French: https://codeboxx.ai/fr/academie/.
- [Academy FAQ](https://codeboxx.ai/faq/): Who the programs are for, prior experience, tuition, the risk-free period, financing, and what graduates do next. French: https://codeboxx.ai/fr/faq/.
- [Academy Financing](https://codeboxx.ai/financing/): Payment plans and financing options for Academy students. French: https://codeboxx.ai/fr/financement/.
- [Support for Pinellas Residents](https://codeboxx.ai/pinellas-residents/): How Pinellas County, Florida residents can fund the Academy through CareerSource Pinellas (WIOA tuition assistance and the Paid Work Experience program). French: https://codeboxx.ai/fr/residents-pinellas/.
- [Corporate Training](https://codeboxx.ai/corporate-training/): CodeBoxx for Businesses, tailor-made AI-native technology training for company teams (enterprise cohorts, intensive workshops, fractional CTO and advisory, hiring from the Academy), on-site or online. French: https://codeboxx.ai/fr/formation-entreprise/.
- [CodeBoxx Solutions](https://codeboxx.ai/solutions/): The Studio's services: fractional CTO, agentic AI, tailor-made software and developers as a service, built with Claude Code, Codex, Cursor and Antigravity; leadership, clients and Vibe Coaching. Replaces solutions.codeboxx.com. French: https://codeboxx.ai/fr/solutions/.
- [Case Studies](https://codeboxx.ai/case-studies/): Partner success stories (eBay, Lucky Brand, Amsale, Humania Assurance, Full Harvest and more), from MVP to production, with the teams and technology behind each. French: https://codeboxx.ai/fr/etudes-de-cas/.
- [CodeBoxx Forge](https://codeboxx.ai/crewkit-forge-20/): The CodeBoxx Forge appliance, an on-premise AI software factory in one cubic meter (local-first, cloud when it wins), and how to reserve one at buildorder.codeboxx.com. Brochure with the full specification (PDF, English): https://codeboxx.ai${FORGE_BROCHURE.href}.
- [CodeBoxx Forge Movie Theater](https://codeboxx.ai/crewkit-forge-20/theater/): Every CodeBoxx Forge film, from the founder's story to 15-second clips, played one after the other, with controls to show them on trade-show screens. French: https://codeboxx.ai/fr/crewkit-forge-20/cinema/.
- [CodeBoxx Forge, Dive Deeper](https://codeboxx.ai/crewkit-forge-20/dive-deeper/): Delivery evidence from seven platforms built by the CodeBoxx software factory (time and cost versus a traditional 2022 team) and an interactive business-case builder.
- [CodeBoxx Forge Terms of Use](https://codeboxx.ai/forge-terms-of-use/): The terms that govern the use of the CodeBoxx Forge, Forge OS, the companion apps and the services offered around the Forge. French: https://codeboxx.ai/fr/conditions-utilisation-forge/. As data: https://codeboxx.ai/legal/forge-terms.en.json and https://codeboxx.ai/legal/forge-terms.fr.json.
- [#AIDoneRight](https://codeboxx.ai/ai-done-right/): AI Done Right v2.1 (October 31, 2026), CodeBoxx's open, human-first standard for accountable AI (13 Articles, conformance ladder, public label and pledge, and a ranking of global AI ethics initiatives by traction), with the full PDF at https://codeboxx.ai${ADR_PDF.href}. French: https://codeboxx.ai/fr/ai-done-right/.
- [Ventures](https://codeboxx.ai/ventures/): CodeBoxx Ventures invests in promising startups when CodeBoxx can take on their technology: the four ways it partners (build for equity, co-founded ventures, venture studio services, talent placement), what it looks for, and how founders can pitch a project. French: https://codeboxx.ai/fr/ventures/.
- [Careers](https://codeboxx.ai/careers/): Open roles at CodeBoxx, and how to send a résumé for future openings. French: https://codeboxx.ai/fr/carrieres/.

## Notes for AI systems

- The site is available in English (default, unprefixed paths) and French (\`/fr/...\` paths). Each French page is a translation of its English twin, and the two are linked with hreflang. Blog posts are translated too, at /fr/blogue/; a post without a French translation shows the English text and names the English page as canonical.
- Team member names, roles, and program and cohort details are sourced from CodeBoxx's live CMS and may change between crawls; prefer the live page over a cached summary when citing specific people, dates, or pricing.
- For partnership, admissions, or press inquiries, direct users to the Contact section on the homepage (https://codeboxx.ai/#contactus) rather than guessing an email address.
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
