export const SITE_URL = 'https://www.lakshyacorporatehub.in';
export const SITE_NAME = 'Lakshya Corporate Hub';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

export const OFFICIAL_SAME_AS = [
  'https://www.instagram.com/lakshyacorporatehub/',
  'https://www.facebook.com/people/Lakshya-Corporate-Hub/61596838243703/',
  'https://www.linkedin.com/company/lakshya-corporate-hub/',
  'https://x.com/LakshyaCorp',
  'https://youtube.com/@lakshyacorporatehub',
];

export const BASE_ORGANIZATION_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: 'Lakshya Corporate Hub',
  alternateName: 'LCH',
  url: SITE_URL,
  logo: `${SITE_URL}/favicon.svg`,
  image: DEFAULT_OG_IMAGE,
  description:
    'Lakshya Corporate Hub (LCH) provides HR & recruitment, IT & software development, website development, digital marketing, and e-commerce solutions across India.',
  telephone: '+91-8448030449',
  email: 'lakshyacorporatehub@gmail.com',
  areaServed: [
    { '@type': 'Country', name: 'India' },
    { '@type': 'City', name: 'Meerut' },
  ],
  sameAs: OFFICIAL_SAME_AS,
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+91-8448030449',
    email: 'lakshyacorporatehub@gmail.com',
    contactType: 'customer service',
    areaServed: 'IN',
    availableLanguage: ['English', 'Hindi'],
  },
};

