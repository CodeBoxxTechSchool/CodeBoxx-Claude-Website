// /crewkit-forge-20 landing page — the CodeBoxx Forge appliance.
// Narrative from the public Wix page (www.codeboxx.com/crewkit-forge-20) and the
// public order configurator (buildorder.codeboxx.com); facts and the brochure chapters
// (foreword, os, factory, human, quantum, spec, revision, ownership) from the "CodeBoxx Forge
// Technical Overview", December 2026, which wins wherever an older source disagrees.
// Claims discipline: say "10 to 20 governed workstreams", never "20 developers in a box";
// present hardware as the Rev K reference configuration, without component brands (any part may
// change under the Revision Policy); keep "(estimate)" and "target" where the brochure has them.
// Pricing: only "From US$89K", the US$2,950/month service plan and the $2,500 deposit. The
// configurator has every other price.
//
// *Asterisks* mark the words a chapter title shows in blue (src/components/forge/Accent.astro).
export default {
  seo: {
    title: 'CodeBoxx Forge — Your Software Factory, On-Premise',
    description:
      'A self-contained, fully owned AI software factory in one cubic meter. Local-first by default, cloud when it wins. Take back control of your enterprise software.',
  },
  buildOrderUrl: 'https://buildorder.codeboxx.com/',
  hero: {
    pill: 'CodeBoxx Forge',
    title: 'Take back *control* of your enterprise software.',
    lede: 'A software factory. One cubic meter. Yours. CodeBoxx Forge runs your code, your models and your repos in your own building, without asking anyone’s cloud for permission.',
    ctaPrimary: 'Book a conversation',
    ctaReserve: 'Reserve your Factory',
    ctaSecondary: 'See what’s inside',
    note: 'Fully refundable $2,500 deposit · Delivery in the United States, Canada and Europe',
    imageAlt:
      'The CodeBoxx Forge powered on in a dark studio, its light bars and touch screens lit in blue',
  },
  chaptersLabel: 'Chapters',
  foreword: {
    lines: ['Some things are bought.', 'CodeBoxx Forge is *commissioned.*'],
    body: 'We build each Forge for one owner and its building. The chapters below describe how it is made, what it holds and how we look after it for you.',
  },
  // The way into the movie theater (/crewkit-forge-20/theater).
  theater: {
    link: 'Watch the films',
    kicker: 'Movie Theater',
    title: 'See it on the *big screen.*',
    body: '{n} films, from fifteen seconds to six minutes: the hardware, the people and the day the Forge walks into the boardroom.',
    cta: 'Enter the theater',
  },
  manifesto: {
    eyebrow: 'Sovereignty, delivered',
    line: 'Stop aspiring to sovereignty and *mean it.*',
    pillars: [
      [
        'Self Contained',
        'Compute, local models, networking, power and the CrewKit control plane in one enclosure. Plug in the power, hand it your fiber, and get to work.',
      ],
      [
        'Fully Owned',
        'A fixed, owned asset instead of a per-token bill that keeps climbing. Your code, your execution, your inference and your audit trail stay on your premises.',
      ],
      [
        'Control and Ownership',
        'Every workstream is governed, every cloud escalation is a logged decision, and GitHub Enterprise stays your system of record.',
      ],
    ],
  },
  dataCenter: {
    eyebrow: 'Who needs a Data Center?',
    title: 'The whole factory fits in *one cubic meter.*',
    body: 'CodeBoxx Forge is an installed object, not a rack you rent. A one-meter chamfered cube of satin-black aluminum and smoked glass, it can stand on a walk-on pedestal, levelled on ten feet, that carries its UPS and batteries. Put it in the boardroom, the open space or the CEO’s office.',
    specsTitle: 'Forge 20 totals, up to',
    specs: [
      ['96', 'cores', 'CPU cores'],
      ['192', 'GB', 'AI accelerator memory'],
      ['1', 'TB RAM', 'DDR5 ECC system memory'],
      ['25', 'TB NVMe', 'Enterprise storage for the repo vault and model cache'],
      ['5', 'screens', 'Three 32" touch walls and two 23.8" console screens'],
      ['10–20', 'workstreams', 'Governed and parallel, under one control plane'],
    ],
    stage: {
      label: 'Interactive 3D model of the Forge',
      hint: 'Drag to turn it',
      day: 'Day',
      night: 'Night',
      light: 'Studio light',
      fallbackAlt: 'The CodeBoxx Forge seen from the front corner in a dark room',
    },
    // The 3D model's five views (src/lib/forgeStage.js), one per step.
    steps: [
      [
        'One cubic meter',
        'Satin-black aluminum and smoked glass on a bolted frame. The vertical corners are chamfered at ninety millimeters and traced by light bars.',
      ],
      [
        'Five touch surfaces',
        'Three 32-inch walls, front, left and right. On top, a console of two 23.8-inch screens with its camera and microphone.',
      ],
      [
        'Two minds, one beast machine',
        'Two hyper-specialized nodes share the work: one runs the factory, the other serves its models. Each has its own power supply, so if one rests, the other carries on. They slide in as self-contained cartridges, and people can swap one in about fifteen minutes, without tools.',
      ],
      [
        'A pedestal that keeps the power on',
        'Two UPS and six battery modules under a walk-on deck. With the extended battery option, up to 12 hours at light load (estimate).',
      ],
      [
        'Made to order, activated on site',
        'Every unit is tailored on our assembly line, then installed and activated in your building. On its pedestal, it stands 1.88 m tall.',
      ],
    ],
    footnote:
      'The figures describe the Rev K reference configuration, not a fixed bill of materials. The configuration of each delivered unit is confirmed at order, based on the options you select.',
  },
  os: {
    eyebrow: 'CrewKit Forge OS',
    title: 'You can buy parts. You can’t buy *this.*',
    body: 'Agents are not an add-on here. CrewKit Forge OS is our proprietary operating system, built around them and written for one job: turning what a leader asks for into software the company owns. Screens, modes, models, agents and approvals run as one system, from one version of the facts, with people signing the gates.',
    stagesTitle: 'From harness to operating system',
    stages: [
      [
        'Harness',
        'It began as the most sophisticated agentic harness of its generation: knowledge, wrapped in tools, guardrails and a record of every action.',
      ],
      [
        'Crew',
        'Then a crew: many specialized, purpose-driven agents in governed workstreams under one control plane, all following one method: Lead, Think, Write, Run.',
      ],
      [
        'Operating system',
        'Now a distributed operating system that governs agents, models, processing, inference, memory and storage across every node of the Forge.',
      ],
    ],
    proofLabel: 'Proven on current Forge hardware',
    proof:
      'On November 2nd, 2026, a software update failed. The Forge rolled itself back to the last good version, with no human intervention.',
    imageAlt: 'The Forge console in the dark, its two touch screens showing the factory at work',
  },
  rhythm: {
    eyebrow: 'Lead. Think. Write. Run.',
    title: 'Meet your very own *new Dev Team.*',
    steps: [
      [
        'Lead.',
        'You set the direction. Operators trained at CodeBoxx Academy keep people accountable for judgment, architecture and every release.',
      ],
      [
        'Think.',
        'CrewKit plans the work and splits it into governed workstreams across the 20 core disciplines of software.',
      ],
      [
        'Write.',
        'Local models write, review and test code on the box. Repo work, builds and first-pass review never leave the building.',
      ],
      [
        'Run.',
        'Monitoring and telemetry for every workstream, token, watt and data-egress decision, with a full audit trail.',
      ],
    ],
  },
  factory: {
    title: 'Define success, *Agents build,* People sign.',
    body: 'A governed crew of coding agents does the analysis, the design, the code and the tests, on the Forge’s own compute and models. People lead the crew: they set direction, answer its questions and approve the work.',
    quote: '“Build me a warranty-claims portal for our dealers.”',
    quoteNote: 'One sentence, said at the box. Here is what the OS does with it.',
    verbs: [
      [
        'Listens',
        'Say it or type it, at the box, on the web or from your phone. The Concierge asks for what is missing, then writes the brief.',
      ],
      [
        'Translates',
        'One event, told to each person in their own terms: a story for the CEO, a backlog for the product owner, a log for the engineer.',
      ],
      [
        'Obeys',
        'You set how far the agents may go, session by session. Policy rules on what they do, budgets hold, and people sign the gates.',
      ],
      [
        'Remembers',
        'Who asked, what was allowed, what the agents did and what it cost. The record shows any tampering, and you can export it.',
      ],
      [
        'Delivers',
        'Finished applications run on the Forge itself, at an address your team can open. Your code and your data stay with you.',
      ],
    ],
    phasesTitle: 'Five phases, each one *signed.*',
    phasesBody:
      'Build Mode takes a case, new or existing, from discovery to a live application. An accountable person signs off each phase before the next one begins.',
    signed: 'Signed',
    phases: [
      [
        'Discovery',
        'Agents study the business case with your team: goals, users, data and constraints, until everyone agrees on what success means.',
      ],
      [
        'Definition',
        'The case becomes a written specification: scope, requirements and acceptance criteria, signed before any design work begins.',
      ],
      [
        'Design',
        'Agents propose the architecture, the data model and the user experience. People review the options and choose the one to build.',
      ],
      [
        'Develop',
        'The crew writes the code and the tests, workstream by workstream, on the Forge’s own compute. People answer its questions until release is signed off.',
      ],
      [
        'Deploy',
        'The application is validated, released and handed over, running. A final sign-off puts it into service.',
      ],
    ],
  },
  local: {
    eyebrow: 'Local-first. Cloud when it wins.',
    title: 'Stop renting your intelligence *by the token.*',
    body: [
      'Routine work stays on the box: repo mirrors, builds, tests, code review, embeddings and monitoring, running on resident open-weight models.',
      'When a job genuinely needs frontier-scale reasoning or a very long context, CrewKit escalates it through a managed gateway and records the decision. Providers are pluggable, never hard-coded.',
      'You trade an unpredictable cloud and token bill for a fixed asset you own.',
    ],
    lanes: [
      ['On the box', 'Repo mirrors, builds, tests, code review, embeddings, monitoring'],
      ['Escalated and logged', 'Frontier reasoning, long-context synthesis, architecture'],
      ['Never', 'Your code, data or IP leaving without a recorded decision'],
    ],
    principle:
      '“Local first. Every escalation recorded. Nothing leaves the building without a decision.”',
    principleSource: 'The CrewKit routing principle',
    diagram: {
      title:
        'Diagram: work circulates between your team and the Forge inside your building. A few jobs pass a gate where the decision is recorded before they reach a frontier model. Anything without a recorded decision is stopped at the wall.',
      building: 'Your building',
      team: 'Your team',
      forge: 'Forge',
      gate: 'Decision recorded',
      frontier: 'Frontier models',
      stopped: 'No decision, no exit',
    },
  },
  visible: {
    eyebrow: 'Why it looks like that',
    quote: 'A software factory you can’t see is a software factory you can’t govern.',
    body: 'Five touch surfaces in the room where the decisions get made. Leaders see where the software work happens, who governs it and how it performs.',
    roomsLabel: 'See it in a room',
    rooms: [
      [
        'Executive office',
        'The Forge beside a desk in an executive office at night, its screens lit',
      ],
      ['Boardroom', 'The Forge at the end of a boardroom table, its light bars on'],
      ['Quiet room', 'The Forge alone in a quiet, dark room, lit by its own light bars'],
    ],
  },
  human: {
    eyebrow: 'Human in the loop',
    title: 'A person, *one press away.*',
    body: 'The crew works on its own, never alone. A member of the CodeBoxx team is in the loop on demand: one press on the console and a person takes your call in real time, at any time.',
    steps: [
      [
        'Press Call CodeBoxx',
        'One touch on the console’s Call CodeBoxx button opens a call to the CodeBoxx team, whatever stage the work has reached.',
      ],
      [
        'Work it through, face to face',
        'A coach joins on video. Share the left, front or right wall so they see exactly what the crew sees, then decide the next step together.',
      ],
    ],
    press: 'Press Call CodeBoxx',
    hangUp: 'End the call',
    callAlt: 'A finger about to press the glowing Call CodeBoxx button on the Forge console',
    coachAlt: 'A smiling coach with a headset on a video call on the Forge screen',
    cta: 'Book a conversation',
  },
  workload: {
    eyebrow: 'Choose your day-one workload',
    title: 'A few decisions. *One remarkable machine.*',
    plans: [
      {
        name: 'Forge 10',
        tier: 'Dev Team 10 workload',
        kicker: 'Digital Product Team',
        streams: 10,
        facts: ['64 CPU cores', '512 GB memory'],
        body: 'Ten governed workstreams running in parallel from day one: a complete digital product team inside the appliance.',
      },
      {
        name: 'Forge 20',
        tier: 'Dev Team 20 workload',
        kicker: 'Digital Product Department',
        streams: 20,
        facts: ['96 CPU cores', '1 TB memory'],
        body: 'Double the workload. Twenty concurrent workstreams cover all 20 core disciplines of software at once, shipping across more codebases without adding headcount.',
      },
    ],
    streamsLabel: 'governed workstreams',
    price: {
      from: 'From US$89K',
      service: 'White-Glove service plan: US$2,950 a month.',
      note: 'The configurator itemizes your exact build, options included, before you commit.',
      cta: 'Configure yours',
    },
    optionsTitle: 'Options',
    options: [
      [
        'Long-Life Autonomy Pedestal',
        'Recommended. Power conditioning and live health monitoring with ride-through UPS and extended batteries. Brownout or clean shutdown, your workstreams keep their state.',
      ],
      [
        'Advanced Inference Gateway',
        'Recommended. Best-of-breed frontier escalation for the work that demands it, with human-in-the-loop on demand.',
      ],
      [
        'Quantum Gateway',
        'Optional and fully decoupled. Rehearse your algorithms locally before running them on qubits.',
      ],
    ],
  },
  quantum: {
    eyebrow: 'The Quantum Gateway',
    title: 'Ready for *the quantum era.*',
    body: 'Quantum computing will change what AI and software can do, but the move will be gradual. The optional Quantum Gateway lets a team take its first steps now, from the building it already works in, and ease into the transition one governed step at a time.',
    sphereTitle: 'A Bloch sphere: the state of one qubit, drawn as an arrow inside a sphere',
    steps: [
      [
        'Explore',
        'Find the problems worth solving first: optimization, simulation and machine learning, where quantum methods are expected to help soonest.',
      ],
      [
        'Simulate',
        'Teams learn quantum programming on simulators running on the Forge’s own compute, before a single job touches real hardware.',
      ],
      [
        'Hybridize',
        'Classical and quantum work side by side. The Forge prepares and checks each job; a quantum processor takes only the part it does best.',
      ],
      [
        'Protect',
        'Move to post-quantum cryptography now. Data captured today could be read by tomorrow’s quantum computers.',
      ],
      [
        'Govern',
        'Every call to quantum hardware goes through the gateway. Each job is recorded, and nothing leaves the building without a decision.',
      ],
    ],
  },
  spec: {
    eyebrow: 'Specification',
    title: 'Made to be *measured.*',
    drawingTitle:
      'Front and side elevations of the Forge on its pedestal: cube 1,000 mm wide and 1,000 mm tall, console 600 mm, pedestal 2,000 by 1,500 by 250 mm, 1,880 mm overall.',
    drawingNote:
      'Front and side elevations, Rev K. Dimensions in millimeters. Design released for production engineering on December 5th, 2026.',
    front: 'Front',
    side: 'Side',
    groups: [
      [
        'Form',
        [
          [
            'Box',
            '1 × 1 × 1 m cube, 90 mm chamfers on the vertical corners. Satin-black aluminum and smoked glass on a bolted frame.',
          ],
          ['Pedestal', '2.0 × 1.5 × 0.25 m, walk-on, ten levelling feet'],
          ['Height', '1.88 m overall'],
          ['Mass', 'About 450 to 690 kg installed (estimate)'],
          [
            'Service zone',
            '3.2 × 2.05 m. Screens from the front, computers from the rear, batteries from the top.',
          ],
        ],
      ],
      [
        'Display',
        [
          ['Wall screens', 'Three 32-inch touch screens, front, left and right'],
          ['Console', 'Two 23.8-inch touch screens, camera and microphone'],
        ],
      ],
      [
        'Compute node, based on workload',
        [
          ['Processor', 'Forge 10: 64 cores · Forge 20: 96 cores'],
          ['Accelerator', 'Professional AI accelerator, 96 GB ECC GDDR7'],
          ['Memory', 'DDR5 ECC. Forge 10: 512 GB · Forge 20: 1 TB'],
          ['Storage', '4 × 4 TB enterprise NVMe (16 TB)'],
          ['Interconnect', 'Direct link at 10 Gb/s'],
          ['Power supply', '1350 W; about 910 W at the wall under heavy load (estimate)'],
        ],
      ],
      [
        'Rack',
        [
          ['Column', '19-inch: service shelf and up to three slide-in bays'],
          ['Bays', 'Compute · Inference and Quantum'],
        ],
      ],
      [
        'Power',
        [
          ['Load', 'About 2.3 kW at heavy load (estimate)'],
          [
            'Supply',
            'Two dedicated circuits, one per string. North America: 120 V, 30 A. UK and Europe: 230 V, 16 A',
          ],
          [
            'UPS',
            'Per string, one 3000 W UPS and three battery modules; two UPS and six battery modules in all',
          ],
          ['Headroom', 'Over 60% in reserve at heavy load (estimate)'],
          ['Outage', 'Up to 12 hours at light load with the extended battery option (estimate)'],
        ],
      ],
      [
        'Cooling and acoustics',
        [
          ['Air', 'Air-cooled, front to rear, 570 m³/h. No liquid loop.'],
          [
            'Targets',
            'Accelerator below 83 °C · CPU below 90 °C · Batteries below 30 °C · Deck below 35 °C',
          ],
          ['Sound at 1 m', 'Target 35 dBA idle · 42 dBA sustained'],
        ],
      ],
      [
        'Software',
        [
          ['Operating system', 'CrewKit Forge OS, installed on the assembly line'],
          ['Updates', 'A/B slots with health check and automatic rollback'],
          ['Ownership', 'Leaves the line unowned; bound to its owner by an onboarding ceremony'],
          ['Routing', 'Local-first. Private-second, with logged frontier fallback'],
          ['Workstreams', '10 to 20 governed workstreams under one control plane'],
          ['Methodology', 'Lead · Think · Write · Run'],
        ],
      ],
    ],
    estimates:
      'Thermal, acoustic and mass figures are calculated estimates and will be measured for your tailored unit after activation.',
  },
  revision: {
    eyebrow: 'The CodeBoxx Revision Policy',
    title: 'Built to *improve.*',
    body: 'Every component of the CodeBoxx Forge is subject to upgrade and change for economic, performance, supply-chain, technology or partnership opportunities. Throughout its hardware revisions program, CodeBoxx may replace any component with one of equivalent or better capability.',
  },
  included: {
    eyebrow: 'Sold as a program, not a box',
    title: 'Everything it takes to *run your factory.*',
    items: [
      [
        'White-Glove Service Plan',
        'Every appliance ships with, and runs on, a 3-year all-inclusive White-Glove service plan.',
      ],
      [
        'Delivered. Installed. Activated.',
        'A CodeBoxx deployment coordinator confirms every detail with you before anything ships. We deliver, install and activate it on site.',
      ],
      [
        'Forward-deployed engineers',
        'Trained CodeBoxx operators and forward-deployed engineers help your team get the most out of every workstream.',
      ],
      [
        'Academy onboarding',
        'CodeBoxx Academy onboards your people, so adoption becomes a transformation program instead of a tool drop.',
      ],
    ],
    ownership: {
      title: 'Ownership begins at first power-on.',
      body: 'A Forge leaves our line unowned, with no account and no test data. On site, an onboarding ceremony binds it to its owner. From then on, we look after it for you.',
      leadTime: ['2 to 3 months', 'from order to activation, all included'],
      line: [
        ['Order', 'Your configuration is confirmed'],
        ['Site survey', 'Every detail confirmed with you'],
        ['Assembly line', 'Your unit is built and configured'],
        ['Installation', 'Placed, powered and connected by our team'],
        ['First power-on', 'The onboarding ceremony makes it yours'],
      ],
    },
  },
  proof: {
    eyebrow: 'Proven in live delivery',
    title: 'Built by a software factory, *for yours.*',
    body: 'CodeBoxx built CrewKit inside its own delivery business, used it to navigate a 2024 demand shock and returned to profitability in 2025. CodeBoxx Forge puts that same factory in your building.',
    deepLink: 'Dive deeper: see the numbers →',
    imageAlt:
      'Nicolas Genest presenting the Forge live to an audience, the appliance lit beside him',
  },
  // The PDF: src/lib/forgeBrochure.js.
  brochure: {
    title: 'Take the *brochure* with you.',
    body: 'The craft, the machine, the full specification and the service, in one document to read later or pass around.',
    cta: 'Download the brochure',
    meta: 'PDF · {pages} pages · {size} MB',
    coverAlt: 'Cover of the CodeBoxx Forge brochure, “Meet CodeBoxx Forge”',
  },
  keepsake: {
    title: 'See *your name* on it.',
    body: 'Type your company’s name and keep the picture.',
    label: 'Company name',
    placeholder: 'Your company',
    commissioned: 'Commissioned for',
    download: 'Keep the picture',
    note: 'Illustration only. The name stays in your browser: nothing is sent to us.',
    canvasAlt: 'Illustration: a satin-black Forge panel engraved with your company’s name',
    file: 'codeboxx-forge',
  },
  cta: {
    eyebrow: 'It’s time to re-shore your enterprise software.',
    title: 'Reserve *your Factory.*',
    kicker: 'Let the savings buy the factory.',
    body: 'Own it outright on delivery, or roll it into one monthly payment and let your cloud and token savings cover it. Every price is itemized before you commit, including the full cost of financing. A fully refundable $2,500 deposit holds your configuration and your place in the deployment queue.',
    primary: 'Configure and reserve',
    secondary: 'Book a conversation',
    note: 'Made to order. Delivered, installed and activated in the United States, Canada and Europe.',
    europe:
      'In Europe? Book a conversation first: online reservations cover the United States and Canada for now.',
    // The quiet line under the last order button (RichParagraph segments).
    legal: [
      'Read the ',
      { label: 'CodeBoxx Forge Terms of Use', href: '/forge-terms-of-use' },
      ' and the ',
      { label: 'Privacy Policy', href: '/privacy-policy' },
      '.',
    ],
    imageAlt: 'The CodeBoxx hammer striking an anvil of light',
  },
};
