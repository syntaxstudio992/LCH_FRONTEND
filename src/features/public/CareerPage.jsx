import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  Compass,
  Layers,
  Layout,
  Lightbulb,
  RefreshCw,
  Send,
  Server,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { careerApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { isSafeHttpUrl, isValidEmail, sanitizeText, validatePhoneNumber } from '../../utils/security';
import { ROUTE_SEO_CONFIG, SITE_NAME, SITE_URL } from '../../data/seoConfig';
import { SeoHead } from '../../components/seo/SeoHead';
import {
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PhoneInput,
  Select,
  Skeleton,
  Textarea,
} from '../../components/ui/Primitives';
import {
  FadeInUp,
  SpotlightCard,
  StaggerContainer,
  StaggerItem,
} from '../../components/motion/MotionPrimitives';

const DOMAIN_META = {
  'full stack developer': {
    icon: Code2,
    tag: 'End-to-End Engineering',
    description:
      'Design and ship complete web applications across modern React interfaces, REST APIs, and MongoDB data models with clear architectural standards.',
  },
  'backend developer': {
    icon: Server,
    tag: 'APIs & Data Systems',
    description:
      'Build reliable, secure server-side services, authentication pipelines, database schemas, and integrations that power client and internal portals.',
  },
  'frontend developer': {
    icon: Layout,
    tag: 'UI & Interactive Craft',
    description:
      'Turn product specifications into fast, accessible, responsive React interfaces with clean component structure and thoughtful motion.',
  },
  freelancer: {
    icon: Sparkles,
    tag: 'Project-Based Collaboration',
    description:
      'Partner with our delivery teams on scoped engineering, design, content, or growth engagements with clearly defined milestones and timelines.',
  },
  other: {
    icon: Layers,
    tag: 'Cross-Functional Roles',
    description:
      'Explore specialized roles across QA, DevOps, product coordination, digital marketing, and operations as new project requirements open.',
  },
};

function getDomainMeta(domainName = '') {
  const key = String(domainName || '').trim().toLowerCase();
  if (DOMAIN_META[key]) return DOMAIN_META[key];
  return {
    icon: Briefcase,
    tag: 'Specialized Role',
    description: `Collaborate with LCH delivery teams on scoped ${domainName || 'specialized'} initiatives, taking ownership of deliverables from planning through handover.`,
  };
}

const CULTURE_PILLARS = [
  {
    num: '01',
    icon: BookOpen,
    title: 'Practical Learning',
    description:
      'Work across real client systems rather than isolated side tasks. Code reviews, architectural discussions, and post-delivery retrospectives help you sharpen your craft continuously.',
  },
  {
    num: '02',
    icon: Lightbulb,
    title: 'Thoughtful Creativity',
    description:
      'We value people who question unnecessary complexity and propose cleaner ways to build interfaces, workflows, and developer tooling.',
  },
  {
    num: '03',
    icon: Users,
    title: 'Accountable Teamwork',
    description:
      'Engineers, project leads, and independent specialists collaborate directly with clear scopes, realistic commitments, and transparent communication.',
  },
  {
    num: '04',
    icon: TrendingUp,
    title: 'Steady Growth & Ownership',
    description:
      'Take direct responsibility for features and client deliverables. Strong execution leads naturally to broader technical scope and leadership.',
  },
];

export function CareerPage() {
  const toast = useToast();
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  const [applyOpen, setApplyOpen] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    domainId: '',
    resumeUrl: '',
    message: '',
  });

  const loadDomains = useCallback(async () => {
    setLoading(true);
    setUnavailable(false);
    try {
      const res = await careerApi.listDomains();
      const list = res?.data?.domains ?? res?.data;
      setDomains(Array.isArray(list) ? list : []);
    } catch {
      setUnavailable(true);
      setDomains([]);
      toast.error('Not available at this moment.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDomains();
  }, [loadDomains]);

  const openDomains = useMemo(
    () => domains.filter((d) => Number(d?.openingCount) > 0),
    [domains]
  );

  const totalOpenings = useMemo(
    () => domains.reduce((sum, d) => sum + Math.max(0, Number(d?.openingCount) || 0), 0),
    [domains]
  );

  const careerSeo = ROUTE_SEO_CONFIG['/career'];
  const careerJsonLd = useMemo(() => {
    const base = Array.isArray(careerSeo.jsonLd) ? careerSeo.jsonLd : [careerSeo.jsonLd];
    if (!openDomains.length) return base;
    const jobSchemas = openDomains.map((domain) => {
      const meta = getDomainMeta(domain.name);
      return {
        '@context': 'https://schema.org',
        '@type': 'JobPosting',
        title: domain.name,
        description: meta.description,
        datePosted: domain.updatedAt ? String(domain.updatedAt).slice(0, 10) : '2026-12-01',
        employmentType: String(domain.name || '').toLowerCase().includes('freelancer')
          ? 'CONTRACTOR'
          : 'FULL_TIME',
        hiringOrganization: {
          '@type': 'Organization',
          name: SITE_NAME,
          sameAs: SITE_URL,
        },
        jobLocationType: 'TELECOMMUTE',
        applicantLocationRequirements: {
          '@type': 'Country',
          name: 'India',
        },
      };
    });
    return [...base, ...jobSchemas];
  }, [openDomains, careerSeo.jsonLd]);

  const handleOpenApply = async (domain) => {
    if (!domain || Number(domain.openingCount) <= 0) return;

    setSelectedDomain(domain);
    setSubmittedApp(null);
    setForm({
      fullName: '',
      email: '',
      phone: '',
      domainId: domain._id,
      resumeUrl: '',
      message: '',
    });
    setApplyOpen(true);

    try {
      const res = await careerApi.getDomain(domain._id);
      const fresh = res?.data?.domain;
      if (fresh) {
        setSelectedDomain(fresh);
        setDomains((prev) => prev.map((d) => (d._id === fresh._id ? fresh : d)));
        if (Number(fresh.openingCount) <= 0) {
          setApplyOpen(false);
          toast.info('Openings updated', `${fresh.name} currently has no openings.`);
        }
      }
    } catch {
      // Non-blocking refresh; keep modal usable if initial domain data is valid
    }
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const cleanName = sanitizeText(form.fullName, 120);
    const cleanEmail = String(form.email || '').trim().toLowerCase();
    const phoneCheck = validatePhoneNumber(form.phone, { required: true });
    const cleanResume = String(form.resumeUrl || '').trim();
    const cleanMessage = sanitizeText(form.message, 2000);
    const targetDomainId = form.domainId || selectedDomain?._id;

    if (cleanName.length < 2) {
      toast.error('Full name required', 'Please enter your full name (at least 2 characters).');
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      toast.error('Invalid email address', 'Please enter a valid email address.');
      return;
    }
    if (!phoneCheck.valid) {
      toast.error('Invalid phone number', phoneCheck.error);
      return;
    }
    if (!targetDomainId) {
      toast.error('Domain required', 'Please select a job domain.');
      return;
    }
    if (cleanResume && !isSafeHttpUrl(cleanResume)) {
      toast.error('Invalid resume URL', 'Resume link must start with http:// or https://.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fullName: cleanName,
        email: cleanEmail,
        phone: phoneCheck.normalized,
        domainId: targetDomainId,
        ...(cleanResume ? { resumeUrl: cleanResume } : {}),
        ...(cleanMessage ? { message: cleanMessage } : {}),
      };
      const res = await careerApi.apply(payload);
      const application = res?.data?.application || {
        fullName: cleanName,
        email: cleanEmail,
        domainName:
          domains.find((d) => d._id === targetDomainId)?.name || selectedDomain?.name || 'Selected Domain',
        status: 'Pending',
      };
      setSubmittedApp(application);
      toast.success('Application submitted', res?.message || 'Job application submitted successfully.');
    } catch (err) {
      const status = err?.response?.status;
      if (!err?.response || status === 404 || status >= 500) {
        toast.error('Not available at this moment.');
      } else {
        toast.error('Submission failed', extractApiError(err, 'Not available at this moment.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <SeoHead
        title={careerSeo.title}
        description={careerSeo.description}
        canonical={careerSeo.canonical}
        ogType={careerSeo.ogType}
        jsonLd={careerJsonLd}
      />
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-obsidian-800 bg-brand-navy bg-architectural-grid text-white dark:bg-obsidian-950">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-cyan/15 blur-3xl"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
          <FadeInUp className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/25 bg-white/5 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-sky-300">
              <Briefcase className="h-3.5 w-3.5 text-brand-cyan" aria-hidden="true" />
              CAREERS AT LAKSHYA CORPORATE HUB
            </span>

            <h1 className="mt-5 font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1]">
              Build reliable work. Grow alongside people who care about craft.
            </h1>

            <p className="mt-5 max-w-2xl text-base sm:text-lg text-slate-200 leading-relaxed">
              At Lakshya Corporate Hub (LCH), developers, problem solvers, and independent specialists come together to deliver software, digital systems, and operational capabilities for growing organisations. We keep teams focused, expectations honest, and ownership real.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#open-roles">
                <Button
                  variant="primary"
                  size="lg"
                  className="group !bg-brand-cyan hover:!bg-brand-sky !text-white shadow-sm"
                >
                  Explore Open Domains{' '}
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Button>
              </a>
              <Link to="/about">
                <Button
                  variant="secondary"
                  size="lg"
                  className="!border-white/25 !bg-white/10 !text-white hover:!bg-white/20"
                >
                  How We Work
                </Button>
              </Link>
            </div>
          </FadeInUp>

          <div className="mt-12 grid gap-6 border-t border-white/15 pt-6 sm:grid-cols-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Active Availability
              </p>
              <p className="mt-1 font-display text-lg font-semibold text-white tabular-nums">
                {loading
                  ? 'Checking openings...'
                  : unavailable
                    ? 'Currently unavailable'
                    : totalOpenings > 0
                      ? `${totalOpenings} ${totalOpenings === 1 ? 'opening' : 'openings'} across ${openDomains.length} ${openDomains.length === 1 ? 'domain' : 'domains'}`
                      : 'Currently no open positions'}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Collaboration Model
              </p>
              <p className="mt-1 text-sm font-medium text-slate-100">
                Full-time roles &amp; scoped freelance partnerships
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Selection Standard
              </p>
              <p className="mt-1 text-sm font-medium text-slate-100">
                Capability-led evaluation with transparent feedback
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Work & Collaborate With Us */}
      <section className="border-b border-surface-border bg-white py-18 dark:border-white/10 dark:bg-obsidian-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeInUp className="max-w-2xl mb-10">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
              01 / WHY WORK WITH US
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-obsidian-900 dark:text-white">
              A work culture built around clarity, learning, and execution
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Whether you join as a core engineer or collaborate on specialized deliverables as a freelancer, you get direct context on why the work matters and room to do it well.
            </p>
          </FadeInUp>

          <StaggerContainer className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CULTURE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <StaggerItem key={pillar.num} className="h-full">
                  <SpotlightCard className="h-full p-6 hover:-translate-y-0.5 hover:border-brand-cyan/40">
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-brand-cyan/25 bg-brand-cyan/10 text-brand-azure dark:text-brand-sky">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-slate-400">
                        {pillar.num}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-obsidian-900 dark:text-white">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {pillar.description}
                    </p>
                  </SpotlightCard>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* Available Job Domains */}
      <section id="open-roles" className="scroll-mt-20 py-18 bg-surface-canvas dark:bg-obsidian-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <FadeInUp className="max-w-2xl">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
                02 / AVAILABLE OPPORTUNITIES
              </span>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-obsidian-900 dark:text-white">
                Explore roles across our engineering &amp; specialist domains
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Openings below reflect live team capacity. Select an open domain to submit your application directly.
              </p>
            </FadeInUp>

            <Button
              variant="secondary"
              size="sm"
              onClick={loadDomains}
              disabled={loading}
              className="self-start sm:self-end shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Openings
            </Button>
          </div>

          {loading ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5].map((n) => (
                <Skeleton key={n} className="h-60 w-full rounded-xl" />
              ))}
            </div>
          ) : unavailable ? (
            <EmptyState
              icon={Compass}
              title="Not available at this moment."
              description="We could not retrieve live career openings right now. Please try refreshing in a moment."
              action={
                <Button variant="secondary" size="sm" onClick={loadDomains}>
                  <RefreshCw className="h-3.5 w-3.5" /> Try Again
                </Button>
              }
            />
          ) : domains.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No job domains published yet"
              description="Check back soon for new engineering and specialist opportunities."
            />
          ) : (
            <StaggerContainer className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {domains.map((domain) => {
                const count = Math.max(0, Number(domain.openingCount) || 0);
                const isOpen = count > 0;
                const meta = getDomainMeta(domain.name);
                const DomainIcon = meta.icon;

                return (
                  <StaggerItem key={domain._id} className="h-full">
                    <Card
                      hoverable={isOpen}
                      className={`h-full p-6 flex flex-col justify-between transition-all duration-200 ${
                        isOpen
                          ? 'border-surface-border hover:border-brand-cyan/50'
                          : 'opacity-90 bg-white/75 dark:bg-obsidian-900/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <span
                            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${
                              isOpen
                                ? 'border-brand-cyan/30 bg-brand-cyan/10 text-brand-azure dark:text-brand-sky'
                                : 'border-surface-border bg-surface-muted text-slate-500 dark:border-white/10 dark:bg-obsidian-800 dark:text-slate-400'
                            }`}
                          >
                            <DomainIcon className="h-5 w-5" aria-hidden="true" />
                          </span>

                          {isOpen ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 tabular-nums">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              {count} {count === 1 ? 'Opening' : 'Openings'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                              Currently No Openings
                            </span>
                          )}
                        </div>

                        <p className="mt-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-cyan dark:text-brand-sky">
                          {meta.tag}
                        </p>
                        <h3 className="mt-1 font-display text-lg font-bold text-obsidian-900 dark:text-white">
                          {domain.name}
                        </h3>
                        <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                          {meta.description}
                        </p>
                      </div>

                      <div className="mt-6 border-t border-surface-border pt-4 flex items-center justify-between gap-3 dark:border-white/10">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {isOpen
                            ? `${count} ${count === 1 ? 'position' : 'positions'} available`
                            : 'Currently No Openings'}
                        </span>
                        <Button
                          variant={isOpen ? 'primary' : 'secondary'}
                          size="sm"
                          disabled={!isOpen}
                          onClick={() => handleOpenApply(domain)}
                          className="group shrink-0"
                        >
                          Apply Now{' '}
                          {isOpen && (
                            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                          )}
                        </Button>
                      </div>
                    </Card>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          )}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="border-t border-surface-border bg-white py-16 dark:border-white/10 dark:bg-obsidian-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeInUp>
            <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-surface-border bg-surface-muted/60 p-8 sm:flex-row sm:items-center sm:p-10 dark:border-white/10 dark:bg-obsidian-950">
              <div className="max-w-xl">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-cyan">
                  JOIN LAKSHYA CORPORATE HUB
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold text-obsidian-900 dark:text-white">
                  Ready to contribute your skills to real delivery?
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Apply directly to any open domain above—or reach out through our contact desk if you want to introduce your background for upcoming projects.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                {openDomains.length > 0 ? (
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => handleOpenApply(openDomains[0])}
                    className="group"
                  >
                    Apply Now{' '}
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Button>
                ) : (
                  <a href="#open-roles">
                    <Button variant="primary" size="lg">
                      View Open Domains
                    </Button>
                  </a>
                )}
                <Link to="/contact">
                  <Button variant="secondary" size="lg">
                    General Inquiry
                  </Button>
                </Link>
              </div>
            </div>
          </FadeInUp>
        </div>
      </section>

      {/* Candidate Application Modal */}
      <Modal
        open={applyOpen}
        onClose={() => {
          if (!submitting) setApplyOpen(false);
        }}
        title={submittedApp ? 'Application Received' : `Apply — ${selectedDomain?.name || 'Career Application'}`}
        subtitle={
          submittedApp
            ? 'Your application has been recorded for review by our team.'
            : 'Fields marked with * are required. Keep your introduction brief and clear.'
        }
        maxWidth="max-w-lg"
      >
        {submittedApp ? (
          <div className="py-4 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-500/30 dark:text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
                Thank you, {submittedApp.fullName}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Your application for{' '}
                <span className="font-semibold text-obsidian-900 dark:text-white">
                  {submittedApp.domainName}
                </span>{' '}
                has been submitted with status{' '}
                <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-300">
                  {submittedApp.status || 'Pending'}
                </span>
                .
              </p>
            </div>
            <div className="pt-2 flex flex-wrap justify-center gap-2.5">
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  setApplyOpen(false);
                  setSubmittedApp(null);
                }}
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleApplySubmit} className="space-y-4">
            <Select
              label="Selected Job Domain *"
              required
              value={form.domainId}
              onChange={(e) => {
                const nextId = e.target.value;
                setForm((prev) => ({ ...prev, domainId: nextId }));
                const matched = domains.find((d) => d._id === nextId);
                if (matched) setSelectedDomain(matched);
              }}
            >
              {openDomains.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.openingCount} {Number(d.openingCount) === 1 ? 'opening' : 'openings'})
                </option>
              ))}
            </Select>

            <Input
              label="Full Name *"
              required
              minLength={2}
              maxLength={120}
              value={form.fullName}
              onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
            />

            <div className="grid gap-3.5 sm:grid-cols-2">
              <Input
                label="Email Address *"
                type="email"
                required
                maxLength={180}
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              />
              <PhoneInput
                label="Phone Number *"
                required
                value={form.phone}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
              />
            </div>

            <Input
              label="Resume URL (Optional)"
              type="url"
              maxLength={500}
              value={form.resumeUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, resumeUrl: e.target.value }))}
            />

            <Textarea
              label="Short Introduction / Message (Optional)"
              rows={3}
              maxLength={2000}
              value={form.message}
              onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
            />

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-surface-border dark:border-white/10">
              <Button
                type="button"
                variant="secondary"
                disabled={submitting}
                onClick={() => setApplyOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={submitting} disabled={submitting}>
                <Send className="h-4 w-4" /> Submit Application
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