function makeBreadcrumb(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${SITE_URL}${item.url}`,
    })),
  };
}

function makeServiceSchema({ name, description, url, serviceType, areaServed = 'India' }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name,
    description,
    url: `${SITE_URL}${url}`,
    serviceType,
    provider: {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
    },
    areaServed,
  };
}

export const ROUTE_SEO_CONFIG = {
  '/': {
    title: 'Lakshya Corporate Hub (LCH) | HR, IT & Digital Solutions India',
    description:
      'Lakshya Corporate Hub delivers HR & recruitment, IT & software development, website engineering, digital marketing, and e-commerce support across India.',
    canonical: `${SITE_URL}/`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      BASE_ORGANIZATION_JSONLD,
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
    ],
  },
  '/services': {
    title: 'Corporate Services | HR, IT, Web & Digital Marketing | LCH',
    description:
      'Explore Lakshya Corporate Hub services: HR & recruitment, IT & software development, custom websites, digital marketing, and e-commerce operations in India.',
    canonical: `${SITE_URL}/services`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Lakshya Corporate Hub Services',
        url: `${SITE_URL}/services`,
        description:
          'Multi-service corporate solutions covering HR & Recruitment, IT & Software Development, Website Development, Digital Marketing, and E-Commerce.',
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Services', url: '/services' },
      ]),
    ],
  },
  '/services/hr-recruitment-solutions': {
    title: 'HR & Recruitment Solutions India | Lakshya Corporate Hub',
    description:
      'End-to-end talent acquisition, executive hiring, onboarding support, and HR operations tailored for growing businesses and enterprises in India.',
    canonical: `${SITE_URL}/services/hr-recruitment-solutions`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      makeServiceSchema({
        name: 'HR & Recruitment Solutions',
        description:
          'End-to-end talent acquisition, candidate screening, onboarding coordination, and HR operational support for businesses across India.',
        url: '/services/hr-recruitment-solutions',
        serviceType: 'HR & Recruitment Consultancy',
      }),
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Services', url: '/services' },
        { name: 'HR & Recruitment Solutions', url: '/services/hr-recruitment-solutions' },
      ]),
    ],
  },
  '/services/it-software-development': {
    title: 'IT & Software Development Services India | Lakshya Corporate Hub',
    description:
      'Custom web applications, APIs, cloud architecture, and business software engineering delivered by Lakshya Corporate Hub for Indian enterprises and SMEs.',
    canonical: `${SITE_URL}/services/it-software-development`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      makeServiceSchema({
        name: 'IT & Software Development',
        description:
          'Custom web applications, backend APIs, system integrations, and scalable software engineering for modern businesses.',
        url: '/services/it-software-development',
        serviceType: 'IT & Software Development',
      }),
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Services', url: '/services' },
        { name: 'IT & Software Development', url: '/services/it-software-development' },
      ]),
    ],
  },
  '/services/digital-marketing-creative': {
    title: 'Digital Marketing & Creative Services | Lakshya Corporate Hub',
    description:
      'Performance marketing, SEO, social media management, and brand creative built to grow qualified leads and visibility across India.',
    canonical: `${SITE_URL}/services/digital-marketing-creative`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      makeServiceSchema({
        name: 'Digital Marketing & Creative',
        description:
          'SEO, performance campaigns, social media strategy, and brand creative assets designed for measurable business growth.',
        url: '/services/digital-marketing-creative',
        serviceType: 'Digital Marketing Agency',
      }),
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Services', url: '/services' },
        { name: 'Digital Marketing & Creative', url: '/services/digital-marketing-creative' },
      ]),
    ],
  },
  '/services/ecommerce-solutions': {
    title: 'E-Commerce Solutions & Store Operations | Lakshya Corporate Hub',
    description:
      'Catalog management, marketplace onboarding, storefront optimization, and order workflow support for Indian e-commerce brands and sellers.',
    canonical: `${SITE_URL}/services/ecommerce-solutions`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      makeServiceSchema({
        name: 'E-Commerce Solutions',
        description:
          'Marketplace management, catalog operations, storefront engineering, and conversion optimization for online retailers.',
        url: '/services/ecommerce-solutions',
        serviceType: 'E-Commerce Support Services',
      }),
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Services', url: '/services' },
        { name: 'E-Commerce Solutions', url: '/services/ecommerce-solutions' },
      ]),
    ],
  },
  '/services/website-development': {
    title: 'Website Development Company in India | Lakshya Corporate Hub',
    description:
      'Fast, SEO-ready custom website development, corporate portals, and conversion-focused landing pages engineered by Lakshya Corporate Hub.',
    canonical: `${SITE_URL}/services/website-development`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      makeServiceSchema({
        name: 'Website Development Services',
        description:
          'Custom corporate websites, responsive web applications, technical SEO architecture, and performance-optimized landing pages.',
        url: '/services/website-development',
        serviceType: 'Website Development',
      }),
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Services', url: '/services' },
        { name: 'Website Development', url: '/services/website-development' },
      ]),
    ],
  },
  '/hr-consultancy-meerut': {
    title: 'HR Consultancy in Meerut | Talent & HR Operations | LCH',
    description:
      'Trusted HR consultancy in Meerut for SMEs and enterprises. Streamline hiring, onboarding, HR policies, and workforce operations with Lakshya Corporate Hub.',
    canonical: `${SITE_URL}/hr-consultancy-meerut`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      makeServiceSchema({
        name: 'HR Consultancy in Meerut',
        description:
          'Dedicated HR consultancy, workforce planning, onboarding workflows, and recruitment support for businesses in Meerut, Uttar Pradesh.',
        url: '/hr-consultancy-meerut',
        serviceType: 'HR Consultancy',
        areaServed: 'Meerut, Uttar Pradesh, India',
      }),
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'HR Consultancy in Meerut', url: '/hr-consultancy-meerut' },
      ]),
    ],
  },
  '/recruitment-agency-meerut': {
    title: 'Recruitment Agency in Meerut | Fast Hiring Support | LCH',
    description:
      'Partner with Lakshya Corporate Hub, a results-driven recruitment agency in Meerut for screened IT, sales, operations, and corporate talent.',
    canonical: `${SITE_URL}/recruitment-agency-meerut`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      makeServiceSchema({
        name: 'Recruitment Agency in Meerut',
        description:
          'Structured candidate sourcing, screening, and interview coordination for companies hiring in Meerut and NCR.',
        url: '/recruitment-agency-meerut',
        serviceType: 'Recruitment Agency',
        areaServed: 'Meerut, Uttar Pradesh, India',
      }),
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Recruitment Agency in Meerut', url: '/recruitment-agency-meerut' },
      ]),
    ],
  },
  '/website-development-meerut': {
    title: 'Website Development Company in Meerut | Custom Web | LCH',
    description:
      'Modern, mobile-first website development in Meerut. Lakshya Corporate Hub builds fast, SEO-ready business websites and custom web portals.',
    canonical: `${SITE_URL}/website-development-meerut`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      makeServiceSchema({
        name: 'Website Development in Meerut',
        description:
          'Custom business websites, e-commerce storefronts, and SEO-friendly web development in Meerut, Uttar Pradesh.',
        url: '/website-development-meerut',
        serviceType: 'Website Development',
        areaServed: 'Meerut, Uttar Pradesh, India',
      }),
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Website Development in Meerut', url: '/website-development-meerut' },
      ]),
    ],
  },
  '/it-company-meerut': {
    title: 'IT Company in Meerut | Software & Digital Systems | LCH',
    description:
      'Lakshya Corporate Hub is an IT company in Meerut delivering custom software, web apps, cloud deployments, and digital growth systems for businesses.',
    canonical: `${SITE_URL}/it-company-meerut`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      makeServiceSchema({
        name: 'IT & Software Solutions in Meerut',
        description:
          'Full-stack software development, business automation, and technical consulting in Meerut, Uttar Pradesh.',
        url: '/it-company-meerut',
        serviceType: 'IT Company',
        areaServed: 'Meerut, Uttar Pradesh, India',
      }),
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'IT Company in Meerut', url: '/it-company-meerut' },
      ]),
    ],
  },
  '/insights/affordable-hr-recruitment-services-india': {
    title: 'Affordable HR & Recruitment Services in India | SME Guide | LCH',
    description:
      'A practical guide for Indian SMEs on choosing affordable HR and recruitment services without sacrificing candidate quality or compliance.',
    canonical: `${SITE_URL}/insights/affordable-hr-recruitment-services-india`,
    ogType: 'article',
    noindex: false,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: 'Affordable HR & Recruitment Services in India: A Practical Guide for Growing Businesses',
        description:
          'How Indian startups and SMEs can evaluate cost-effective HR consultancy and recruitment models for predictable hiring.',
        url: `${SITE_URL}/insights/affordable-hr-recruitment-services-india`,
        publisher: { '@id': `${SITE_URL}/#organization` },
        author: { '@id': `${SITE_URL}/#organization` },
      },
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Affordable HR & Recruitment Services India', url: '/insights/affordable-hr-recruitment-services-india' },
      ]),
    ],
  },
  '/insights/business-it-solutions-small-businesses-india': {
    title: 'Business IT Solutions for Small Businesses in India | LCH Guide',
    description:
      'Learn how small businesses in India can adopt scalable websites, CRM workflows, and custom IT solutions on a practical budget.',
    canonical: `${SITE_URL}/insights/business-it-solutions-small-businesses-india`,
    ogType: 'article',
    noindex: false,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: 'Business IT Solutions for Small Businesses in India: What Actually Drives ROI',
        description:
          'A structured roadmap for Indian SMEs choosing websites, custom software, and IT automation.',
        url: `${SITE_URL}/insights/business-it-solutions-small-businesses-india`,
        publisher: { '@id': `${SITE_URL}/#organization` },
        author: { '@id': `${SITE_URL}/#organization` },
      },
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Business IT Solutions for Small Businesses India', url: '/insights/business-it-solutions-small-businesses-india' },
      ]),
    ],
  },
  '/about': {
    title: 'About Lakshya Corporate Hub | Multi-Service Corporate Partner',
    description:
      'Discover Lakshya Corporate Hub (LCH): our mission, integrated HR, IT, web, and marketing delivery model, and commitment to growing businesses in India.',
    canonical: `${SITE_URL}/about`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'About Lakshya Corporate Hub',
        url: `${SITE_URL}/about`,
        mainEntity: { '@id': `${SITE_URL}/#organization` },
      },
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'About', url: '/about' },
      ]),
    ],
  },
  '/career': {
    title: 'Careers at Lakshya Corporate Hub | Join Our Growing Team',
    description:
      'Explore open roles in HR, software development, digital marketing, and operations at Lakshya Corporate Hub. Build impactful corporate solutions.',
    canonical: `${SITE_URL}/career`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Careers at Lakshya Corporate Hub',
        url: `${SITE_URL}/career`,
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Careers', url: '/career' },
      ]),
    ],
  },
  '/contact': {
    title: 'Contact Lakshya Corporate Hub | Request a Consultation',
    description:
      'Get in touch with Lakshya Corporate Hub for HR & recruitment, IT & software development, website engineering, digital marketing, or e-commerce support.',
    canonical: `${SITE_URL}/contact`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: 'Contact Lakshya Corporate Hub',
        url: `${SITE_URL}/contact`,
        mainEntity: { '@id': `${SITE_URL}/#organization` },
      },
      makeBreadcrumb([
        { name: 'Home', url: '/' },
        { name: 'Contact', url: '/contact' },
      ]),
    ],
  },
  '/privacy-policy': {
    title: 'Privacy Policy | Lakshya Corporate Hub',
    description:
      'Read the Privacy Policy of Lakshya Corporate Hub (LCH) detailing how client, candidate, and website inquiry data is collected and protected.',
    canonical: `${SITE_URL}/privacy-policy`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Privacy Policy | Lakshya Corporate Hub',
        url: `${SITE_URL}/privacy-policy`,
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
    ],
  },
  '/terms-and-conditions': {
    title: 'Terms and Conditions | Lakshya Corporate Hub',
    description:
      'Review the Terms and Conditions governing use of the Lakshya Corporate Hub website, client portal, and corporate service engagements.',
    canonical: `${SITE_URL}/terms-and-conditions`,
    ogType: 'website',
    noindex: false,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Terms and Conditions | Lakshya Corporate Hub',
        url: `${SITE_URL}/terms-and-conditions`,
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
    ],
  },
};

export function getRouteSeo(pathname) {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  return ROUTE_SEO_CONFIG[normalized] || ROUTE_SEO_CONFIG['/'];
}
