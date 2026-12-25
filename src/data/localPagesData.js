import { OFFICIAL_CONTACT } from './companyInfo';

const SITE_URL = 'https://www.lakshyacorporatehub.in';

function buildLocalBusinessSchema({ url, description, areaServed }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${SITE_URL}/#localbusiness`,
    name: 'Lakshya Corporate Hub',
    alternateName: 'LCH – Lakshya Corporate Hub',
    url: url || SITE_URL,
    description,
    telephone: `+91-${OFFICIAL_CONTACT.phone}`,
    email: OFFICIAL_CONTACT.email,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Meerut',
      addressRegion: 'Uttar Pradesh',
      addressCountry: 'IN',
    },
    areaServed: areaServed || [
      { '@type': 'City', name: 'Meerut' },
      { '@type': 'State', name: 'Uttar Pradesh' },
      { '@type': 'Country', name: 'India' },
    ],
    sameAs: [
      OFFICIAL_CONTACT.linkedin,
      OFFICIAL_CONTACT.instagram,
      OFFICIAL_CONTACT.x,
      OFFICIAL_CONTACT.youtube,
    ],
  };
}

function buildServiceSchema({ name, description, serviceType, url, areaServed }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name,
    serviceType,
    description,
    url,
    provider: {
      '@type': 'Organization',
      name: 'Lakshya Corporate Hub',
      url: SITE_URL,
    },
    areaServed: areaServed || {
      '@type': 'City',
      name: 'Meerut',
    },
  };
}

function buildFaqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

function buildBreadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.label,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

