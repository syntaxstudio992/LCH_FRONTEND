export const ROLES = {
  ADMIN: 'admin',
  DELIVERY_LEAD: 'delivery_lead',
  RECRUITER: 'recruiter',
  SPECIALIST: 'specialist',
  CLIENT: 'client',
  USER: 'user',
};

export const INTERNAL_ROLES = [
  ROLES.ADMIN,
  ROLES.DELIVERY_LEAD,
  ROLES.RECRUITER,
];

export const STAFF_ROLES = [...INTERNAL_ROLES, ROLES.SPECIALIST];

export const VERTICALS = {
  hr: {
    key: 'hr',
    number: '01',
    label: 'HR & Recruitment',
    shortLabel: 'HR & Recruitment',
    tagline: 'Helping organisations connect with suitable talent and manage recruitment activities in a structured way.',
    accentClass: 'text-vertical-hr',
    bgSoftClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-vertical-hr',
    borderAccent: 'border-l-vertical-hr',
  },
  it: {
    key: 'it',
    number: '02',
    label: 'IT & Software',
    shortLabel: 'IT & Software',
    tagline: 'Technology services designed to help businesses establish, improve and maintain their digital systems.',
    accentClass: 'text-vertical-it',
    bgSoftClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    dotClass: 'bg-vertical-it',
    borderAccent: 'border-l-vertical-it',
  },
  digital_marketing: {
    key: 'digital_marketing',
    number: '03',
    label: 'Digital Marketing',
    shortLabel: 'Digital Marketing',
    tagline: 'Helping businesses communicate clearly, reach relevant audiences and build a consistent digital presence.',
    accentClass: 'text-vertical-marketing',
    bgSoftClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-vertical-marketing',
    borderAccent: 'border-l-vertical-marketing',
  },
  ecommerce: {
    key: 'ecommerce',
    number: '04',
    label: 'E-Commerce',
    shortLabel: 'E-Commerce',
    tagline: 'Operational and digital support for businesses looking to sell products through online channels.',
    accentClass: 'text-vertical-ecommerce',
    bgSoftClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-vertical-ecommerce',
    borderAccent: 'border-l-vertical-ecommerce',
  },
};

export const SEGMENTS = [
  { value: 'healthcare', label: 'Hospitals & Healthcare' },
  { value: 'education', label: 'Education' },
  { value: 'manufacturing', label: 'Manufacturing & Industrial' },
  { value: 'startup_sme', label: 'Startups & SMEs' },
  { value: 'local_business', label: 'Local Businesses' },
  { value: 'enterprise', label: 'Growing Enterprises' },
  { value: 'other', label: 'Other' },
];

export const BUDGET_RANGES = [
  { value: 'lt_50k', label: 'Under ₹50,000' },
  { value: '50k_2l', label: '₹50,000 – ₹2,00,000' },
  { value: '2l_10l', label: '₹2,00,000 – ₹10,00,000' },
  { value: 'gt_10l', label: 'Above ₹10,00,000' },
  { value: 'undecided', label: 'To be discussed' },
];

export const APPLICATION_STAGES = [
  'sourced',
  'screened',
  'shortlisted',
  'interview',
  'offered',
  'hired',
  'rejected',
  'withdrawn',
];

export const DELIVERY_STEPS = [
  {
    step: '01',
    title: 'Understand',
    description: 'Discuss business goals, needs, constraints and expected outcomes.',
  },
  {
    step: '02',
    title: 'Plan',
    description: 'Confirm scope, deliverables, timelines, resources and commercials.',
  },
  {
    step: '03',
    title: 'Execute',
    description: 'Assign the right people and work to the approved plan.',
  },
  {
    step: '04',
    title: 'Review',
    description: 'Share progress, collect feedback and complete agreed handover.',
  },
];

export const ENGAGEMENT_CHECKPOINTS = [
  'A written brief or requirement document.',
  'A proposal with scope, exclusions, commercials and payment milestones.',
  'A named point of contact and agreed communication channel.',
  'Progress updates and review/approval points.',
  'Final handover and closure against agreed deliverables.',
];
