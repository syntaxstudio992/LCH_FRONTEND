export const STRATEGIC_OBJECTIVES = [
  'Build long-term relationships through clear commitments and reliable service delivery.',
  'Connect clients with suitable talent and specialist execution resources.',
  'Offer technology and digital solutions aligned with business goals and budgets.',
  'Develop repeatable processes for quality, communication and timely delivery.',
  'Grow responsibly, adding services and team capacity as client demand develops.',
];

export const SERVICE_CATALOG_META = {
  hr: {
    code: '01',
    subtitle: 'Helping organisations connect with suitable talent and manage recruitment activities in a structured way.',
    scopeNote: 'Recruitment support tailored to role, location, experience and hiring volume.',
    areas: [
      {
        title: 'Talent sourcing',
        detail: 'Search and identify relevant candidates through suitable job portals, professional networks and sourcing channels.',
      },
      {
        title: 'Resume screening',
        detail: 'Review profiles against agreed job requirements and prepare relevant candidate shortlists.',
      },
      {
        title: 'Interview coordination',
        detail: 'Coordinate interview schedules, candidate communication, reminders and feedback follow-ups.',
      },
      {
        title: 'Staffing support',
        detail: 'Support permanent, contract or volume hiring requirements subject to agreed scope and capability.',
      },
      {
        title: 'HR process assistance',
        detail: 'Documentation and basic HR process coordination as agreed with the client.',
      },
      {
        title: 'Recruitment reporting',
        detail: 'Share agreed progress updates, pipeline status and hiring activity summaries.',
      },
    ],
    workingPrinciple:
      'Every hiring assignment begins with a clear job description, selection criteria, location, compensation range and expected timeline. Payroll, statutory compliance or specialist HR advisory work is undertaken only with appropriately qualified resources and a clearly agreed scope.',
  },
  it: {
    code: '02',
    subtitle: 'Technology services designed to help businesses establish, improve and maintain their digital systems.',
    scopeNote: 'Projects are scoped with written requirements, milestones, acceptance criteria and support terms.',
    areas: [
      {
        title: 'Business websites',
        detail: 'Responsive company websites, landing pages, service pages and website redesign support.',
      },
      {
        title: 'E-commerce websites',
        detail: 'Online storefront development, product-page structure and essential customer journey setup.',
      },
      {
        title: 'Web applications',
        detail: 'Requirement-led web application development and workflow digitisation through technical specialists.',
      },
      {
        title: 'Software solutions',
        detail: 'Custom software development coordination based on documented business requirements.',
      },
      {
        title: 'Maintenance & support',
        detail: 'Website updates, issue coordination, backups and agreed technical support arrangements.',
      },
      {
        title: 'IT consultation',
        detail: 'Initial requirement discussions and solution planning before scope, cost and timelines are approved.',
      },
    ],
    workingPrinciple:
      'Projects are scoped with written requirements, milestones, acceptance criteria and support terms. Delivery is handled by qualified technical professionals or vetted specialist partners.',
  },
  digital_marketing: {
    code: '03',
    subtitle: 'Helping businesses communicate clearly, reach relevant audiences and build a consistent digital presence.',
    scopeNote: 'Strategy before activity: Campaigns begin with business goals, audience definition and agreed success measures.',
    areas: [
      {
        title: 'Social media management',
        detail: 'Social media page setup and management support aligned with your brand voice.',
      },
      {
        title: 'Content & creatives',
        detail: 'Content calendars, post creatives and campaign coordination with client sign-off.',
      },
      {
        title: 'SEO improvements',
        detail: 'Search Engine Optimisation (SEO) support and structured on-page improvements.',
      },
      {
        title: 'Paid advertising campaigns',
        detail: 'Paid advertising campaign setup and management through qualified specialists.',
      },
      {
        title: 'Brand & graphic design',
        detail: 'Brand identity and graphic design coordination for digital communications.',
      },
      {
        title: 'Landing pages & copy',
        detail: 'Website content updates and lead-generation landing pages.',
      },
    ],
    workingPrinciple:
      'LCH connects creative work with measurable business objectives. Advertising budgets, platform charges, creative production and reporting frequency are specified separately in each proposal. Results are not guaranteed; performance depends on the offer, market, budget, audience and execution.',
  },
  ecommerce: {
    code: '04',
    subtitle: 'Operational and digital support for businesses looking to sell products through online channels.',
    scopeNote: 'Structured storefront setup, catalogue maintenance and seller workflow coordination.',
    areas: [
      {
        title: 'Store setup support',
        detail: 'Planning and coordination for online store structure, pages, categories and basic configuration.',
      },
      {
        title: 'Catalogue management',
        detail: 'Product titles, descriptions, images, attributes and listing updates based on client-provided information.',
      },
      {
        title: 'Marketplace operations',
        detail: 'Seller account and marketplace workflow assistance, subject to platform rules and client authorisations.',
      },
      {
        title: 'Order coordination',
        detail: 'Support with order status tracking, dispatch coordination and customer communication workflows.',
      },
      {
        title: 'Growth support',
        detail: 'Coordination of promotions, merchandising and digital marketing activities for online stores.',
      },
      {
        title: 'Reporting',
        detail: 'Agreed summaries covering catalogue status, order workflow and campaign activity.',
      },
    ],
    workingPrinciple:
      'Platform fees, logistics, inventory, returns and payment-gateway arrangements remain the responsibility of the relevant platform, seller or contracted provider unless specifically included in a written agreement.',
  },
};

export function sortServicesList(list = []) {
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
}
