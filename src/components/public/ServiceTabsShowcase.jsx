import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Code2, Megaphone, ShoppingBag, Users } from 'lucide-react';
import { VERTICALS } from '../../utils/constants';
import { SERVICE_CATALOG_META } from '../../data/serviceCatalogMeta';
import { Skeleton } from '../ui/Primitives';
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

const VERTICAL_THEME = {
  hr: {
    icon: Users,
    topBar: 'bg-vertical-hr dark:bg-sky-400',
    glowColor: 'rgba(2, 132, 199, 0.10)',
    cardSurface:
      'bg-gradient-to-b from-sky-50/65 via-white to-white border-sky-200/70 dark:from-sky-950/25 dark:via-obsidian-900 dark:to-obsidian-900 dark:border-sky-400/15',
    hoverBorder: 'hover:border-sky-300 dark:hover:border-sky-400/40',
    iconBox:
      'border-sky-200/90 bg-sky-100/75 text-sky-700 group-hover:border-sky-300 group-hover:bg-sky-100 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300 dark:group-hover:border-sky-400/45',
    pillBadge:
      'border-sky-200/80 bg-sky-50/90 text-sky-900 group-hover:border-sky-300 dark:border-sky-400/20 dark:bg-sky-500/10 dark:text-sky-200',
    deliverablesBox:
      'border-sky-100/90 bg-sky-50/40 group-hover:border-sky-200/80 group-hover:bg-sky-50/60 dark:border-sky-400/10 dark:bg-obsidian-950/65 dark:group-hover:border-sky-400/20',
    checkIcon: 'text-sky-600 dark:text-sky-400',
    pillDot: 'bg-vertical-hr dark:bg-sky-400',
  },
  it: {
    icon: Code2,
    topBar: 'bg-brand-navy dark:bg-brand-cyan',
    glowColor: 'rgba(2, 132, 199, 0.08)',
    cardSurface:
      'bg-gradient-to-b from-slate-100/70 via-white to-white border-slate-200/90 dark:from-brand-navy/35 dark:via-obsidian-900 dark:to-obsidian-900 dark:border-brand-cyan/20',
    hoverBorder: 'hover:border-brand-cyan/50 dark:hover:border-brand-sky/45',
    iconBox:
      'border-slate-200 bg-slate-100 text-brand-navy group-hover:border-brand-cyan/45 group-hover:bg-slate-200/80 dark:border-brand-cyan/30 dark:bg-brand-cyan/15 dark:text-brand-sky dark:group-hover:border-brand-sky/50',
    pillBadge:
      'border-slate-200/90 bg-slate-100/85 text-obsidian-800 group-hover:border-slate-300 dark:border-brand-cyan/20 dark:bg-brand-cyan/10 dark:text-sky-200',
    deliverablesBox:
      'border-slate-200/70 bg-slate-50/75 group-hover:border-slate-200 group-hover:bg-slate-100/60 dark:border-white/10 dark:bg-obsidian-950/65 dark:group-hover:border-brand-cyan/25',
    checkIcon: 'text-brand-azure dark:text-brand-sky',
    pillDot: 'bg-brand-navy dark:bg-brand-cyan',
  },
  digital_marketing: {
    icon: Megaphone,
    topBar: 'bg-vertical-marketing dark:bg-amber-400',
    glowColor: 'rgba(180, 83, 9, 0.09)',
    cardSurface:
      'bg-gradient-to-b from-amber-50/55 via-white to-white border-amber-200/70 dark:from-amber-950/20 dark:via-obsidian-900 dark:to-obsidian-900 dark:border-amber-400/15',
    hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-400/40',
    iconBox:
      'border-amber-200/90 bg-amber-100/70 text-amber-800 group-hover:border-amber-300 group-hover:bg-amber-100 dark:border-amber-400/25 dark:bg-amber-500/15 dark:text-amber-300 dark:group-hover:border-amber-400/45',
    pillBadge:
      'border-amber-200/80 bg-amber-50/90 text-amber-900 group-hover:border-amber-300 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-200',
    deliverablesBox:
      'border-amber-100/90 bg-amber-50/35 group-hover:border-amber-200/80 group-hover:bg-amber-50/55 dark:border-amber-400/10 dark:bg-obsidian-950/65 dark:group-hover:border-amber-400/20',
    checkIcon: 'text-amber-600 dark:text-amber-400',
    pillDot: 'bg-vertical-marketing dark:bg-amber-400',
  },
  ecommerce: {
    icon: ShoppingBag,
    topBar: 'bg-vertical-ecommerce dark:bg-emerald-400',
    glowColor: 'rgba(4, 120, 87, 0.09)',
    cardSurface:
      'bg-gradient-to-b from-emerald-50/55 via-white to-white border-emerald-200/70 dark:from-emerald-950/20 dark:via-obsidian-900 dark:to-obsidian-900 dark:border-emerald-400/15',
    hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-400/40',
    iconBox:
      'border-emerald-200/90 bg-emerald-100/70 text-emerald-800 group-hover:border-emerald-300 group-hover:bg-emerald-100 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:group-hover:border-emerald-400/45',
    pillBadge:
      'border-emerald-200/80 bg-emerald-50/90 text-emerald-900 group-hover:border-emerald-300 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-200',
    deliverablesBox:
      'border-emerald-100/90 bg-emerald-50/35 group-hover:border-emerald-200/80 group-hover:bg-emerald-50/55 dark:border-emerald-400/10 dark:bg-obsidian-950/65 dark:group-hover:border-emerald-400/20',
    checkIcon: 'text-emerald-600 dark:text-emerald-400',
    pillDot: 'bg-vertical-ecommerce dark:bg-emerald-400',
  },
};

