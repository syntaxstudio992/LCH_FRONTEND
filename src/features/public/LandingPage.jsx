import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, Pause, Play } from 'lucide-react';
import { publicApi } from '../../services/endpoints';
import { Button } from '../../components/ui/Primitives';
import { DELIVERY_STEPS, ENGAGEMENT_CHECKPOINTS } from '../../utils/constants';
import { sortServicesList } from '../../data/serviceCatalogMeta';
import { stripProfileYear } from '../../data/companyInfo';
import { WhyChooseLchSection } from '../../components/public/WhyChooseLchSection';
import { ServiceTabsShowcase } from '../../components/public/ServiceTabsShowcase';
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
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const [videoPaused, setVideoPaused] = useState(false);
  const heroVideoRef = useRef(null);

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      video.pause();
      setVideoPaused(true);
    }
  }, []);

  const toggleHeroVideo = () => {
    const video = heroVideoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setVideoPaused(false);
    } else {
      video.pause();
      setVideoPaused(true);
    }
  };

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

  return (
    <div>
      <section className="relative overflow-hidden border-b border-obsidian-800 bg-obsidian-950 text-white">
        {/* Full-bleed atmospheric background video */}
        <video
          ref={heroVideoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        >
          <source src="/videos/hero-bg.mp4" type="video/mp4" />
        </video>

        {/* Directional dark corporate scrim for readable contrast across all video frames */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-obsidian-950/90 via-brand-navy/75 to-obsidian-950/55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian-950/85 via-transparent to-obsidian-950/40"
        />

        <div className="hero-viewport-pad relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
            >
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-sky-300">
                {stripProfileYear(hero?.announcementBanner) || 'COMPANY PROFILE'}
              </p>

              <h1 className="mt-4 font-display text-[1.95rem] min-[380px]:text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] leading-[1.08]">
                {hero?.headline || 'One hub. Multiple business solutions.'}
              </h1>

              <p className="mt-5 max-w-2xl text-sm min-[380px]:text-base sm:text-lg text-slate-200 leading-relaxed">
                {hero?.subheadline ||
                  'Lakshya Corporate Hub (LCH) brings HR & Recruitment, IT & Software Development, Digital Marketing, and E-Commerce support under one accountable identity.'}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to={hero?.ctaLink || '/contact'}>
                  <Button
                    variant="primary"
                    size="lg"
                    className="group !bg-brand-cyan hover:!bg-brand-sky !text-white shadow-sm"
                  >
                    {hero?.ctaText || hero?.ctaPrimary || 'Start a Conversation'}
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Button>
                </Link>
                <Link to="/services">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="!border-white/30 !bg-white/10 !text-white hover:!bg-white/20 backdrop-blur-xs"
                  >
                    {hero?.ctaSecondary || 'Explore Service Verticals'}
                  </Button>
                </Link>
              </div>
            </motion.div>
          </div>

          <div className="hero-viewport-meta mt-12 flex flex-col gap-6 border-t border-white/15 pt-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-10">
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Practice Areas
                </p>
                <p className="mt-1 text-sm font-medium text-white">
                  HR • IT • Marketing • E-Commerce
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Delivery Standard
                </p>
                <p className="mt-1 text-sm font-medium text-white">
                  Scoped &amp; Capability-Verified
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleHeroVideo}
              aria-label={videoPaused ? 'Play background video' : 'Pause background video'}
              title={videoPaused ? 'Play background video' : 'Pause background video'}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center self-start sm:self-end rounded-lg border border-white/20 bg-obsidian-950/60 text-white backdrop-blur-xs transition-colors hover:border-sky-300 hover:bg-obsidian-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              {videoPaused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
            </button>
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

      <section id="practice-areas" className="scroll-mt-20 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <FadeInUp className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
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
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-brand-navy hover:text-brand-cyan dark:text-brand-sky"
          >
            All Capabilities <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </FadeInUp>

        <ServiceTabsShowcase services={services} loading={loading} />
      </section>

      <WhyChooseLchSection id="why-choose-lch" />

      <section className="border-b border-surface-border bg-surface-canvas py-20 dark:border-white/10 dark:bg-obsidian-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeInUp className="mb-10">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
              03 / HOW WE WORK
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-obsidian-900 dark:text-white">
              From requirement to delivery
            </h2>
          </FadeInUp>

          <div className="grid gap-px overflow-hidden rounded-xl border border-surface-border bg-surface-border sm:grid-cols-2 lg:grid-cols-4 dark:border-white/10 dark:bg-white/10">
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
                      : 'bg-surface-canvas hover:bg-white/80 dark:bg-obsidian-950 dark:hover:bg-obsidian-900/70'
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

          <AnimatePresence mode="wait">
            {processSteps[activeStep] && (
              <motion.div
                key={processSteps[activeStep].step || activeStep}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-brand-cyan/25 bg-white px-5 py-4 shadow-card dark:border-brand-cyan/30 dark:bg-obsidian-900"
              >
                <div className="flex items-start sm:items-center gap-3">
                  <span className="inline-flex h-7 shrink-0 items-center rounded-md bg-brand-cyan/10 px-2.5 font-mono text-xs font-semibold text-brand-azure dark:text-brand-sky">
                    Stage {processSteps[activeStep].step}
                  </span>
                  <div className="text-xs sm:text-sm text-obsidian-800 dark:text-slate-200">
                    <span className="font-semibold text-obsidian-900 dark:text-white">
                      {processSteps[activeStep].title}:
                    </span>{' '}
                    {processSteps[activeStep].summary || processSteps[activeStep].description}
                  </div>
                </div>
                {ENGAGEMENT_CHECKPOINTS[activeStep] && (
                  <span className="shrink-0 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Checkpoint: {ENGAGEMENT_CHECKPOINTS[activeStep]}
                  </span>
                )}
              </motion.div>
            )}
          </AnimatePresence>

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

      <section id="sectors" className="scroll-mt-20 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <FadeInUp className="mb-10">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
            04 / SECTORS WE SERVE
          </span>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-obsidian-900 dark:text-white">
            Industries & client segments
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Supporting organisations across industries with scoped, capability-verified delivery.
          </p>
        </FadeInUp>

        <StaggerContainer className="grid gap-px overflow-hidden rounded-xl border border-surface-border bg-surface-border sm:grid-cols-2 lg:grid-cols-3 dark:border-white/10 dark:bg-white/10">
          {industries.map((ind, idx) => (
            <StaggerItem key={ind.key} className="h-full bg-white dark:bg-obsidian-900">
              <div className="h-full p-6 transition-colors hover:bg-surface-canvas dark:hover:bg-obsidian-800/50">
                <span className="font-mono text-[11px] text-slate-400">0{idx + 1}</span>
                <h3 className="mt-2 font-display text-base font-bold text-obsidian-900 dark:text-white">
                  {ind.name}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {ind.supportFocus || ind.focus}
                </p>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </section>

      {(portfolio.length > 0 || testimonials.length > 0) && (
        <section id="portfolio" className="scroll-mt-20 border-t border-surface-border bg-surface-muted/40 py-20 dark:border-white/10 dark:bg-obsidian-950">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            {portfolio.length > 0 && (
              <div>
                <FadeInUp>
                  <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
                    05 / PUBLISHED CASE HIGHLIGHTS
                  </span>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-obsidian-900 dark:text-white">
                    Engagement Portfolio
                  </h2>
                </FadeInUp>
                <StaggerContainer className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {portfolio.map((item) => (
                    <StaggerItem key={item._id || item.title} className="h-full">
                      <div className="h-full rounded-xl border border-surface-border bg-white p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-cyan/40 hover:shadow-elevated dark:border-white/10 dark:bg-obsidian-900">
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
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </div>
            )}

            {testimonials.length > 0 && (
              <div>
                <FadeInUp>
                  <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
                    CLIENT PERSPECTIVES
                  </span>
                </FadeInUp>
                <StaggerContainer className="mt-4 grid gap-6 md:grid-cols-2">
                  {testimonials.map((t) => (
                    <StaggerItem key={t._id || t.authorName} className="h-full">
                      <blockquote className="h-full rounded-xl border border-surface-border bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-cyan/40 hover:shadow-card dark:border-white/10 dark:bg-obsidian-900">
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
                    </StaggerItem>
                  ))}
                </StaggerContainer>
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
                  <Button variant="primary" size="lg" className="group">
                    Submit Inquiry <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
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