export const LOCAL_SERVICE_PAGES = {
  'hr-consultancy-meerut': {
    slug: 'hr-consultancy-meerut',
    path: '/hr-consultancy-meerut',
    eyebrow: 'MEERUT HR & WORKFORCE ADVISORY',
    seo: {
      title: 'HR Consultancy in Meerut | Recruitment & HR Solutions – Lakshya Corporate Hub',
      description:
        'Trusted HR consultancy in Meerut for SMEs, schools, healthcare, and growing businesses. Structured hiring, HR policies, onboarding, and workforce coordination.',
      canonical: `${SITE_URL}/hr-consultancy-meerut`,
    },
    h1: 'HR Consultancy in Meerut for Growing Businesses & Institutions',
    intro:
      'Lakshya Corporate Hub (LCH) provides structured HR consultancy in Meerut for SMEs, educational institutions, clinics, and commercial teams seeking reliable hiring, clear HR policies, and accountable workforce coordination.',
    directAnswer: {
      heading: 'Direct Answer: How LCH Supports HR in Meerut',
      body: 'Lakshya Corporate Hub is an HR consultancy serving Meerut and Uttar Pradesh businesses with end-to-end talent acquisition, role-fit screening, HR policy documentation, and onboarding workflows. Every engagement starts with a scoped requirement brief, transparent timelines, and verified candidate shortlists tailored to local salary bands and operational needs.',
    },
    breadcrumbs: [
      { label: 'Home', path: '/' },
      { label: 'Services', path: '/services' },
      { label: 'HR Consultancy in Meerut', path: '/hr-consultancy-meerut' },
    ],
    sections: [
      {
        heading: 'Core HR Consultancy Capabilities in Meerut',
        intro:
          'We align people operations with your business stage—whether you are setting up your first formal HR framework or scaling departmental hiring across Meerut and NCR.',
        items: [
          {
            title: 'Role Definition & Job Architecture',
            detail:
              'Clear job descriptions, KRA/KPI mapping, and compensation benchmarking calibrated to Meerut and regional Uttar Pradesh hiring markets.',
          },
          {
            title: 'HR Policy & Handbook Documentation',
            detail:
              'Practical attendance, leave, probation, code-of-conduct, and exit checklists designed for Indian SMEs and multi-site teams.',
          },
          {
            title: 'Structured Screening & Interview Coordination',
            detail:
              'Multi-stage candidate evaluation covering communication, domain skills, and notice-period feasibility before interviews reach your desk.',
          },
          {
            title: 'Onboarding & Retention Checkpoints',
            detail:
              'Document verification checklists, 30-60-90 day joining follow-ups, and feedback loops that reduce early-stage attrition.',
          },
        ],
      },
      {
        heading: 'Industries We Serve Across Meerut & Western UP',
        intro:
          'From manufacturing units and retail chains to coaching institutes, clinics, and service startups, our HR workflows adapt to your operational pace.',
        items: [
          {
            title: 'Manufacturing, Logistics & Distribution',
            detail:
              'Supervisors, plant coordinators, accounts executives, dispatch leads, and back-office staff.',
          },
          {
            title: 'Education, Healthcare & Professional Services',
            detail:
              'Academic coordinators, counsellors, front-desk administrators, clinic managers, and operations leads.',
          },
          {
            title: 'IT, Digital & Commercial Sales Teams',
            detail:
              'Software developers, digital marketers, inside-sales executives, and client-servicing managers.',
          },
          {
            title: 'Single-Point Multi-Vertical Coordination',
            detail:
              'Pair HR consultancy with IT systems, business websites, or digital marketing under one accountable LCH team.',
          },
        ],
      },
    ],
    faqs: [
      {
        question: 'What does an HR consultancy in Meerut typically handle for small businesses?',
        answer:
          'An HR consultancy in Meerut helps businesses define job roles, source and screen candidates, draft practical HR and leave policies, structure offer letters, and set up smooth onboarding without needing a large full-time internal HR department.',
      },
      {
        question: 'How does Lakshya Corporate Hub scope and price HR engagements?',
        answer:
          'Scope, timelines, and commercials are defined transparently after reviewing your open roles, hiring volume, or policy requirements. We do not use one-size-fits-all retainers when a focused hiring or documentation sprint fits better.',
      },
      {
        question: 'Can LCH support both Meerut local hiring and remote/hybrid roles?',
        answer:
          'Yes. We source on-site talent across Meerut and neighbouring Western UP hubs as well as remote or hybrid specialists across India depending on the role requirements.',
      },
      {
        question: 'Do you also help with IT or digital setup alongside HR?',
        answer:
          'Yes. Because LCH operates across HR & Recruitment, IT & Software Development, Digital Marketing, and E-Commerce, you can coordinate hiring and digital infrastructure through one hub.',
      },
    ],
    relatedLinks: [
      { label: 'Recruitment Agency in Meerut', path: '/recruitment-agency-meerut' },
      { label: 'HR & Recruitment Solutions', path: '/services/hr-recruitment-solutions' },
      { label: 'Affordable HR & Recruitment Guide (India)', path: '/insights/affordable-hr-recruitment-services-india' },
      { label: 'Request HR Consultation', path: '/contact' },
    ],
    cta: {
      heading: 'Need Reliable HR Support in Meerut?',
      body: 'Share your hiring goals or HR documentation needs with Lakshya Corporate Hub. We will respond with a clear scope and timeline.',
      buttonLabel: 'Book an HR Consultation',
    },
  },

  'recruitment-agency-meerut': {
    slug: 'recruitment-agency-meerut',
    path: '/recruitment-agency-meerut',
    eyebrow: 'MEERUT TALENT ACQUISITION',
    seo: {
      title: 'Recruitment Agency in Meerut | Verified Hiring & Staffing – Lakshya Corporate Hub',
      description:
        'Looking for a recruitment agency in Meerut? Lakshya Corporate Hub delivers screened, role-ready candidates for sales, operations, admin, finance, and tech roles.',
      canonical: `${SITE_URL}/recruitment-agency-meerut`,
    },
    h1: 'Recruitment Agency in Meerut for Verified, Role-Ready Hiring',
    intro:
      'Stop sorting through hundreds of irrelevant resumes. Lakshya Corporate Hub acts as your dedicated recruitment agency in Meerut—screening candidates for skill fit, salary alignment, and joining readiness before you interview.',
    directAnswer: {
      heading: 'Direct Answer: Why Choose LCH as Your Recruitment Partner in Meerut',
      body: 'Lakshya Corporate Hub is a recruitment agency in Meerut that delivers pre-screened, role-aligned candidate shortlists for SMEs and growing enterprises. We handle requirement intake, targeted sourcing, structured skill and salary verification, interview scheduling, and offer-to-joining follow-up so hiring managers spend time only with qualified applicants.',
    },
    breadcrumbs: [
      { label: 'Home', path: '/' },
      { label: 'Services', path: '/services' },
      { label: 'Recruitment Agency in Meerut', path: '/recruitment-agency-meerut' },
    ],
    sections: [
      {
        heading: 'Our 4-Step Recruitment Process in Meerut',
        intro:
          'Every hiring mandate follows a disciplined, transparent workflow designed to cut time-to-hire and reduce offer dropouts.',
        items: [
          {
            title: '01. Role & Culture Calibration',
            detail:
              'We document must-have skills, shift/location expectations, reporting structure, and realistic compensation brackets before sourcing begins.',
          },
          {
            title: '02. Targeted Sourcing & Screening',
            detail:
              'Active outreach and database screening focused on candidates who match your domain, commute radius in Meerut, and experience level.',
          },
          {
            title: '03. Curated Shortlist Delivery',
            detail:
              'You receive vetted profiles with screening notes on current CTC, notice period, and role suitability—not raw unverified CV dumps.',
          },
          {
            title: '04. Interview & Joining Follow-Through',
            detail:
              'Structured interview coordination, feedback collection, and pre-joining check-ins until the candidate reports on day one.',
          },
        ],
      },
      {
        heading: 'Roles We Commonly Hire in Meerut',
        intro:
          'We support single-role specialist hires as well as multi-seat departmental expansion across commercial and technical functions.',
        items: [
          {
            title: 'Sales, BD & Client Servicing',
            detail:
              'Field sales executives, B2B business development managers, tele-calling leads, and key account coordinators.',
          },
          {
            title: 'Accounts, Admin & Operations',
            detail:
              'Tally/GST accountants, office administrators, HR coordinators, procurement assistants, and operations managers.',
          },
          {
            title: 'IT, Web & Digital Specialists',
            detail:
              'Full-stack developers, WordPress/React engineers, SEO/performance marketers, and graphic designers.',
          },
          {
            title: 'Supervisory & Institutional Staff',
            detail:
              'Branch managers, academic counsellors, clinic coordinators, and warehouse/dispatch supervisors.',
          },
        ],
      },
    ],
    faqs: [
      {
        question: 'How fast can a recruitment agency in Meerut share candidate profiles?',
        answer:
          'Initial screened shortlists for standard commercial, admin, and sales roles are typically shared within a few business days after role calibration, while niche technical or senior roles follow an agreed milestone schedule.',
      },
      {
        question: 'Do you verify candidate salary expectations and notice periods?',
        answer:
          'Yes. Every candidate in our shortlist is pre-screened for location feasibility in Meerut, current and expected compensation, notice period, and core role readiness.',
      },
      {
        question: 'Can startups and small businesses with 1–2 urgent openings work with LCH?',
        answer:
          'Yes. We work with both single-role SME mandates and multi-position hiring plans, scoping each engagement around your actual hiring priorities.',
      },
      {
        question: 'What is the difference between your HR consultancy and recruitment services?',
        answer:
          'Recruitment focuses on filling specific open positions quickly with vetted talent, while HR consultancy covers broader workforce structure, policies, onboarding systems, and retention frameworks.',
      },
    ],
    relatedLinks: [
      { label: 'HR Consultancy in Meerut', path: '/hr-consultancy-meerut' },
      { label: 'HR & Recruitment Solutions', path: '/services/hr-recruitment-solutions' },
      { label: 'Affordable HR & Recruitment Guide (India)', path: '/insights/affordable-hr-recruitment-services-india' },
      { label: 'Submit a Hiring Requirement', path: '/contact' },
    ],
    cta: {
      heading: 'Ready to Close Your Open Roles in Meerut?',
      body: 'Tell us the roles you are hiring for, target experience, and timeline. Our recruitment team will get back with a focused hiring plan.',
      buttonLabel: 'Share Your Hiring Requirement',
    },
  },

  'website-development-meerut': {
    slug: 'website-development-meerut',
    path: '/website-development-meerut',
    eyebrow: 'MEERUT WEB ENGINEERING',
    seo: {
      title: 'Website Development Company in Meerut | Fast, SEO-Ready Sites – Lakshya Corporate Hub',
      description:
        'Partner with a reliable website development company in Meerut. Lakshya Corporate Hub builds responsive business websites, e-commerce stores, and custom web apps.',
      canonical: `${SITE_URL}/website-development-meerut`,
    },
    h1: 'Website Development Company in Meerut for High-Converting Business Sites',
    intro:
      'Your website is often the first proof of credibility for local and national buyers. Lakshya Corporate Hub builds fast, mobile-first, SEO-structured websites in Meerut engineered to turn visitors into enquiries.',
    directAnswer: {
      heading: 'Direct Answer: Website Development in Meerut by LCH',
      body: 'Lakshya Corporate Hub is a website development company in Meerut building custom business websites, service portals, and e-commerce platforms. Every site is engineered with clean responsive UI, technical SEO foundations, fast page loads, and lead-capture workflows so Meerut businesses generate measurable enquiries from search and social channels.',
    },
    breadcrumbs: [
      { label: 'Home', path: '/' },
      { label: 'Services', path: '/services' },
      { label: 'Website Development in Meerut', path: '/website-development-meerut' },
    ],
    sections: [
      {
        heading: 'Website Solutions Built for Meerut Businesses',
        intro:
          'We design and develop websites that match your brand authority and business model—without bloated templates or hidden lock-ins.',
        items: [
          {
            title: 'Corporate & Service Business Websites',
            detail:
              'Clean multi-page websites for clinics, schools, manufacturers, consultants, and B2B firms with WhatsApp/enquiry integration.',
          },
          {
            title: 'E-Commerce & Online Storefronts',
            detail:
              'Product catalogues, cart and checkout flows, payment gateway readiness, and order-tracking workflows.',
          },
          {
            title: 'Custom Web Portals & Dashboards',
            detail:
              'React, Node.js, and modern full-stack web applications tailored for client portals, bookings, and internal operations.',
          },
          {
            title: 'Technical SEO & Speed Optimization',
            detail:
              'Semantic headings, clean URLs, schema markup, mobile responsiveness, and Core Web Vitals-friendly architecture.',
          },
        ],
      },
      {
        heading: 'Why Local Businesses Choose LCH Over Freelancers',
        intro:
          'A website only performs when design, engineering, content structure, and post-launch support work together.',
        items: [
          {
            title: 'Documented Scope & Milestones',
            detail:
              'Clear sitemap, wireframe approval, staging review, and launch checklist before you go live.',
          },
          {
            title: 'Conversion-Focused Copy & Structure',
            detail:
              'Pages structured around real customer questions, trust signals, and clear calls to action.',
          },
          {
            title: 'Full Ownership & Clean Handover',
            detail:
              'Transparent domain, hosting, and source-code access with post-launch maintenance options.',
          },
          {
            title: 'Integrated Digital & E-Commerce Growth',
            detail:
              'Seamlessly extend your site with SEO, performance marketing, or marketplace onboarding from the same hub.',
          },
        ],
      },
    ],
    faqs: [
      {
        question: 'How long does it take to build a business website in Meerut?',
        answer:
          'A standard 5–8 page corporate or service website typically takes 2 to 4 weeks depending on content readiness and review cycles, while custom web applications or e-commerce builds are scoped by milestone.',
      },
      {
        question: 'Will my website be mobile-friendly and SEO-ready?',
        answer:
          'Yes. Every website we build is responsive across mobile, tablet, and desktop screens and ships with clean heading hierarchy, meta tags, fast-loading assets, and search-friendly URLs.',
      },
      {
        question: 'Can you redesign an outdated existing website without losing traffic?',
        answer:
          'Yes. We audit your existing pages, preserve or redirect key URLs, upgrade the UI and mobile speed, and improve lead-capture flows.',
      },
      {
        question: 'Do you provide ongoing website maintenance and updates?',
        answer:
          'Yes. After launch, we offer structured support for content updates, security patches, performance checks, and feature additions.',
      },
    ],
    relatedLinks: [
      { label: 'Website Development Services (India)', path: '/services/website-development' },
      { label: 'IT Company in Meerut', path: '/it-company-meerut' },
      { label: 'IT & Software Development', path: '/services/it-software-development' },
      { label: 'Request a Website Quote', path: '/contact' },
    ],
    cta: {
      heading: 'Planning a New Website or Redesign in Meerut?',
      body: 'Share your business goals and reference sites. We will propose a practical architecture, timeline, and transparent quote.',
      buttonLabel: 'Get a Website Proposal',
    },
  },

  'it-company-meerut': {
    slug: 'it-company-meerut',
    path: '/it-company-meerut',
    eyebrow: 'MEERUT IT & SOFTWARE PARTNER',
    seo: {
      title: 'IT Company in Meerut | Software, Web & Digital Systems – Lakshya Corporate Hub',
      description:
        'Lakshya Corporate Hub is an IT company in Meerut delivering custom software, business websites, CRM/workflow automation, and ongoing technical support for SMEs.',
      canonical: `${SITE_URL}/it-company-meerut`,
    },
    h1: 'IT Company in Meerut for Custom Software, Web & Business Systems',
    intro:
      'Growing organizations in Meerut need dependable technology—not over-engineered buzzwords. Lakshya Corporate Hub delivers practical IT solutions, custom web applications, and workflow automation built around real operational bottlenecks.',
    directAnswer: {
      heading: 'Direct Answer: IT & Software Services in Meerut by LCH',
      body: 'Lakshya Corporate Hub is an IT company in Meerut offering custom software development, responsive business websites, internal workflow dashboards, and e-commerce technology for SMEs and institutions. Every project is scoped with clear requirements, milestone-based delivery, quality testing, and dependable post-launch support.',
    },
    breadcrumbs: [
      { label: 'Home', path: '/' },
      { label: 'Services', path: '/services' },
      { label: 'IT Company in Meerut', path: '/it-company-meerut' },
    ],
    sections: [
      {
        heading: 'IT & Software Capabilities for Growing Teams',
        intro:
          'We help Meerut enterprises replace manual spreadsheets and disconnected tools with reliable, easy-to-use digital systems.',
        items: [
          {
            title: 'Custom Web Applications & Portals',
            detail:
              'Client portals, inquiry management systems, booking workflows, and role-based admin dashboards built with modern web stacks.',
          },
          {
            title: 'Business Website & E-Commerce Engineering',
            detail:
              'High-speed corporate websites and online storefronts engineered for search visibility and conversion.',
          },
          {
            title: 'Process Automation & API Integrations',
            detail:
              'Connecting lead forms, CRM pipelines, notifications, and reporting workflows to eliminate repetitive manual entry.',
          },
          {
            title: 'Technical Audits & Ongoing Maintenance',
            detail:
              'Performance tuning, security hardening, bug resolution, and structured feature iterations.',
          },
        ],
      },
      {
        heading: 'How LCH Delivers Predictable IT Projects',
        intro:
          'We apply disciplined engineering checkpoints so you always know what is being built, when it ships, and how it is tested.',
        items: [
          {
            title: 'Requirement Discovery First',
            detail:
              'We map user roles, data flows, and edge cases in plain language before writing production code.',
          },
          {
            title: 'Milestone Staging Reviews',
            detail:
              'Test real working builds at each milestone instead of waiting until the end of the project.',
          },
          {
            title: 'Quality Assurance Before Handover',
            detail:
              'Cross-device responsiveness, form validation, access control checks, and clean deployment.',
          },
          {
            title: 'Unified Business Support',
            detail:
              'Need to hire tech staff or market the product you built? Tap into LCH HR and Digital Marketing without switching vendors.',
          },
        ],
      },
    ],
    faqs: [
      {
        question: 'What services does an IT company in Meerut like LCH provide?',
        answer:
          'LCH provides business website development, custom web applications, client/admin portals, e-commerce platforms, workflow automation, and ongoing technical maintenance for SMEs and institutions.',
      },
      {
        question: 'Can small businesses in Meerut afford custom software or portals?',
        answer:
          'Yes. We scope solutions in modular phases—starting with the highest-impact workflows first—so small businesses get measurable ROI without unnecessary upfront complexity.',
      },
      {
        question: 'Do you work only with Meerut clients or across India?',
        answer:
          'While we actively serve businesses in Meerut and Uttar Pradesh, our IT and software engineering team delivers projects for clients across India.',
      },
      {
        question: 'What happens after my software or website is launched?',
        answer:
          'We provide documentation, team walkthroughs, and optional ongoing support plans covering updates, monitoring, and incremental enhancements.',
      },
    ],
    relatedLinks: [
      { label: 'Website Development Company in Meerut', path: '/website-development-meerut' },
      { label: 'IT & Software Development Vertical', path: '/services/it-software-development' },
      { label: 'Business IT Solutions for Small Businesses', path: '/insights/business-it-solutions-small-businesses-india' },
      { label: 'Discuss Your IT Project', path: '/contact' },
    ],
    cta: {
      heading: 'Looking for a Dependable IT Partner in Meerut?',
      body: 'Tell us about the manual process you want to automate or the platform you want to launch. We will outline a clear technical roadmap.',
      buttonLabel: 'Schedule a Technical Call',
    },
  },

  'website-development': {
    slug: 'website-development',
    path: '/services/website-development',
    eyebrow: 'CUSTOM WEB ENGINEERING • INDIA',
    seo: {
      title: 'Website Development Company in India | Custom Web Development Services – LCH',
      description:
        'Custom website development services in India by Lakshya Corporate Hub. Fast, responsive, SEO-engineered corporate websites, e-commerce stores, and web portals.',
      canonical: `${SITE_URL}/services/website-development`,
    },
    h1: 'Website Development Company in India & Custom Website Development Services',
    intro:
      'Lakshya Corporate Hub delivers custom website development services for Indian SMEs, B2B brands, and growing enterprises—combining clean UI engineering, technical SEO, and measurable lead-generation architecture.',
    directAnswer: {
      heading: 'Direct Answer: Custom Website Development Services at LCH',
      body: 'Lakshya Corporate Hub is a website development company in India providing custom corporate websites, React/Node web applications, e-commerce storefronts, and technical SEO foundations. Every build is scoped around business goals, mobile-first performance, clean semantic HTML, and conversion-ready lead flows—delivered with transparent milestones and full client ownership.',
    },
    breadcrumbs: [
      { label: 'Home', path: '/' },
      { label: 'Services', path: '/services' },
      { label: 'Website Development', path: '/services/website-development' },
    ],
    areaServed: [
      { '@type': 'Country', name: 'India' },
      { '@type': 'City', name: 'Meerut' },
    ],
    sections: [
      {
        heading: 'Custom Website Development Services We Deliver',
        intro:
          'Whether you are launching a high-trust B2B presence or scaling an online storefront across India, we engineer websites built for speed, clarity, and search visibility.',
        items: [
          {
            title: 'B2B & Corporate Brand Websites',
            detail:
              'Authority-building service sites with clear value propositions, structured case/service pages, and frictionless enquiry forms.',
          },
          {
            title: 'Custom Web Applications & Portals',
            detail:
              'Interactive React SPAs, customer dashboards, booking engines, and API-driven business tools.',
          },
          {
            title: 'E-Commerce Website Development',
            detail:
              'Conversion-focused product discovery, cart/checkout UX, payment integration, and inventory/order workflows.',
          },
          {
            title: 'SEO Architecture & Core Web Vitals',
            detail:
              'Clean heading hierarchy, JSON-LD structured data, image optimization, and fast-loading bundles built in from day one.',
          },
        ],
      },
      {
        heading: 'Our Website Engineering Workflow',
        intro:
          'Every project follows a structured 5-stage delivery pipeline so scope, design, and launch stay predictable.',
        items: [
          {
            title: '01. Discovery & Sitemap Architecture',
            detail:
              'Aligning target audience, search intent, page hierarchy, and conversion goals before design begins.',
          },
          {
            title: '02. UI/UX & Content Structuring',
            detail:
              'Clean, accessible layouts tailored to your brand identity with clear H1–H3 readability and mobile ergonomics.',
          },
          {
            title: '03. Full-Stack Development & Integration',
            detail:
              'Responsive frontend engineering, form/CRM integrations, analytics tracking, and security best practices.',
          },
          {
            title: '04. QA, SEO Check & Launch Handover',
            detail:
              'Cross-browser testing, meta/schema verification, sitemap submission, and team walkthrough.',
          },
        ],
      },
    ],
    faqs: [
      {
        question: 'What makes custom website development better than a generic template?',
        answer:
          'Custom website development structures your pages around your exact buyers, loads faster without bloated plugins, supports clean technical SEO, and scales cleanly as you add new services or portal features.',
      },
      {
        question: 'What technologies does Lakshya Corporate Hub use for website development?',
        answer:
          'We select the stack based on your project needs—including modern React/Vite frontends, Node.js/REST backends, Tailwind CSS design systems, and CMS or e-commerce platforms where appropriate.',
      },
      {
        question: 'Is technical SEO included in your website development service?',
        answer:
          'Yes. Every website ships with semantic HTML, clean URLs, mobile responsiveness, title/meta structure, Open Graph tags, XML sitemap readiness, and structured JSON-LD foundations.',
      },
      {
        question: 'Can you integrate CRM forms, WhatsApp, or payment gateways?',
        answer:
          'Yes. We regularly integrate enquiry forms with CRM dashboards, email notifications, WhatsApp click-to-chat, analytics, and Indian payment gateways.',
      },
    ],
    relatedLinks: [
      { label: 'IT & Software Development Vertical', path: '/services/it-software-development' },
      { label: 'E-Commerce Solutions', path: '/services/ecommerce-solutions' },
      { label: 'Website Development Company in Meerut', path: '/website-development-meerut' },
      { label: 'Business IT Solutions for Small Businesses', path: '/insights/business-it-solutions-small-businesses-india' },
      { label: 'Request a Custom Website Quote', path: '/contact' },
    ],
    cta: {
      heading: 'Build a Website That Works as Hard as Your Team',
      body: 'Tell us what your business needs—corporate site, custom portal, or e-commerce store—and get a clear scope and timeline.',
      buttonLabel: 'Start Your Website Project',
    },
  },
};