function useIsDesktopGrid() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isDesktop;
}

function PracticeAreaCard({ service, index, isDesktop, shouldReduceMotion }) {
  const cardRef = useRef(null);
  const meta = VERTICALS[service.vertical] || VERTICALS.it;
  const rich = SERVICE_CATALOG_META[service.vertical] || SERVICE_CATALOG_META.it;
  const visual = VERTICAL_THEME[service.vertical] || VERTICAL_THEME.it;
  const Icon = visual.icon;

  const fallbackMatch = FALLBACK_SERVICES.find((f) => f.vertical === service.vertical);
  const rawDeliverables =
    service.deliverables?.length > 0
      ? service.deliverables
      : fallbackMatch?.deliverables || (rich?.areas || []).map((a) => a.title);
  const items = rawDeliverables.slice(0, 4);
  const areasCount = rich?.areas?.length || items.length;

  const summary =
    service.shortDescription || service.description || rich?.subtitle || meta.tagline;
  const detailPath = `/services/${service.slug || fallbackMatch?.slug || 'it-software-development'}`;
  const contactHref =
    service._id && /^[0-9a-fA-F]{24}$/.test(String(service._id))
      ? `/contact?service=${service._id}`
      : '/contact';

  const handlePointerMove = (e) => {
    if (shouldReduceMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const articleMotionProps = shouldReduceMotion
    ? {}
    : isDesktop
    ? {
        variants: {
          hidden: { opacity: 0, y: 24, scale: 0.985 },
          visible: {
            opacity: 1,
            y: 0,
            scale: 1,
            transition: { duration: 0.48, ease: EASE_OUT_EXPO },
          },
        },
        whileHover: { y: -5, transition: { duration: 0.22, ease: EASE_OUT_EXPO } },
      }
    : {
        initial: { opacity: 0, y: 28, scale: 0.96 },
        whileInView: { opacity: 1, y: 0, scale: 1 },
        viewport: { once: true, amount: 0.2, margin: '0px 0px -55px 0px' },
        transition: { duration: 0.58, delay: 0.05, ease: EASE_OUT_EXPO },
        whileTap: { scale: 0.99 },
      };

  const topLineMotionProps = shouldReduceMotion
    ? {}
    : {
        initial: { scaleX: 0 },
        whileInView: { scaleX: 1 },
        viewport: { once: true, amount: 0.2, margin: '0px 0px -45px 0px' },
        transition: {
          duration: isDesktop ? 0.55 : 0.68,
          delay: isDesktop ? 0.12 + index * 0.06 : 0.16,
          ease: EASE_OUT_EXPO,
        },
      };

  return (
    <motion.article {...articleMotionProps} className="h-full">
      <div
        ref={cardRef}
        onMouseMove={handlePointerMove}
        className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border p-6 shadow-card transition-all duration-300 hover:shadow-elevated ${visual.cardSurface} ${visual.hoverBorder}`}
      >
        {/* Subtle 60fps cursor-tracking ambient radial highlight (hover only, zero re-renders) */}
        {!shouldReduceMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background: `radial-gradient(320px circle at var(--mx, 50%) var(--my, 0%), ${visual.glowColor}, transparent 70%)`,
            }}
          />
        )}

        {/* Animated top accent hairline */}
        <motion.span
          {...topLineMotionProps}
          className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] origin-left opacity-80 transition-opacity duration-200 group-hover:opacity-100 ${visual.topBar}`}
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-1 flex-col">
          {/* Card Header: Vertical Icon Tile + Number & Vertical Pill */}
          <div className="flex items-start justify-between gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-all duration-300 group-hover:scale-110 group-hover:-rotate-2 ${visual.iconBox}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>

            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors ${visual.pillBadge}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${visual.pillDot}`} aria-hidden="true" />
              <span>{meta.number}</span>
              <span className="opacity-40">/</span>
              <span>{meta.shortLabel}</span>
            </span>
          </div>

          {/* Service Title & Summary */}
          <div className="mt-5">
            <h3 className="font-display text-lg font-bold tracking-tight text-obsidian-900 transition-colors duration-200 group-hover:text-brand-azure dark:text-white dark:group-hover:text-brand-sky">
              <Link to={detailPath} className="focus:outline-none">
                {service.name}
              </Link>
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 lg:min-h-[7.25rem]">
              {summary}
            </p>
          </div>

          {/* Recessed Key Deliverables Panel */}
          {items.length > 0 && (
            <div className={`mt-5 flex-1 rounded-xl border p-3.5 transition-colors duration-200 ${visual.deliverablesBox}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  Key Deliverables
                </p>
                <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                  {areasCount} Areas
                </span>
              </div>
              <ul className="mt-2.5 space-y-2">
                {items.map((item, itemIdx) => (
                  <motion.li
                    key={item}
                    initial={shouldReduceMotion || isDesktop ? false : { opacity: 0, x: -8 }}
                    whileInView={shouldReduceMotion || isDesktop ? undefined : { opacity: 1, x: 0 }}
                    viewport={shouldReduceMotion || isDesktop ? undefined : { once: true, amount: 0.2 }}
                    transition={
                      shouldReduceMotion || isDesktop
                        ? undefined
                        : { duration: 0.38, delay: 0.16 + itemIdx * 0.055, ease: EASE_OUT_EXPO }
                    }
                    className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 transition-transform duration-200 group-hover:translate-x-0.5 dark:text-slate-300"
                  >
                    <Check
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${visual.checkIcon}`}
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </motion.li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Aligned Card Footer Actions */}
        <div className="relative z-10 mt-6 flex items-center justify-between gap-3 border-t border-surface-border pt-4 dark:border-white/10">
          <Link
            to={detailPath}
            className="inline-flex items-center gap-1.5 rounded-md text-xs font-semibold text-brand-navy transition-colors hover:text-brand-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan dark:text-brand-sky dark:hover:text-white"
          >
            <span>Explore Scope</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>

          <Link
            to={contactHref}
            className="rounded-lg border border-surface-border bg-surface-canvas px-3 py-1.5 text-[11px] font-semibold text-obsidian-800 transition-all duration-200 hover:border-brand-navy hover:bg-brand-navy hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan dark:border-white/10 dark:bg-obsidian-950 dark:text-slate-200 dark:hover:border-brand-cyan dark:hover:bg-brand-cyan dark:hover:text-obsidian-950"
          >
            Inquire
          </Link>
        </div>
      </div>
    </motion.article>
  );
}

export function ServiceTabsShowcase({ services = [], loading = false }) {
  const list = (services.length > 0 ? services : FALLBACK_SERVICES).slice(0, 4);
  const isDesktop = useIsDesktopGrid();
  const shouldReduceMotion = useReducedMotion();

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 xl:gap-6">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-[400px] w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  const containerProps =
    isDesktop && !shouldReduceMotion
      ? {
          initial: 'hidden',
          whileInView: 'visible',
          viewport: { once: true, margin: '-40px', amount: 0.12 },
          variants: {
            hidden: {},
            visible: {
              transition: {
                staggerChildren: 0.09,
              },
            },
          },
        }
      : {};

  return (
    <motion.div
      {...containerProps}
      className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 xl:gap-6"
    >
      {list.map((service, idx) => (
        <PracticeAreaCard
          key={service._id || service.slug || idx}
          service={service}
          index={idx}
          isDesktop={isDesktop}
          shouldReduceMotion={shouldReduceMotion}
        />
      ))}
    </motion.div>
  );
}
