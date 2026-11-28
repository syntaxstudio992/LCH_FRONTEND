import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, MapPin } from 'lucide-react';
import { publicApi } from '../../services/endpoints';
import { isRenderableMedia } from '../../utils/security';
import { Button, Skeleton } from '../../components/ui/Primitives';
import { DELIVERY_STEPS, ENGAGEMENT_CHECKPOINTS, VERTICALS } from '../../utils/constants';
import { sortServicesList } from '../../data/serviceCatalogMeta';
import {
  EASE_OUT_EXPO,
  FadeInUp,
  StaggerContainer,
  StaggerItem,
} from '../../components/motion/MotionPrimitives';

export function LandingPage() {
  const [overview, setOverview] = useState(null);
  const [content, setContent] = useState(null);
  const [industries, setIndustries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    Promise.all([
      publicApi.getOverview().catch(() => null),
      publicApi.getContent().catch(() => null),
      publicApi.getIndustries().catch(() => null),
    ])
      .then(([ovRes, contentRes, indRes]) => {
        if (ovRes?.data) setOverview(ovRes.data);
        setContent(contentRes?.data?.websiteContent || ovRes?.data?.websiteContent || null);
        const indList = indRes?.data?.industries ?? indRes?.data;
        setIndustries(Array.isArray(indList) ? indList : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const websiteContent = content || overview?.websiteContent;
  const hero = websiteContent?.hero;
  const heroBg = isRenderableMedia(hero?.bannerImage);
  const about = websiteContent?.about;
  const profile = overview?.company || overview?.companyProfile;
  const services = sortServicesList(overview?.activeServices || overview?.services || []);
  const processSteps = overview?.process?.length ? overview.process : DELIVERY_STEPS;
  const faqs = websiteContent?.faqs || [];
  const testimonials = (websiteContent?.testimonials || []).filter(
    (t) => !(t.avatar && t.avatar.sizeBytes != null && Number(t.avatar.sizeBytes) < 256)
  );
  const portfolio = (websiteContent?.portfolio || []).filter(
    (p) => !(p.thumbnail && p.thumbnail.sizeBytes != null && Number(p.thumbnail.sizeBytes) < 256)
  );
  const activeService = services[activeTab] || services[0];

  return (
    <div>
      <section className="border-b border-surface-border bg-white bg-architectural-grid dark:border-white/10 dark:bg-obsidian-950">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-14">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
              className="lg:col-span-7"
            >
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
                {hero?.announcementBanner || (profile?.operatingRegion ? `COMPANY PROFILE | 2026 • ${profile.operatingRegion.toUpperCase()}` : 'COMPANY PROFILE | 2026 • GREATER NOIDA / NOIDA')}
              </p>

              <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-obsidian-900 dark:text-white sm:text-5xl lg:text-[3.35rem] leading-[1.08]">
                {hero?.headline || 'One hub. Multiple business solutions.'}
              </h1>

              <p className="mt-5 max-w-2xl text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
                {hero?.subheadline ||
                  'Lakshya Corporate Hub (LCH) brings HR & Recruitment, IT & Software Development, Digital Marketing, and E-Commerce support under one accountable identity.'}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to={hero?.ctaLink || '/contact'}>
                  <Button variant="primary" size="lg">
                    {hero?.ctaText || hero?.ctaPrimary || 'Start a Conversation'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/services">
                  <Button variant="secondary" size="lg">
                    {hero?.ctaSecondary || 'Explore Service Verticals'}
                  </Button>
                </Link>
              </div>

              <div className="mt-12 grid grid-cols-1 gap-6 border-t border-surface-border pt-7 sm:grid-cols-3 dark:border-white/10">
                <div>
                  <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    Primary Focus
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-obsidian-900 dark:text-slate-200">
                    <MapPin className="h-3.5 w-3.5 text-brand-cyan shrink-0" />
                    Noida & Greater Noida
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    Practice Areas
                  </p>
                  <p className="mt-1 text-sm font-medium text-obsidian-900 dark:text-slate-200">
                    HR • IT • Marketing • E-Commerce
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    Delivery Standard
                  </p>
                  <p className="mt-1 text-sm font-medium text-obsidian-900 dark:text-slate-200">
                    Scoped & Capability-Verified
                  </p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: EASE_OUT_EXPO }}
              className="lg:col-span-5"
            >
              <div className="rounded-xl border border-surface-border bg-surface-canvas p-6 shadow-elevated dark:border-white/10 dark:bg-obsidian-900">
                <div className="flex items-center justify-between border-b border-surface-border pb-3.5 dark:border-white/10">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Practice Index
                  </span>
                  <span className="font-mono text-[11px] text-brand-cyan dark:text-brand-sky">
                    01 — {String(services.length || 4).padStart(2, '0')}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-1 rounded-lg border border-surface-border bg-white p-1 dark:border-white/10 dark:bg-obsidian-950">
                  {services.map((srv, idx) => {
                    const selected = idx === activeTab;
                    const labelCode = String(idx + 1).padStart(2, '0');
                    return (
                      <button
                        key={srv._id || srv.slug || idx}
                        type="button"
                        onClick={() => setActiveTab(idx)}
                        className={`relative flex-1 min-w-[44px] rounded-md px-2 py-2 text-xs font-medium transition-colors ${
                          selected
                            ? 'text-white'
                            : 'text-slate-600 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        {selected && (
                          <motion.div
                            layoutId="overviewPracticeTab"
                            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                            className="absolute inset-0 rounded-md bg-brand-navy dark:bg-brand-cyan"
                          />
                        )}
                        <span className="relative z-10 font-mono">{labelCode}</span>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  {loading ? (
                    <Skeleton className="mt-5 h-48 w-full" />
                  ) : activeService ? (
                    <motion.div
                      key={activeService._id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                      className="mt-5"
                    >
                      <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
                        {activeService.name}
                      </h2>
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {activeService.shortDescription}
                      </p>

                      <ul className="mt-4 space-y-2 border-t border-surface-border pt-4 dark:border-white/10">
                        {(activeService.deliverables || []).slice(0, 4).map((item) => (
                          <li key={item} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                            <Check className="h-3.5 w-3.5 shrink-0 text-brand-cyan mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-5 flex items-center justify-between border-t border-surface-border pt-4 dark:border-white/10">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Defined per engagement
                        </span>
                        <Link
                          to={`/services/${activeService.slug}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-navy hover:text-brand-cyan dark:text-brand-sky"
                        >
                          View Service Scope <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="mt-5 rounded-lg border border-dashed border-surface-border p-6 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
                      <p>Explore our HR, IT, Digital Marketing, and E-Commerce practices.</p>
                      <Link to="/services" className="mt-2 inline-block font-semibold text-brand-cyan hover:underline">
                        Browse Services →
                      </Link>
                    </div>
                  )}
                </AnimatePresence>
                {heroBg && (
                  <img
                    src={hero.bannerImage.url}
                    alt={hero.headline || 'LCH Practice Showcase'}
                    className="mt-4 h-36 w-full rounded-lg object-cover border border-surface-border dark:border-white/10"
                  />
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="border-b border-surface-border bg-surface-muted/60 dark:border-white/10 dark:bg-obsidian-900/50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <FadeInUp className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
                01 / ABOUT LCH
              </span>
              <h2 className="mt-3 font-display text-2xl sm:text-3xl font-bold tracking-tight text-obsidian-900 dark:text-white leading-snug">
                A practical partner for growing organisations.
              </h2>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                One coordinated point of contact across core business-support functions—built around capability-verified delivery and transparent milestones.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-xl border border-surface-border bg-white p-6 border-t-2 border-t-brand-navy dark:border-white/10 dark:border-t-brand-cyan dark:bg-obsidian-900">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Our Purpose
                </p>
                <p className="mt-2.5 text-sm text-obsidian-800 dark:text-slate-200 leading-relaxed">
                  {about?.purpose || profile?.purpose ||
                    'Help businesses build capable teams, improve digital systems and strengthen their presence in the market.'}
                </p>
              </div>
              <div className="rounded-xl border border-surface-border bg-white p-6 border-t-2 border-t-brand-cyan dark:border-white/10 dark:border-t-sky-400 dark:bg-obsidian-900">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Our Approach
                </p>
                <p className="mt-2.5 text-sm text-obsidian-800 dark:text-slate-200 leading-relaxed">
                  {about?.approach || profile?.approach ||
                    'Understand the requirement, define the scope, assign the right skills and deliver against agreed timelines.'}
                </p>
              </div>
            </div>
          </FadeInUp>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <FadeInUp className="mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
              02 / PRACTICE AREAS
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-obsidian-900 dark:text-white">
              Four service verticals
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              Service scope, timelines, commercials and deliverables are defined separately for each client engagement.
            </p>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-navy hover:text-brand-cyan dark:text-brand-sky"
          >
            All Capabilities <ArrowRight className="h-4 w-4" />
          </Link>
        </FadeInUp>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-56 w-full" />
            ))}
          </div>
        ) : (
          <StaggerContainer className="grid gap-6 md:grid-cols-2">
            {services.map((service) => {
              const meta = VERTICALS[service.vertical] || VERTICALS.it;
              return (
                <StaggerItem key={service._id}>
                  <div
                    className={`group flex h-full flex-col justify-between rounded-xl border border-surface-border bg-white p-7 border-l-4 ${meta.borderAccent} shadow-card transition-all duration-200 hover:border-slate-300 hover:shadow-elevated dark:border-white/10 dark:bg-obsidian-900 dark:hover:border-white/20`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-slate-400">
                          {meta.number} / {meta.label.toUpperCase()}
                        </span>
                        <ArrowRight className="h-4 w-4 text-slate-300 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-brand-cyan" />
                      </div>
                      <h3 className="mt-3 font-display text-xl font-bold text-obsidian-900 dark:text-white">
                        {service.name}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {service.shortDescription}
                      </p>

                      {service.deliverables?.length > 0 && (
                        <ul className="mt-5 grid gap-2 sm:grid-cols-2 border-t border-surface-border pt-4 dark:border-white/10">
                          {service.deliverables.slice(0, 4).map((d) => (
                            <li key={d} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                              <Check className="h-3.5 w-3.5 shrink-0 text-brand-cyan mt-0.5" />
                              <span>{d}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="mt-6 flex items-center justify-between pt-4 border-t border-surface-border dark:border-white/10">
                      <span className="text-xs text-slate-400">Verified specialist execution</span>
                      <Link
                        to={`/services/${service.slug}`}
                        className="text-xs font-semibold text-brand-navy hover:text-brand-cyan dark:text-brand-sky"
                      >
                        Explore Scope →
                      </Link>
                    </div>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        )}
      </section>

      <section className="border-y border-surface-border bg-white py-20 dark:border-white/10 dark:bg-obsidian-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeInUp className="mb-10">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
              03 / HOW WE WORK
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-obsidian-900 dark:text-white">
              From requirement to delivery
            </h2>
          </FadeInUp>

          <div className="grid divide-y divide-surface-border rounded-xl border border-surface-border bg-surface-canvas sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4 dark:divide-white/10 dark:border-white/10 dark:bg-obsidian-950">
            {processSteps.map((item, idx) => {
              const selected = idx === activeStep;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`relative p-6 text-left transition-colors ${
                    selected
                      ? 'bg-white dark:bg-obsidian-900'
                      : 'hover:bg-white/70 dark:hover:bg-obsidian-900/60'
                  }`}
                >
                  {selected && (
                    <motion.div
                      layoutId="activeDeliveryStep"
                      transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                      className="absolute inset-x-0 top-0 h-0.5 bg-brand-cyan"
                    />
                  )}
                  <span className="font-mono text-xs font-semibold text-brand-cyan">{item.step}</span>
                  <h3 className="mt-2 font-display text-lg font-bold text-obsidian-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.summary || item.description}
                  </p>
                </button>
              );
            })}
          </div>

          <FadeInUp delay={0.1}>
            <div className="mt-8 rounded-xl bg-brand-navy p-6 sm:p-8 text-white dark:bg-obsidian-800 dark:border dark:border-white/10">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-300">
                Client Engagement Checkpoints
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {ENGAGEMENT_CHECKPOINTS.map((cp, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs text-slate-200 leading-relaxed">
                    <span className="font-mono text-[11px] font-semibold text-sky-300">0{i + 1}</span>
                    <span>{cp}</span>
                  </div>
                ))}
              </div>
            </div>
          </FadeInUp>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <FadeInUp className="mb-10">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
            04 / SECTORS WE SERVE
          </span>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-obsidian-900 dark:text-white">
            Industries & client segments
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Initial market focus: Noida, Greater Noida and Greater Noida West, with assignments evaluated across locations.
          </p>
        </FadeInUp>

        <div className="grid divide-y divide-surface-border rounded-xl border border-surface-border bg-white sm:grid-cols-2 sm:divide-x lg:grid-cols-3 dark:divide-white/10 dark:border-white/10 dark:bg-obsidian-900">
          {industries.map((ind, idx) => (
            <div key={ind.key} className="p-6 transition-colors hover:bg-surface-canvas dark:hover:bg-obsidian-800/50">
              <span className="font-mono text-[11px] text-slate-400">0{idx + 1}</span>
              <h3 className="mt-2 font-display text-base font-bold text-obsidian-900 dark:text-white">
                {ind.name}
              </h3>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {ind.supportFocus || ind.focus}
              </p>
            </div>
          ))}
        </div>
      </section>

      {(portfolio.length > 0 || testimonials.length > 0) && (
        <section className="border-t border-surface-border bg-surface-muted/40 py-20 dark:border-white/10 dark:bg-obsidian-950">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            {portfolio.length > 0 && (
              <div>
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
                  05 / PUBLISHED CASE HIGHLIGHTS
                </span>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-obsidian-900 dark:text-white">
                  Engagement Portfolio
                </h2>
                <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {portfolio.map((item) => (
                    <div
                      key={item._id || item.title}
                      className="rounded-xl border border-surface-border bg-white p-6 shadow-card dark:border-white/10 dark:bg-obsidian-900"
                    >
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-cyan">
                        {(item.vertical || 'lch').toUpperCase()} • {item.clientSegment || 'Enterprise'}
                      </span>
                      <h3 className="mt-2 font-display text-lg font-bold text-obsidian-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.summary}
                      </p>
                      {item.outcomes?.length > 0 && (
                        <ul className="mt-4 space-y-1.5 border-t border-surface-border pt-3 dark:border-white/10">
                          {item.outcomes.map((out, i) => (
                            <li key={i} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                              <Check className="h-3.5 w-3.5 shrink-0 text-brand-cyan mt-0.5" />
                              <span>{out}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {testimonials.length > 0 && (
              <div>
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
                  CLIENT PERSPECTIVES
                </span>
                <div className="mt-4 grid gap-6 md:grid-cols-2">
                  {testimonials.map((t) => (
                    <blockquote
                      key={t._id || t.authorName}
                      className="rounded-xl border border-surface-border bg-white p-6 dark:border-white/10 dark:bg-obsidian-900"
                    >
                      <p className="text-sm text-obsidian-800 dark:text-slate-200 leading-relaxed">
                        “{t.quote}”
                      </p>
                      <footer className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-obsidian-900 dark:text-white">
                          {t.authorName}
                          {t.roleOrCompany ? ` — ${t.roleOrCompany}` : ''}
                        </span>
                        {t.rating && <span className="font-mono text-brand-cyan">{t.rating}/5</span>}
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="border-t border-surface-border bg-white py-20 dark:border-white/10 dark:bg-obsidian-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {faqs.length > 0 && (
            <div className="grid gap-12 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
                  CLARITY & GOVERNANCE
                </span>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-obsidian-900 dark:text-white">
                  Frequently asked questions
                </h2>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {overview?.disclaimers?.general ||
                    'Clear commercial boundaries, verified capability assignment, and structured milestone reporting.'}
                </p>
              </div>

              <div className="lg:col-span-8 divide-y divide-surface-border border-y border-surface-border dark:divide-white/10 dark:border-white/10">
                {faqs.map((faq, idx) => (
                  <div key={faq._id || idx}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                      className="flex w-full items-center justify-between py-5 text-left font-display text-sm sm:text-base font-semibold text-obsidian-900 dark:text-white hover:text-brand-cyan transition-colors"
                    >
                      <span>{faq.question || faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                          openFaq === idx ? 'rotate-180 text-brand-cyan' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {openFaq === idx && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                          className="overflow-hidden"
                        >
                          <p className="pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            {faq.answer || faq.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </div>
          )}

          <FadeInUp delay={0.08}>
            <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-xl border border-surface-border bg-surface-muted/70 p-8 sm:flex-row sm:items-center sm:p-10 dark:border-white/10 dark:bg-obsidian-950">
              <div className="max-w-xl">
                <h3 className="font-display text-2xl font-bold text-obsidian-900 dark:text-white">
                  Let’s build something that works.
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  Share your business requirement and receive a structured proposal with clear scope, exclusions, and payment milestones.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link to="/contact">
                  <Button variant="primary" size="lg">
                    Submit Inquiry <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button variant="secondary" size="lg">
                    Client Registration
                  </Button>
                </Link>
              </div>
            </div>
          </FadeInUp>
        </div>
      </section>
    </div>
  );
}
