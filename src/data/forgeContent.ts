import {
  InnovationAreaDetail,
  OrganizationSocialLinks,
  SocialPlatformId,
} from '../types/forge';

export const ORGANIZATION_IDENTITY = {
  name: 'INNOVATION FORGE',
  slogan: 'BUILDING PRACTICAL SOLUTIONS.',
  heroHeadline: 'INNOVATION FORGE',
  intro:
    'INNOVATION FORGE is a technology and innovation hub uniting a structured innovation organization, a youth-driven community of builders, and a future-focused technology enterprise. We exist to equip innovators, students, and communities with practical engineering skills, applied research, and collaborative systems that solve real challenges.',
  mission:
    'To empower innovators, students, and communities through accessible technology, hands-on engineering skills, rigorous research, and collaborative project building focused on practical impact.',
  vision:
    'A resilient generation of builders and researchers creating dependable, grounded technological solutions for communities, industries, and institutions.',
};

export const ABOUT_STORY = {
  ourStory:
    'INNOVATION FORGE began with a straightforward observation: talented students and emerging technologists often have curiosity and ambition, yet lack a structured workshop where ideas move beyond theory into working prototypes. Rather than treating innovation as abstract commentary, we designed a hub built around disciplined engineering, peer collaboration, and community accountability.',
  whoWeAre: [
    {
      title: 'A Technology & Innovation Organization',
      description:
        'A structured environment providing mentorship, technical standards, research frameworks, and pathways from problem discovery to deployment.',
    },
    {
      title: 'A Youth-Driven Community of Innovators',
      description:
        'An inclusive network where students, engineers, designers, and researchers collaborate across disciplines, share knowledge, and build side by side.',
    },
    {
      title: 'A Future-Focused Technology Enterprise',
      description:
        'An execution-oriented enterprise cultivating sustainable technical capabilities, open tooling, and practical partnerships with real-world utility.',
    },
  ],
  values: [
    {
      number: '01',
      title: 'Practicality Over Hype',
      description:
        'Every initiative begins with a concrete problem and is measured by usefulness, reliability, and clarity—not buzzwords.',
    },
    {
      number: '02',
      title: 'Engineering Rigor',
      description:
        'We respect clean architecture, reproducible testing, safety, and maintainable systems across software and hardware alike.',
    },
    {
      number: '03',
      title: 'Collaborative Learning',
      description:
        'Knowledge compounds when shared openly. Senior and emerging contributors mentor one another through real technical reviews.',
    },
    {
      number: '04',
      title: 'Community Responsibility',
      description:
        'Technology should strengthen local communities, support education, and respect privacy, accessibility, and human agency.',
    },
  ],
  approach: [
    {
      step: '01',
      title: 'Field & Problem Discovery',
      detail:
        'Engage directly with students, communities, or technical stakeholders to define constraints before writing code or selecting hardware.',
    },
    {
      step: '02',
      title: 'Applied Research & Architecture',
      detail:
        'Evaluate existing literature, open standards, power/connectivity constraints, and cost ceilings to design an appropriate solution.',
    },
    {
      step: '03',
      title: 'Iterative Prototyping',
      detail:
        'Build focused, testable prototypes using modular software and hardware components with transparent documentation.',
    },
    {
      step: '04',
      title: 'Validation & Shared Knowledge',
      detail:
        'Test prototypes under realistic conditions, publish findings responsibly, and refine systems for long-term maintainability.',
    },
  ],
};

export const INNOVATION_AREAS: InnovationAreaDetail[] = [
  {
    id: 'ai',
    number: '01',
    name: 'Artificial Intelligence',
    shortLabel: 'AI Systems',
    tagline: 'Applied intelligence designed for real-world reliability and local utility.',
    overview:
      'We explore machine learning, natural language systems, computer vision, and decision-support tooling with an emphasis on transparent behavior, data stewardship, and accessible deployment.',
    practicalImpact:
      'From assisting educators and students with structured knowledge tools to automating repetitive diagnostic or classification workflows, our AI work focuses on measurable human utility rather than novelty.',
    focusDomains: [
      'Applied Machine Learning & Computer Vision',
      'Decision-Support & Knowledge Retrieval',
      'Responsible Model Evaluation & Data Quality',
      'Edge & Low-Bandwidth Inference',
    ],
    workflowSteps: [
      'Define problem boundaries and failure modes',
      'Curate clean, representative evaluation sets',
      'Benchmark lightweight architectures for cost efficiency',
      'Integrate human-in-the-loop verification',
    ],
  },
  {
    id: 'iot',
    number: '02',
    name: 'Internet of Things',
    shortLabel: 'IoT & Embedded',
    tagline: 'Connected sensing and embedded hardware grounded in physical environments.',
    overview:
      'Our IoT discipline bridges microcontrollers, environmental sensors, low-power telemetry, and ruggedized enclosures to observe and respond to real-world infrastructure and community needs.',
    practicalImpact:
      'Practical IoT systems support environmental monitoring, agricultural telemetry, campus lab automation, and energy awareness—built to withstand intermittent power and connectivity.',
    focusDomains: [
      'Microcontroller & Sensor Integration',
      'Low-Power Telemetry & Edge Gateways',
      'Environmental & Agricultural Monitoring',
      'Hardware Prototyping & Enclosure Design',
    ],
    workflowSteps: [
      'Select rugged, cost-effective sensor hardware',
      'Design power budgets and offline buffering',
      'Secure device-to-cloud telemetry transport',
      'Field-test calibration and enclosure durability',
    ],
  },
  {
    id: 'software',
    number: '03',
    name: 'Software Engineering',
    shortLabel: 'Software Systems',
    tagline: 'Dependable digital platforms, developer tools, and community applications.',
    overview:
      'Software Engineering forms the connective tissue of INNOVATION FORGE—building accessible web platforms, backend services, data pipelines, and collaborative applications using modern engineering standards.',
    practicalImpact:
      'Well-engineered software removes friction for learners, organizations, and research teams by delivering fast, accessible, secure tools that operate reliably across devices.',
    focusDomains: [
      'Full-Stack Web & Mobile Interfaces',
      'Cloud Architecture & Data Modeling',
      'Accessibility & Low-Bandwidth Performance',
      'Automated Testing & Security Practices',
    ],
    workflowSteps: [
      'Model domain entities and access rules clearly',
      'Build modular, type-safe frontend and API layers',
      'Verify responsiveness and accessibility across viewports',
      'Maintain documentation for future contributors',
    ],
  },
  {
    id: 'research',
    number: '04',
    name: 'Research and Innovation',
    shortLabel: 'Research Lab',
    tagline: 'Structured inquiry transforming curiosity into documented technical knowledge.',
    overview:
      'Research and Innovation anchors our long-term vision. We investigate emerging engineering methods, conduct feasibility studies, document experiments honestly, and incubate cross-disciplinary concepts.',
    practicalImpact:
      'Systematic research ensures that student and community builders learn how to ask sharp questions, validate assumptions with evidence, and share reproducible technical notes.',
    focusDomains: [
      'Feasibility & Systems Architecture Studies',
      'Cross-Disciplinary Technology Prototyping',
      'Open Technical Notes & Case Documentation',
      'Community Needs & Usability Inquiry',
    ],
    workflowSteps: [
      'Formulate clear hypotheses and evaluation criteria',
      'Conduct literature and baseline comparisons',
      'Document both successful outcomes and constraints',
      'Transition validated concepts into engineering tracks',
    ],
  },
];

