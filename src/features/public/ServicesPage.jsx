import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Layers, ShieldCheck } from 'lucide-react';
import { publicApi } from '../../services/endpoints';
import { isRenderableMedia } from '../../utils/security';
import { Skeleton, Button } from '../../components/ui/Primitives';
import { ENGAGEMENT_CHECKPOINTS, VERTICALS } from '../../utils/constants';
import { SERVICE_CATALOG_META, sortServicesList } from '../../data/serviceCatalogMeta';
import { ROUTE_SEO_CONFIG } from '../../data/seoConfig';
import { SeoHead } from '../../components/seo/SeoHead';
import { EASE_OUT_EXPO, FadeInUp } from '../../components/motion/MotionPrimitives';

export const FALLBACK_SERVICES = [
  {
    _id: 'hr',
    slug: 'hr-recruitment-solutions',
    vertical: 'hr',
    name: 'HR & Recruitment Solutions',
    shortDescription:
      'Helping organisations connect with suitable talent and manage recruitment activities in a structured way.',
    deliverables: [
      'Role-aligned candidate sourcing',
      'Resume screening & shortlisting',
      'Interview scheduling & follow-ups',
      'Recruitment pipeline reporting',
    ],
  },
  {
    _id: 'it',
    slug: 'it-software-development',
    vertical: 'it',
    name: 'IT & Software Development',
    shortDescription:
      'Technology services designed to help businesses establish, improve and maintain their digital systems.',
    deliverables: [
      'Responsive corporate websites',
      'Requirement-led web applications',
      'Custom software coordination',
      'Ongoing maintenance & support',
    ],
  },
  {
    _id: 'digital_marketing',
    slug: 'digital-marketing-creative',
    vertical: 'digital_marketing',
    name: 'Digital Marketing & Creative',
    shortDescription:
      'Helping businesses communicate clearly, reach relevant audiences and build a consistent digital presence.',
    deliverables: [
      'Social media page management',
      'Content calendars & creatives',
      'On-page SEO improvements',
      'Campaign setup & landing pages',
    ],
  },
  {
    _id: 'ecommerce',
    slug: 'ecommerce-solutions',
    vertical: 'ecommerce',
    name: 'E-Commerce Solutions',
    shortDescription:
      'Operational and digital support for businesses looking to sell products through online channels.',
    deliverables: [
      'Storefront structure & setup',
      'Product catalogue management',
      'Marketplace workflow support',
      'Order & growth coordination',
    ],
  },
];