export function getLocalPageJsonLd(page) {
  return [
    buildServiceSchema({
      name: page.h1,
      serviceType: page.eyebrow,
      description: page.seo.description,
      url: page.seo.canonical,
      areaServed: page.areaServed,
    }),
    buildLocalBusinessSchema({
      url: page.seo.canonical,
      description: page.seo.description,
      areaServed: page.areaServed,
    }),
    buildFaqSchema(page.faqs),
    buildBreadcrumbSchema(page.breadcrumbs),
  ];
}

export const INSIGHT_GUIDE_PAGES = {
  'affordable-hr-recruitment-services-india': {
    slug: 'affordable-hr-recruitment-services-india',
    path: '/insights/affordable-hr-recruitment-services-india',
    eyebrow: 'SME HIRING GUIDE • INDIA',
    publishedLabel: 'Updated December 2026 • 6 min read',
    seo: {
      title: 'Affordable HR & Recruitment Services in India for SMEs | Practical Guide – LCH',
      description:
        'A practical guide for Indian SMEs on choosing affordable HR and recruitment services—comparing in-house hiring, job portals, and structured recruitment partners.',
      canonical: `${SITE_URL}/insights/affordable-hr-recruitment-services-india`,
    },
    h1: 'Affordable HR & Recruitment Services in India: A Practical Guide for SMEs',
    intro:
      'Small and mid-sized businesses in India often face a tough hiring trade-off: spend weeks filtering unverified resumes yourself, or pay steep agency fees built for large enterprises. Here is how to structure cost-effective HR and recruitment.',
    directAnswer: {
      heading: 'Direct Answer: How Indian SMEs Keep HR & Recruitment Affordable',
      body: 'Indian SMEs keep HR and recruitment affordable by matching the hiring model to role volume: using scoped per-role recruitment for specialized openings, standardized job-description and screening scorecards to cut interview waste, and modular HR policy packages instead of oversized retainers. Partnering with a multi-function hub like Lakshya Corporate Hub keeps coordination lean and predictable.',
    },
    breadcrumbs: [
      { label: 'Home', path: '/' },
      { label: 'Services', path: '/services' },
      { label: 'Affordable HR & Recruitment Services in India', path: '/insights/affordable-hr-recruitment-services-india' },
    ],
    comparisonTable: {
      heading: 'Comparing Hiring Models for Indian SMEs',
      caption: 'Evaluate cost structure, time investment, and screening quality across common hiring approaches.',
      columns: ['Hiring Approach', 'Best Used For', 'Upfront Cost', 'Manager Time Required', 'Screening Quality'],
      rows: [
        [
          'DIY Job Portals',
          '1–2 entry-level local hires with flexible timelines',
          'Low (portal subscription)',
          'High (resume sorting & cold calls)',
          'Varies; high unverified volume',
        ],
        [
          'In-House HR Generalist',
          'Steady 15+ hires/year plus daily payroll & compliance',
          'Fixed monthly salary + tools',
          'Medium (needs training & oversight)',
          'Good once processes mature',
        ],
        [
          'Scoped Recruitment Partner (LCH)',
          'Urgent, specialized, or multi-role SME hiring without full-time overhead',
          'Transparent per-mandate / milestone scope',
          'Low (interview shortlisted candidates only)',
          'High (pre-screened for skill & CTC fit)',
        ],
      ],
    },
    sections: [
      {
        heading: '4 Ways SMEs Waste Budget During Hiring (and How to Fix Them)',
        blocks: [
          {
            title: '1. Vague Job Descriptions',
            body: 'Posting generic titles attracts hundreds of mismatched applicants. Define the top 4 daily responsibilities, realistic salary band, and work location upfront before sourcing starts.',
          },
          {
            title: '2. Skipping Pre-Interview Screening',
            body: 'When founders or department heads interview unscreened candidates, 60–70% of interview hours are wasted on notice-period or salary mismatches. A 10-minute structured phone screen eliminates this.',
          },
          {
            title: '3. Ignoring Onboarding & First-90-Day Check-Ins',
            body: 'Replacing an employee who leaves within 60 days doubles your hiring cost. Simple document checklists, clear first-month expectations, and a 30-day check-in dramatically improve retention.',
          },
          {
            title: '4. Paying for Bundled Retainers You Do Not Use',
            body: 'If you hire in bursts rather than every week, choose scoped hiring support or modular HR policy documentation instead of locking into year-round overhead.',
          },
        ],
      },
      {
        heading: 'What to Look for in an Affordable HR Partner',
        blocks: [
          {
            title: 'Clear Role Calibration',
            body: 'Your partner should ask about team culture, reporting lines, and realistic local compensation—not just ask for a job title.',
          },
          {
            title: 'Curated Shortlists Over CV Dumps',
            body: 'Ask for 3–6 vetted profiles with screening notes rather than 40 unverified attachments.',
          },
          {
            title: 'Transparent Commercials',
            body: 'Ensure scope, replacement/follow-up terms, and timelines are documented before work begins.',
          },
        ],
      },
    ],
    faqs: [
      {
        question: 'How can a small business in India reduce recruitment costs without sacrificing quality?',
        answer:
          'Standardize your job briefs, screen candidates for salary and location alignment before scheduling manager interviews, and use a scoped recruitment partner for specialized or urgent roles instead of carrying unused fixed overhead.',
      },
      {
        question: 'When should an SME hire an HR consultancy instead of relying only on job portals?',
        answer:
          'When leadership is losing productive hours to resume screening, facing repeated no-shows, or needing structured HR policies and onboarding workflows as the team grows past 10–15 people.',
      },
      {
        question: 'Does Lakshya Corporate Hub offer modular HR support for small teams?',
        answer:
          'Yes. LCH scopes each HR and recruitment engagement around your exact hiring volume and operational stage—whether in Meerut, Uttar Pradesh, or across India.',
      },
    ],
    relatedLinks: [
      { label: 'HR & Recruitment Solutions', path: '/services/hr-recruitment-solutions' },
      { label: 'HR Consultancy in Meerut', path: '/hr-consultancy-meerut' },
      { label: 'Recruitment Agency in Meerut', path: '/recruitment-agency-meerut' },
      { label: 'Talk to Our HR Team', path: '/contact' },
    ],
    cta: {
      heading: 'Want Lean, Predictable Hiring Support?',
      body: 'Share your open roles or HR setup goals with Lakshya Corporate Hub for a transparent, SME-friendly scope.',
      buttonLabel: 'Request an HR Scope',
    },
  },

  'business-it-solutions-small-businesses-india': {
    slug: 'business-it-solutions-small-businesses-india',
    path: '/insights/business-it-solutions-small-businesses-india',
    eyebrow: 'SME TECHNOLOGY GUIDE • INDIA',
    publishedLabel: 'Updated December 2026 • 6 min read',
    seo: {
      title: 'Business IT Solutions for Small Businesses in India | Practical Roadmap – LCH',
      description:
        'Practical guide to business IT solutions for small businesses in India—what to build first, how to compare custom vs off-the-shelf tools, and avoiding wasted IT spend.',
      canonical: `${SITE_URL}/insights/business-it-solutions-small-businesses-india`,
    },
    h1: 'Business IT Solutions for Small Businesses in India: What to Build First',
    intro:
      'Small businesses across India rarely fail because they lack enterprise software—they lose time and leads because their website, inquiry tracking, and daily operations live in disconnected chats and spreadsheets. Here is a practical roadmap.',
    directAnswer: {
      heading: 'Direct Answer: Best First IT Investments for Indian Small Businesses',
      body: 'Small businesses in India get the fastest ROI by prioritizing three foundational IT layers: a fast, SEO-ready website with structured lead capture, centralized inquiry and client tracking to stop lead leakage, and targeted workflow automation or custom portals only where off-the-shelf tools create manual bottlenecks. Phased delivery keeps costs controlled.',
    },
    breadcrumbs: [
      { label: 'Home', path: '/' },
      { label: 'Services', path: '/services' },
      { label: 'Business IT Solutions for Small Businesses in India', path: '/insights/business-it-solutions-small-businesses-india' },
    ],
    comparisonTable: {
      heading: 'Off-the-Shelf Tools vs. Custom Business IT Solutions',
      caption: 'Choose the right technology approach based on your workflow uniqueness and growth stage.',
      columns: ['Criteria', 'Off-the-Shelf SaaS', 'Custom Web / Portal (LCH)', 'Recommended Hybrid'],
      rows: [
        [
          'Initial Launch Speed',
          'Immediate (days)',
          '2–6 weeks per phase',
          'Start with core website + lead form first',
        ],
        [
          'Per-User Recurring Cost',
          'Scales up with every new seat',
          'Predictable hosting & maintenance',
          'Use SaaS for email; custom for core ops',
        ],
        [
          'Workflow Fit',
          'Generic; team adapts to tool',
          'Built around your exact approvals & roles',
          'Customize customer-facing & ops portals',
        ],
        [
          'Brand & SEO Ownership',
          'Limited on third-party platforms',
          '100% owned domain, UX & SEO data',
          'Always own your primary web & CRM layer',
        ],
      ],
    },
    sections: [
      {
        heading: 'The 3-Phase IT Roadmap for Growing Indian SMEs',
        blocks: [
          {
            title: 'Phase 1: Credible, Fast Web Presence',
            body: 'Before buying complex software, ensure buyers searching on Google can find a fast, mobile-friendly website that clearly explains your services, locations, and enquiry process.',
          },
          {
            title: 'Phase 2: Lead Capture & Inquiry Visibility',
            body: 'Route every website form, campaign lead, and referral into one structured tracker with owner assignment and follow-up status—ending lost WhatsApp messages.',
          },
          {
            title: 'Phase 3: Custom Portals & Process Automation',
            body: 'Once volume grows, automate repetitive invoicing, client onboarding, inventory updates, or internal approvals with lightweight custom web tools.',
          },
        ],
      },
      {
        heading: 'Common IT Mistakes Small Businesses Should Avoid',
        blocks: [
          {
            title: 'Over-Building Before Validating Demand',
            body: 'Avoid commissioning a massive 20-module system on day one. Ship the highest-impact workflows in Phase 1 and expand based on real team usage.',
          },
          {
            title: 'Neglecting Mobile Speed & Technical SEO',
            body: 'Most Indian B2B and local searches happen on mobile devices. A slow site with broken headings costs you enquiries every day.',
          },
          {
            title: 'No Post-Launch Ownership Plan',
            body: 'Always retain control of your domain, hosting account, and source repository so you are never locked into a single vendor.',
          },
        ],
      },
    ],
    faqs: [
      {
        question: 'What are the most important IT solutions for a small business in India?',
        answer:
          'A fast, SEO-structured business website, reliable lead/inquiry tracking, secure business email, and lightweight automation or portals for repetitive client and operations workflows.',
      },
      {
        question: 'Should a small business build custom software or buy existing tools?',
        answer:
          'Use standard SaaS for commodity needs like email and accounting, and invest in custom web development or portals where your customer experience, lead flow, or operational workflow gives you a competitive edge.',
      },
      {
        question: 'How does Lakshya Corporate Hub structure IT projects for SMEs?',
        answer:
          'LCH breaks projects into clear, milestone-based phases with documented scope, staging previews, quality checks, and transparent post-launch support.',
      },
    ],
    relatedLinks: [
      { label: 'Custom Website Development Services', path: '/services/website-development' },
      { label: 'IT & Software Development Vertical', path: '/services/it-software-development' },
      { label: 'IT Company in Meerut', path: '/it-company-meerut' },
      { label: 'Website Development in Meerut', path: '/website-development-meerut' },
      { label: 'Plan Your IT Roadmap', path: '/contact' },
    ],
    cta: {
      heading: 'Ready to Modernize Your Business IT Systems?',
      body: 'Tell us where your team loses time today—from outdated websites to manual tracking—and we will suggest a practical, phased solution.',
      buttonLabel: 'Discuss Your IT Needs',
    },
  },
};

export function getInsightPageJsonLd(guide) {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: guide.h1,
      description: guide.seo.description,
      url: guide.seo.canonical,
      author: {
        '@type': 'Organization',
        name: 'Lakshya Corporate Hub',
        url: SITE_URL,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Lakshya Corporate Hub',
        url: SITE_URL,
      },
    },
    buildFaqSchema(guide.faqs),
    buildBreadcrumbSchema(guide.breadcrumbs),
  ];
}