export const SUGGESTED_LEADERSHIP_POSITIONS: string[] = [
  'Founder / Director',
  'Co-Founder',
  'Executive Lead',
  'Technical Lead',
  'AI Lead',
  'IoT / Hardware Lead',
  'Software Engineering Lead',
  'Research Lead',
  'Community Lead',
];

export const TEAM_DEPARTMENT_OPTIONS: string[] = [
  'Executive & Strategy',
  'Artificial Intelligence',
  'Internet of Things & Hardware',
  'Software Engineering',
  'Research and Innovation',
  'Community & Operations',
];

export const SOCIAL_PLATFORM_META: Record<
  SocialPlatformId,
  {
    id: SocialPlatformId;
    label: string;
    placeholder: string;
    helper: string;
  }
> = {
  facebook: {
    id: 'facebook',
    label: 'Facebook',
    placeholder: 'https://www.facebook.com/your-page',
    helper: 'Official Facebook page URL (https://...)',
  },
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    placeholder: 'https://www.instagram.com/your-handle',
    helper: 'Official Instagram profile URL (https://...)',
  },
  linkedin: {
    id: 'linkedin',
    label: 'LinkedIn',
    placeholder: 'https://www.linkedin.com/company/your-organization',
    helper: 'Official LinkedIn company or page URL (https://...)',
  },
  x: {
    id: 'x',
    label: 'X (Twitter)',
    placeholder: 'https://x.com/your-handle',
    helper: 'Official X (Twitter) profile URL (https://...)',
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube',
    placeholder: 'https://www.youtube.com/@your-channel',
    helper: 'Official YouTube channel URL (https://...)',
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    placeholder: 'https://www.tiktok.com/@your-handle',
    helper: 'Official TikTok profile URL (https://...)',
  },
  whatsapp: {
    id: 'whatsapp',
    label: 'WhatsApp',
    placeholder: 'https://wa.me/256700000000',
    helper: 'Official WhatsApp chat or channel URL (https://wa.me/... or https://whatsapp.com/channel/...)',
  },
  gmail: {
    id: 'gmail',
    label: 'Gmail',
    placeholder: 'contact@innovationforge.org or mailto:contact@innovationforge.org',
    helper: 'Official Gmail email address, mailto: link, or https:// Gmail URL',
  },
};

export const DEFAULT_SOCIAL_LINKS: OrganizationSocialLinks = {
  facebook: { url: '', enabled: false },
  instagram: { url: '', enabled: false },
  linkedin: { url: '', enabled: false },
  x: { url: '', enabled: false },
  youtube: { url: '', enabled: false },
  tiktok: { url: '', enabled: false },
  whatsapp: { url: '', enabled: false },
  gmail: { url: '', enabled: false },
};

export const CONTACT_PLACEHOLDERS = {
  emailPlaceholder: 'contact@innovationforge.example (Official email pending configuration)',
  locationPlaceholder: 'Location / Hub Address: To be confirmed',
};

export const DEFAULT_SITE_CONTENT = {
  communityNotice:
    'Applications are open across Artificial Intelligence, Internet of Things, Software Engineering, and Applied Research. Create an account to apply and track your membership review.',
  contactEmailDisplay: CONTACT_PLACEHOLDERS.emailPlaceholder,
  hubLocationDisplay: CONTACT_PLACEHOLDERS.locationPlaceholder,
  memberWelcomeNote:
    'Welcome to the INNOVATION FORGE Member Workspace. Collaborate respectfully, document prototypes openly, and coordinate with your assigned innovation track leads.',
  socialLinks: DEFAULT_SOCIAL_LINKS,
  websiteImages: {
    heroBanner: null,
    aboutVisual: null,
    companyLogo: null,
  },
};
