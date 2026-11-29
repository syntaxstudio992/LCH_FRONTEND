import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { VERTICALS } from '../../utils/constants';
import { SERVICE_CATALOG_META } from '../../data/serviceCatalogMeta';
import { Button, Skeleton } from '../ui/Primitives';
import { EASE_OUT_EXPO } from '../motion/MotionPrimitives';

const FALLBACK_SERVICES = [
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

export function ServiceTabsShowcase({ services = [], loading = false }) {
  const list = services.length > 0 ? services : FALLBACK_SERVICES;
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef([]);
  const baseId = useId();

  useEffect(() => {
    if (activeIndex >= list.length) {
      setActiveIndex(0);
    }
  }, [list.length, activeIndex]);

  const selectTab = (index, { focus = false } = {}) => {
    const next = Math.max(0, Math.min(index, list.length - 1));
    setActiveIndex(next);
    const btn = tabRefs.current[next];
    if (btn) {
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (focus) btn.focus();
    }
  };

  const handleKeyDown = (e, idx) => {
    let target = null;
    if (e.key === 'ArrowRight') target = (idx + 1) % list.length;
    else if (e.key === 'ArrowLeft') target = (idx - 1 + list.length) % list.length;
    else if (e.key === 'Home') target = 0;
    else if (e.key === 'End') target = list.length - 1;

    if (target !== null) {
      e.preventDefault();
      selectTab(target, { focus: true });
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-surface-border bg-white shadow-card overflow-hidden dark:border-white/10 dark:bg-obsidian-900">
      {/* Horizontal single-row Cognizant-style tab bar */}
      <div
        role="tablist"
        aria-label="LCH Service Verticals"
        className="flex items-stretch overflow-x-auto border-b border-surface-border bg-surface-canvas/70 scrollbar-none dark:border-white/10 dark:bg-obsidian-950/70"
      >
        {list.map((service, idx) => {
          const selected = idx === activeIndex;
          const meta = VERTICALS[service.vertical] || VERTICALS.it;
          const tabId = `${baseId}-tab-${idx}`;

          return (
            <button
              key={service._id || service.slug || idx}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(idx)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`relative flex shrink-0 items-center gap-2.5 whitespace-nowrap px-5 py-4 text-left text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-cyan sm:px-6 lg:flex-1 ${
                selected
                  ? 'bg-white text-obsidian-900 dark:bg-obsidian-900 dark:text-white'
                  : 'text-slate-600 hover:bg-white/60 hover:text-obsidian-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'
              }`}
            >
              {selected && (
                <motion.span
                  layoutId="serviceTabsIndicator"
                  transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-brand-cyan"
                  aria-hidden="true"
                />
              )}
              <span
                className={`font-mono text-xs font-semibold ${
                  selected ? 'text-brand-cyan dark:text-brand-sky' : 'text-slate-400'
                }`}
              >
                {meta.number}
              </span>
              <span className="font-display font-semibold tracking-tight">
                {service.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Smooth crossfading active service tab panel */}
      <AnimatePresence mode="wait">
        {(() => {
          const service = list[activeIndex] || list[0];
          if (!service) return null;
          const meta = VERTICALS[service.vertical] || VERTICALS.it;
          const rich = SERVICE_CATALOG_META[service.vertical] || SERVICE_CATALOG_META.it;
          const tabId = `${baseId}-tab-${activeIndex}`;
          const areas = rich?.areas || [];
          const deliverables = service.deliverables || [];

          return (
            <motion.div
              key={service._id || service.slug || activeIndex}
              role="tabpanel"
              aria-labelledby={tabId}
              tabIndex={0}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-cyan"
            >
              <div className={`grid gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10 border-l-4 ${meta.borderAccent}`}>
                {/* Left summary column */}
                <div className="lg:col-span-5 flex flex-col justify-between gap-6">
                  <div>
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
                      SERVICE LINE {meta.number} • {meta.label.toUpperCase()}
                    </span>
                    <h3 className="mt-2.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-obsidian-900 dark:text-white">
                      {service.name}
                    </h3>
                    <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      {service.shortDescription || service.description || rich?.subtitle}
                    </p>

                    {rich?.scopeNote && (
                      <p className="mt-4 border-l-2 border-brand-cyan/60 pl-3.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {rich.scopeNote}
                      </p>
                    )}
                  </div>

                  <div className="space-y-4 border-t border-surface-border pt-5 dark:border-white/10">
                    {deliverables.length > 0 && (
                      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                        {deliverables.slice(0, 4).map((item) => (
                          <li key={item} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-cyan" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Link to={`/services/${service.slug}`}>
                        <Button variant="primary" size="md" className="group">
                          Explore Scope <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </Button>
                      </Link>
                      <Link to={service._id && /^[0-9a-fA-F]{24}$/.test(String(service._id)) ? `/contact?service=${service._id}` : '/contact'}>
                        <Button variant="secondary" size="md">
                          Start Conversation
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Right capability grid (Cognizant split-panel sub-services grid) */}
                <div className="lg:col-span-7 border-t border-surface-border pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10 dark:border-white/10">
                  <div className="flex items-center justify-between pb-4 border-b border-surface-border dark:border-white/10">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                      Core Service Areas
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {areas.length} Capabilities
                    </span>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {areas.map((area) => (
                      <Link
                        key={area.title}
                        to={`/services/${service.slug}`}
                        className="group rounded-xl border border-surface-border bg-surface-canvas/60 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-cyan/50 hover:bg-white hover:shadow-card dark:border-white/10 dark:bg-obsidian-950/60 dark:hover:border-brand-sky/40 dark:hover:bg-obsidian-950"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-display text-sm font-bold text-obsidian-900 group-hover:text-brand-azure dark:text-white dark:group-hover:text-brand-sky transition-colors">
                            {area.title}
                          </h4>
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-brand-cyan"
                            aria-hidden="true"
                          />
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {area.detail}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