export function ServicesPage() {
  const [services, setServices] = useState([]);
  const [vertical, setVertical] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const fallbackList = sortServicesList(
      vertical
        ? FALLBACK_SERVICES.filter((s) => s.vertical === vertical)
        : FALLBACK_SERVICES
    );
    publicApi
      .getServices(vertical || undefined)
      .then((res) => {
        const list = res.data?.services ?? res.data;
        const normalized = Array.isArray(list) && list.length > 0 ? list : fallbackList;
        setServices(sortServicesList(normalized));
      })
      .catch(() => {
        setServices(fallbackList);
      })
      .finally(() => setLoading(false));
  }, [vertical]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:py-18 sm:px-6 lg:px-8">
      <SeoHead {...ROUTE_SEO_CONFIG['/services']} />
      <FadeInUp className="max-w-3xl border-b border-surface-border pb-8 dark:border-white/10">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
          03 | SERVICE PORTFOLIO
        </span>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-obsidian-900 dark:text-white">
          Four Connected Service Verticals
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          LCH brings HR &amp; Recruitment, IT &amp; Software Development, Digital Marketing, and E-commerce under one accountable identity. Service scope, timelines, commercials and deliverables are defined separately for each client engagement, with specialist work assigned only after capability and availability are verified.
        </p>
      </FadeInUp>

      <div className="mt-8 flex flex-wrap gap-2">
        {[
          { key: '', label: 'All Verticals' },
          ...Object.values(VERTICALS).map((v) => ({ key: v.key, label: `${v.number} ${v.label}` })),
        ].map((tab) => {
          const active = vertical === tab.key;
          return (
            <button
              key={tab.key || 'all'}
              type="button"
              onClick={() => setVertical(tab.key)}
              className={`relative rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'text-white dark:text-obsidian-950'
                  : 'bg-white border border-surface-border text-slate-600 hover:bg-surface-muted dark:bg-obsidian-900 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="servicesVerticalFilter"
                  transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                  className="absolute inset-0 rounded-lg bg-brand-navy shadow-sm dark:bg-brand-cyan"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-8 space-y-8">
        {loading ? (
          [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-64 w-full" />)
        ) : services.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-dashed border-surface-border bg-white p-10 text-center dark:border-white/10 dark:bg-obsidian-900"
          >
            <Layers className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-obsidian-900 dark:text-white">
              No active services matched this filter.
            </p>
            <button
              type="button"
              onClick={() => setVertical('')}
              className="mt-2 text-xs font-semibold text-brand-cyan hover:underline"
            >
              Show all verticals
            </button>
          </motion.div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={vertical || 'all'}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="space-y-8"
            >
              {services.map((s, idx) => {
                const meta = VERTICALS[s.vertical] || VERTICALS.it;
                const rich = SERVICE_CATALOG_META[s.vertical] || SERVICE_CATALOG_META.it;
                const showImage = isRenderableMedia(s.image);

                return (
                  <motion.div
                    key={s._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.26, delay: Math.min(idx * 0.05, 0.25), ease: EASE_OUT_EXPO }}
                    className={`rounded-xl border border-surface-border bg-white p-6 sm:p-8 border-l-4 ${meta.borderAccent} shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated dark:border-white/10 dark:bg-obsidian-900`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      <div className="max-w-2xl">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-azure dark:text-brand-sky">
                            SERVICE LINE {meta.number} • {meta.label}
                          </span>
                        </div>
                        <Link to={`/services/${s.slug}`} className="mt-2 flex items-start gap-3.5 group">
                          {showImage && (
                            <img
                              src={s.image.url}
                              alt={s.name}
                              width={56}
                              height={56}
                              loading="lazy"
                              className="h-14 w-14 shrink-0 rounded-xl object-cover border border-surface-border transition-transform duration-300 group-hover:scale-105 dark:border-white/10"
                            />
                          )}
                          <div>
                            <h2 className="font-display text-2xl font-bold text-obsidian-900 group-hover:text-brand-azure dark:text-white dark:group-hover:text-brand-sky transition">
                              {s.name}
                            </h2>
                            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                              {s.description || rich.subtitle}
                            </p>
                            {s.shortDescription && (
                              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                {s.shortDescription}
                              </p>
                            )}
                          </div>
                        </Link>
                      </div>

                      <div className="flex flex-wrap lg:flex-col gap-2.5 shrink-0 lg:items-end">
                        <Link to={`/services/${s.slug}`} className="w-full sm:w-auto">
                          <Button variant="secondary" size="sm" className="group w-full">
                            Full Scope &amp; Terms <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                          </Button>
                        </Link>
                        <Link to={`/contact?service=${s._id}`} className="w-full sm:w-auto">
                          <Button variant="primary" size="sm" className="w-full">
                            Start Conversation
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <FadeInUp delay={0.05}>
        <div className="mt-12 rounded-xl border border-surface-border bg-brand-navy p-6 sm:p-8 text-white dark:border-white/10 dark:bg-obsidian-900">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                <ShieldCheck className="h-3.5 w-3.5" /> Client Engagement Governance
              </span>
              <h2 className="mt-1 font-display text-xl font-bold">
                Structured from written brief to final handover
              </h2>
            </div>
            <Link
              to="/contact"
              className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white px-3.5 text-xs font-semibold text-brand-navy shadow-sm transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              Start a Conversation <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {ENGAGEMENT_CHECKPOINTS.map((cp, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-slate-200 leading-relaxed">
                <span className="font-mono font-semibold text-sky-300">0{idx + 1}</span>
                <span>{cp}</span>
              </div>
            ))}
          </div>
        </div>
      </FadeInUp>
    </div>
  );
}
