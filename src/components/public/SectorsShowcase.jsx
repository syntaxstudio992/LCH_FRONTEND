import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Factory,
  GraduationCap,
  HeartPulse,
  Rocket,
  Store,
} from 'lucide-react';
import { EASE_OUT_EXPO } from '../motion/MotionPrimitives';
import { Button, Skeleton } from '../ui/Primitives';

const FALLBACK_INDUSTRIES = [
  {
    key: 'healthcare',
    name: 'Hospitals & Healthcare',
    supportFocus: 'Recruitment coordination, website support, and digital communication requirements.',
  },
  {
    key: 'education',
    name: 'Education',
    supportFocus: 'Hiring support, institutional websites, admissions communication, and online visibility.',
  },
  {
    key: 'manufacturing',
    name: 'Manufacturing & Industrial',
    supportFocus: 'Talent sourcing, business websites, product catalogues, and digital presence.',
  },
  {
    key: 'startup_sme',
    name: 'Startups & SMEs',
    supportFocus: 'Flexible support for early-stage teams, websites, marketing, and online operations.',
  },
  {
    key: 'local_business',
    name: 'Local Businesses',
    supportFocus: 'Online presence, creative support, recruitment, and e-commerce assistance.',
  },
  {
    key: 'enterprise',
    name: 'Growing Enterprises',
    supportFocus: 'Defined project support and coordination across multiple business functions.',
  },
];

const SECTOR_ICONS = {
  healthcare: HeartPulse,
  education: GraduationCap,
  manufacturing: Factory,
  startup_sme: Rocket,
  local_business: Store,
  enterprise: Building2,
};

const SECTOR_HIGHLIGHTS = {
  healthcare: ['Clinical & admin hiring workflows', 'Patient-friendly web presence', 'Compliant digital communication'],
  education: ['Faculty & staff recruitment', 'Institutional portals & landing pages', 'Admissions outreach campaigns'],
  manufacturing: ['Technical & plant talent sourcing', 'Digital product catalogues', 'B2B web & brand visibility'],
  startup_sme: ['Rapid MVP & product engineering', 'Lean hiring & team scaling', 'Growth marketing & storefronts'],
  local_business: ['Local SEO & creative campaigns', 'Storefront & marketplace setup', 'Direct customer-lead capture'],
  enterprise: ['Multi-vertical delivery pods', 'Milestone-governed execution', 'Unified account & SLA reporting'],
};

export function SectorsShowcase({
  industries = [],
  loading = false,
  ctaPath = '/contact',
  compact = false,
}) {
  const list = industries.length > 0 ? industries : FALLBACK_INDUSTRIES;
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef([]);
  const baseId = useId();
  const layoutGroupId = useId();

  useEffect(() => {
    if (activeIndex >= list.length) {
      setActiveIndex(0);
    }
  }, [list.length, activeIndex]);

  const activeSector = list[activeIndex] || list[0];
  const ActiveIcon = SECTOR_ICONS[activeSector?.key] || Briefcase;
  const activeHighlights = SECTOR_HIGHLIGHTS[activeSector?.key] || [
    'Scoped, milestone-based delivery',
    'Capability-verified specialists',
    'Single-hub communication',
  ];

  const selectTab = (index, { focus = false } = {}) => {
    const next = Math.max(0, Math.min(index, list.length - 1));
    setActiveIndex(next);
    const btn = tabRefs.current[next];
    if (btn && focus) btn.focus();
  };

  const handleKeyDown = (e, idx) => {
    let target = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') target = (idx + 1) % list.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') target = (idx - 1 + list.length) % list.length;
    else if (e.key === 'Home') target = 0;
    else if (e.key === 'End') target = list.length - 1;

    if (target !== null) {
      e.preventDefault();
      selectTab(target, { focus: true });
    }
  };

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 grid grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="lg:col-span-5 h-72 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-stretch">
      {/* Interactive Sector Card Tabs (fade-in staggered cards on mobile/tablet/desktop) */}
      <div
        role="tablist"
        aria-label="Sectors We Serve"
        className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        {list.map((ind, idx) => {
          const isSelected = idx === activeIndex;
          const Icon = SECTOR_ICONS[ind.key] || Briefcase;
          const tabId = `${baseId}-tab-${idx}`;
          const panelId = `${baseId}-panel`;

          return (
            <motion.button
              key={ind.key || idx}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={tabId}
              role="tab"
              type="button"
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectTab(idx)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ delay: Math.min(idx * 0.05, 0.25), duration: 0.35, ease: EASE_OUT_EXPO }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.985 }}
              className={`group relative flex flex-col justify-between rounded-xl border p-4 sm:p-5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan ${
                isSelected
                  ? 'border-brand-cyan/60 bg-white shadow-elevated dark:border-brand-cyan/50 dark:bg-obsidian-900'
                  : 'border-surface-border bg-white/80 hover:border-brand-cyan/35 hover:bg-white hover:shadow-card dark:border-white/10 dark:bg-obsidian-900/70 dark:hover:bg-obsidian-900'
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId={`${layoutGroupId}-activeCard`}
                  transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
                  className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-brand-cyan/40 bg-gradient-to-br from-brand-cyan/[0.06] via-transparent to-indigo-500/[0.04]"
                  aria-hidden="true"
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-3">
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                    isSelected
                      ? 'border-brand-cyan/30 bg-brand-cyan/10 text-brand-azure dark:text-brand-sky'
                      : 'border-surface-border bg-surface-canvas text-slate-500 group-hover:border-brand-cyan/25 group-hover:text-brand-cyan dark:border-white/10 dark:bg-obsidian-950 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span
                  className={`font-mono text-[11px] font-semibold transition-colors ${
                    isSelected ? 'text-brand-cyan' : 'text-slate-400'
                  }`}
                >
                  0{idx + 1}
                </span>
              </div>

              <div className="relative z-10 mt-3.5">
                <h3
                  className={`font-display text-sm sm:text-base font-bold transition-colors ${
                    isSelected
                      ? 'text-brand-navy dark:text-white'
                      : 'text-obsidian-900 group-hover:text-brand-azure dark:text-white dark:group-hover:text-brand-sky'
                  }`}
                >
                  {ind.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {ind.supportFocus || ind.focus}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Animated Spotlight Sector Card Panel */}
      <div className="lg:col-span-5 flex">
        <AnimatePresence mode="wait">
          {activeSector && (
            <motion.div
              key={activeSector.key || activeIndex}
              id={`${baseId}-panel`}
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-${activeIndex}`}
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.985 }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              className={`relative flex w-full flex-col justify-between overflow-hidden rounded-2xl border border-brand-cyan/30 bg-gradient-to-br from-brand-navy via-obsidian-900 to-obsidian-950 text-white shadow-elevated dark:border-brand-cyan/30 ${
                compact ? 'p-6' : 'p-6 sm:p-8'
              }`}
            >
              <div
                className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-brand-cyan/20 blur-3xl"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-indigo-500/20 blur-3xl"
                aria-hidden="true"
              />

              <div className="relative z-10 space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/25 bg-white/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-300">
                    Sector 0{activeIndex + 1}
                  </span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-sky-300">
                    <ActiveIcon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                    {activeSector.name}
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-200 leading-relaxed">
                    {activeSector.supportFocus || activeSector.focus}
                  </p>
                </div>

                <div className="space-y-2.5 border-t border-white/10 pt-4">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-sky-300">
                    Delivery Alignment
                  </p>
                  <ul className="space-y-2">
                    {activeHighlights.map((point, pIdx) => (
                      <motion.li
                        key={point}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 + pIdx * 0.05, duration: 0.22, ease: EASE_OUT_EXPO }}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-cyan mt-0.5" aria-hidden="true" />
                        <span>{point}</span>
                      </motion.li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="relative z-10 mt-6 border-t border-white/10 pt-5 flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] text-slate-400">
                  {activeIndex + 1} / {list.length} sectors
                </span>
                <Link to={ctaPath}>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="group !border-white/20 !bg-white !text-obsidian-950 hover:!bg-sky-50"
                  >
                    Discuss Requirement{' '}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Button>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
