import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Layers,
  MapPin,
  MessageSquarePlus,
  Send,
  Shield,
  Target,
  AlertCircle,
} from 'lucide-react';
import { publicApi, usersApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import {
  BUDGET_RANGES,
  DELIVERY_STEPS,
  ENGAGEMENT_CHECKPOINTS,
  SEGMENTS,
  VERTICALS,
} from '../../utils/constants';
import { formatDate } from '../../utils/formatters';
import { isRenderableMedia, isValidEmail, sanitizeText, validatePhoneNumber } from '../../utils/security';
import { SERVICE_CATALOG_META, STRATEGIC_OBJECTIVES, sortServicesList } from '../../data/serviceCatalogMeta';
import {
  Button,
  Card,
  CodeBadge,
  Input,
  PageHeader,
  PhoneInput,
  Select,
  Skeleton,
  StatusBadge,
  Textarea,
} from '../../components/ui/Primitives';

const PRINCIPLES = [
  { num: '01', title: 'Client-first understanding', desc: 'We begin by listening carefully and documenting what the client actually needs.' },
  { num: '02', title: 'Skilled execution', desc: 'Work is assigned to people with relevant skills, experience and demonstrated capability.' },
  { num: '03', title: 'Clear communication', desc: 'Scope, timelines, responsibilities and updates are discussed openly.' },
  { num: '04', title: 'Responsible commitments', desc: 'We aim to promise only what can be delivered with available resources.' },
  { num: '05', title: 'Quality checks', desc: 'Deliverables are reviewed against agreed requirements before handover.' },
  { num: '06', title: 'Continuous improvement', desc: 'Feedback and project learnings are used to improve processes and service quality.' },
];

export function WorkspaceOverviewPage() {
  const [overview, setOverview] = useState(null);
  const [content, setContent] = useState(null);
  const [industries, setIndustries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);

  useEffect(() => {
    Promise.all([
      publicApi.getOverview().catch(() => null),
      publicApi.getContent().catch(() => null),
      publicApi.getIndustries().catch(() => null),
    ])
      .then(([ovRes, cRes, indRes]) => {
        setOverview(ovRes?.data || null);
        setContent(cRes?.data?.websiteContent || ovRes?.data?.websiteContent || null);
        const indList = indRes?.data?.industries ?? indRes?.data;
        setIndustries(Array.isArray(indList) ? indList : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const services = sortServicesList(overview?.activeServices || overview?.services || []);
  const activeService = services[activeTab] || services[0];
  const processSteps = overview?.process?.length ? overview.process : DELIVERY_STEPS;
  const about = content?.about;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="COMPANY OVERVIEW"
        title={content?.hero?.headline || 'One hub. Multiple business solutions.'}
        description={
          content?.hero?.subheadline ||
          'Lakshya Corporate Hub (LCH) brings HR & Recruitment, IT & Software Development, Digital Marketing, and E-Commerce support under one accountable point of contact.'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/app/explore-services">
              <Button variant="secondary" size="sm">
                <Layers className="h-3.5 w-3.5" /> Explore Services
              </Button>
            </Link>
            <Link to="/app/conversation">
              <Button variant="primary" size="sm">
                <MessageSquarePlus className="h-3.5 w-3.5" /> Start a Conversation
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-surface-border pb-3 dark:border-white/10">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Practice Index
            </span>
            <span className="font-mono text-[11px] text-brand-cyan">
              01 — {String(services.length || 4).padStart(2, '0')}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-lg border border-surface-border bg-surface-canvas p-1 dark:border-white/10 dark:bg-obsidian-950">
            {services.map((srv, idx) => {
              const selected = idx === activeTab;
              return (
                <button
                  key={srv._id || idx}
                  type="button"
                  onClick={() => setActiveTab(idx)}
                  className={`relative flex-1 min-w-[44px] rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                    selected
                      ? 'text-white'
                      : 'text-slate-600 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {selected && (
                    <motion.div
                      layoutId="portalPracticeTab"
                      className="absolute inset-0 rounded-md bg-brand-navy dark:bg-brand-cyan"
                    />
                  )}
                  <span className="relative z-10 font-mono">{String(idx + 1).padStart(2, '0')}</span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <Skeleton className="h-44 w-full" />
          ) : activeService ? (
            <div className="space-y-4">
              <div>
                <Link to={`/app/explore-services/${activeService.slug}`} className="group inline-block">
                  <h2 className="font-display text-lg font-bold text-obsidian-900 group-hover:text-brand-azure dark:text-white dark:group-hover:text-brand-sky transition">
                    {activeService.name}
                  </h2>
                </Link>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeService.description || activeService.shortDescription}
                </p>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2 border-t border-surface-border pt-4 dark:border-white/10">
                {(activeService.deliverables || []).map((d) => (
                  <li key={d} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                    <Check className="h-3.5 w-3.5 shrink-0 text-brand-cyan mt-0.5" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-4 dark:border-white/10">
                <Link
                  to={`/app/explore-services/${activeService.slug}`}
                  className="text-xs font-semibold text-brand-azure dark:text-brand-sky hover:underline"
                >
                  View Full Scope &amp; Areas →
                </Link>
                <Link to={`/app/conversation?service=${activeService._id}`}>
                  <Button size="sm" variant="primary">
                    Request Proposal <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-6">Loading practice areas...</p>
          )}
        </Card>

        <div className="lg:col-span-5 space-y-4">
          <Card className="p-6 border-t-2 border-t-brand-navy dark:border-t-brand-cyan">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Our Purpose</p>
            <p className="mt-2 text-sm text-obsidian-900 dark:text-slate-200 leading-relaxed">
              {about?.purpose || 'Help businesses build capable teams, improve digital systems and strengthen their presence in the market.'}
            </p>
          </Card>
          <Card className="p-6 border-t-2 border-t-brand-cyan">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Our Approach</p>
            <p className="mt-2 text-sm text-obsidian-900 dark:text-slate-200 leading-relaxed">
              {about?.approach || 'Understand the requirement, define the scope, assign the right skills and deliver against agreed timelines.'}
            </p>
          </Card>
          <Card className="p-5 bg-surface-canvas/70 dark:bg-obsidian-950/60">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Market Focus</p>
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-obsidian-900 dark:text-white">
              <MapPin className="h-4 w-4 text-brand-cyan" /> Noida, Greater Noida &amp; Greater Noida West
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Assignments across other locations evaluated based on project requirements.
            </p>
          </Card>
        </div>
      </div>

      <Card className="p-6">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-cyan">
          HOW WE WORK
        </span>
        <h2 className="mt-1 font-display text-lg font-bold text-obsidian-900 dark:text-white">
          From requirement to delivery
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {processSteps.map((s) => (
            <div key={s.step} className="rounded-lg border border-surface-border p-4 dark:border-white/10">
              <span className="font-mono text-xs font-bold text-brand-cyan">{s.step}</span>
              <h3 className="mt-1.5 font-display text-sm font-bold text-obsidian-900 dark:text-white">{s.title}</h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{s.summary || s.description}</p>
            </div>
          ))}
        </div>
      </Card>

      {industries.length > 0 && (
        <Card className="p-6">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-cyan">
            SECTORS WE SERVE
          </span>
          <h2 className="mt-1 font-display text-lg font-bold text-obsidian-900 dark:text-white mb-4">
            Industries &amp; Client Segments
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {industries.map((ind, idx) => (
              <div key={ind.key} className="rounded-lg border border-surface-border p-4 dark:border-white/10">
                <span className="font-mono text-[10px] text-slate-400">0{idx + 1}</span>
                <h3 className="mt-1 font-display text-sm font-bold text-obsidian-900 dark:text-white">{ind.name}</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{ind.supportFocus || ind.focus}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export function WorkspaceServicesPage() {
  const [services, setServices] = useState([]);
  const [vertical, setVertical] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    publicApi
      .getServices(vertical || undefined)
      .then((res) => {
        const list = res.data?.services ?? res.data;
        setServices(sortServicesList(Array.isArray(list) ? list : []));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [vertical]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="SERVICE PORTFOLIO"
        title="Explore LCH Service Verticals"
        description="Review service areas, deliverables, and boundaries inside your workspace before requesting a new proposal."
        actions={
          <Link to="/app/conversation">
            <Button variant="primary" size="sm">
              <MessageSquarePlus className="h-3.5 w-3.5" /> Request Custom Proposal
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setVertical('')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            vertical === ''
              ? 'bg-brand-navy text-white dark:bg-brand-cyan dark:text-obsidian-950'
              : 'bg-white border border-surface-border text-slate-600 hover:bg-surface-muted dark:bg-obsidian-900 dark:border-white/10 dark:text-slate-300'
          }`}
        >
          All Verticals
        </button>
        {Object.values(VERTICALS).map((v) => (
          <button
            key={v.key}
            type="button"
            onClick={() => setVertical(v.key)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              vertical === v.key
                ? 'bg-brand-navy text-white dark:bg-brand-cyan dark:text-obsidian-950'
                : 'bg-white border border-surface-border text-slate-600 hover:bg-surface-muted dark:bg-obsidian-900 dark:border-white/10 dark:text-slate-300'
            }`}
          >
            {v.number} {v.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-48 w-full" />)}
        </div>
      ) : (
        <div className="space-y-6">
          {services.map((s) => {
            const meta = VERTICALS[s.vertical] || VERTICALS.it;
            const rich = SERVICE_CATALOG_META[s.vertical] || SERVICE_CATALOG_META.it;
            return (
              <Card key={s._id} className={`p-6 border-l-4 ${meta.borderAccent}`}>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="max-w-2xl">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-azure dark:text-brand-sky">
                      SERVICE LINE {meta.number} • {meta.label}
                    </span>
                    <Link to={`/app/explore-services/${s.slug}`} className="mt-1.5 flex items-center gap-3 group">
                      {isRenderableMedia(s.image) && (
                        <img src={s.image.url} alt={s.name} className="h-12 w-12 rounded-lg object-cover border border-surface-border" />
                      )}
                      <h2 className="font-display text-xl font-bold text-obsidian-900 group-hover:text-brand-azure dark:text-white dark:group-hover:text-brand-sky transition">
                        {s.name}
                      </h2>
                    </Link>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {s.description || rich.subtitle}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Link to={`/app/explore-services/${s.slug}`}>
                      <Button variant="secondary" size="sm">Full Scope</Button>
                    </Link>
                    <Link to={`/app/conversation?service=${s._id}`}>
                      <Button variant="primary" size="sm">
                        Select &amp; Inquire <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function WorkspaceServiceDetailPage() {
  const { slug } = useParams();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    publicApi
      .getServiceBySlug(slug)
      .then((res) => setService(res.data?.service || res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <Skeleton className="h-64 w-full" />;
  if (!service) {
    return (
      <Card className="p-10 text-center space-y-3">
        <p className="font-display text-lg font-bold text-obsidian-900 dark:text-white">Service not found</p>
        <Link to="/app/explore-services" className="text-xs font-semibold text-brand-cyan hover:underline">
          ← Back to Services
        </Link>
      </Card>
    );
  }

  const meta = VERTICALS[service.vertical] || VERTICALS.it;
  const rich = SERVICE_CATALOG_META[service.vertical] || SERVICE_CATALOG_META.it;

  return (
    <div className="space-y-6">
      <Link to="/app/explore-services" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-obsidian-900 dark:hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Services
      </Link>

      <PageHeader
        badge={`SERVICE LINE ${meta.number} • ${meta.label.toUpperCase()}`}
        title={service.name}
        description={service.description || rich.subtitle}
        actions={
          <Link to={`/app/conversation?service=${service._id}`}>
            <Button variant="primary" size="sm">
              Start a Conversation <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {rich.areas.map((area) => (
              <Card key={area.title} className="p-4">
                <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">{area.title}</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{area.detail}</p>
              </Card>
            ))}
          </div>
          <Card className="p-6">
            <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white mb-4">Deliverables</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {(service.deliverables || []).map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <Check className="h-4 w-4 shrink-0 text-brand-cyan mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-500/20 dark:bg-amber-950/20 space-y-2">
            <div className="flex items-center gap-2 font-display text-sm font-bold text-amber-950 dark:text-amber-200">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" /> Working Principles
            </div>
            <p className="text-xs text-amber-900 dark:text-amber-300 leading-relaxed">
              {service.disclaimer || rich.workingPrinciple}
            </p>
            {service.defaultExclusions?.length > 0 && (
              <ul className="list-disc pl-4 pt-1 text-xs text-amber-900 dark:text-amber-300 space-y-1">
                {service.defaultExclusions.map((ex, idx) => <li key={idx}>{ex}</li>)}
              </ul>
            )}
          </div>
          <Card className="p-5 space-y-2.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Engagement Checkpoints
            </p>
            {ENGAGEMENT_CHECKPOINTS.map((cp, i) => (
              <p key={i} className="text-xs text-slate-600 dark:text-slate-300 flex gap-2">
                <span className="font-mono font-semibold text-brand-cyan">0{i + 1}</span>
                <span>{cp}</span>
              </p>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}

export function WorkspaceAboutPage() {
  const [content, setContent] = useState(null);
  const [company, setCompany] = useState(null);

  useEffect(() => {
    Promise.all([
      publicApi.getOverview().catch(() => null),
      publicApi.getContent().catch(() => null),
    ]).then(([ovRes, cRes]) => {
      setCompany(ovRes?.data?.company || null);
      setContent(cRes?.data?.websiteContent || ovRes?.data?.websiteContent || null);
    });
  }, []);

  const about = content?.about;
  const objectives = about?.objectives?.length ? about.objectives : STRATEGIC_OBJECTIVES;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="ABOUT LCH & OPERATING MODEL"
        title="A practical partner for growing organisations"
        description={`${company?.name || 'Lakshya Corporate Hub (LCH)'} — Founded by ${company?.founderName || 'Lakshya Sharma'} in ${company?.operatingRegion || 'Greater Noida / Noida, Uttar Pradesh'}.`}
        actions={
          <Link to="/app/conversation">
            <Button variant="primary" size="sm">
              <MessageSquarePlus className="h-3.5 w-3.5" /> Start a Conversation
            </Button>
          </Link>
        }
      />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl bg-brand-navy p-6 text-white dark:bg-obsidian-900 dark:border dark:border-white/10">
          <div className="flex items-center gap-2 text-sky-300 font-mono text-xs font-semibold uppercase">
            <Compass className="h-4 w-4" /> Vision
          </div>
          <p className="mt-3 font-display text-lg font-bold leading-snug">
            {about?.vision ||
              'To grow into a trusted corporate-solutions company that helps organisations work smarter, build stronger teams and adapt to a digital-first business environment.'}
          </p>
        </div>
        <Card className="p-6">
          <div className="flex items-center gap-2 text-brand-cyan font-mono text-xs font-semibold uppercase">
            <Target className="h-4 w-4" /> Mission
          </div>
          <p className="mt-3 text-sm text-obsidian-800 dark:text-slate-200 leading-relaxed font-medium">
            {about?.mission ||
              'To understand each client’s needs and deliver practical HR, technology and digital services through skilled people, transparent communication and accountable execution.'}
          </p>
        </Card>
      </div>

      <Card className="p-6">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-cyan mb-3">Our Objectives</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {objectives.map((obj, idx) => (
            <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
              <Check className="h-4 w-4 shrink-0 text-brand-cyan mt-0.5" />
              <span>{obj}</span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PRINCIPLES.map((p) => (
          <Card key={p.title} className="p-5">
            <span className="font-mono text-xs font-semibold text-brand-cyan">{p.num}</span>
            <h3 className="mt-1.5 font-display text-sm font-bold text-obsidian-900 dark:text-white">{p.title}</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{p.desc}</p>
          </Card>
        ))}
      </div>

      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase text-brand-cyan">
          <Shield className="h-4 w-4" /> Capability-Led Team Model
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-surface-border p-4 dark:border-white/10">
            <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">Business &amp; Client Operations</h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Founder-led focus: client acquisition, HR and recruitment coordination, operations, administration and business development.
            </p>
          </div>
          <div className="rounded-lg border border-surface-border p-4 dark:border-white/10">
            <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">Technology &amp; Delivery</h3>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              Technology partner focus: IT requirements, coding, website/software delivery, trial evaluations, and technical coordination.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function WorkspaceConversationPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const preselectedService = searchParams.get('service');
  const [services, setServices] = useState([]);
  const [myInquiries, setMyInquiries] = useState([]);
  const [submittedCode, setSubmittedCode] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    companyName: user?.companyName || '',
    segment: 'startup_sme',
    services: preselectedService ? [preselectedService] : [],
    budgetRange: 'undecided',
    expectedTimeline: '',
    location: [user?.city, user?.state].filter(Boolean).join(', '),
    message: '',
    consent: true,
  });

  const loadInquiries = () => {
    usersApi.getMyInquiries().then((res) => setMyInquiries(res.data?.inquiries || [])).catch(() => {});
  };

  useEffect(() => {
    publicApi
      .getServices()
      .then((res) => {
        const rawSvc = res.data?.services ?? res.data;
        const list = sortServicesList(Array.isArray(rawSvc) ? rawSvc : []);
        setServices(list);
        if (preselectedService && list.length > 0) {
          const matched = list.find((s) => s._id === preselectedService || s.slug === preselectedService);
          if (matched) {
            setForm((prev) =>
              prev.services.includes(matched._id)
                ? prev
                : { ...prev, services: [...prev.services.filter((id) => id !== preselectedService), matched._id].slice(0, 10) }
            );
          }
        }
      })
      .catch(() => {});
    loadInquiries();
  }, [preselectedService]);

  const toggleService = (id) => {
    setForm((prev) => {
      if (prev.services.includes(id)) {
        return { ...prev, services: prev.services.filter((s) => s !== id) };
      }
      if (prev.services.length >= 10) {
        toast.info('Maximum 10 services', 'You can select up to 10 services per inquiry.');
        return prev;
      }
      return { ...prev, services: [...prev.services, id] };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = sanitizeText(form.name, 120);
    const cleanEmail = String(form.email || '').trim().toLowerCase();
    const phoneCheck = validatePhoneNumber(form.phone, { required: true });
    const cleanMessage = sanitizeText(form.message, 2000);

    if (cleanName.length < 2 || !isValidEmail(cleanEmail)) {
      toast.error('Invalid contact details', 'Verify your name and work email address.');
      return;
    }
    if (!phoneCheck.valid) {
      toast.error('Invalid phone number', phoneCheck.error);
      return;
    }
    const cleanPhone = phoneCheck.normalized;
    const validServices = form.services
      .map((id) => {
        const matched = services.find((s) => s._id === id || s.slug === id);
        return matched ? matched._id : id;
      })
      .filter((id) => /^[0-9a-fA-F]{24}$/.test(String(id || '')));

    if (validServices.length === 0) {
      toast.error('Select at least one service', 'Choose one or more LCH service verticals.');
      return;
    }
    if (cleanMessage.length < 10) {
      toast.error('Brief too short', 'Provide at least 10 characters describing your requirement.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await publicApi.submitInquiry({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        companyName: sanitizeText(form.companyName, 180) || undefined,
        segment: form.segment || 'other',
        services: validServices,
        budgetRange: form.budgetRange || 'undecided',
        expectedTimeline: sanitizeText(form.expectedTimeline, 120) || undefined,
        location: sanitizeText(form.location, 150) || undefined,
        message: cleanMessage,
        consent: true,
        source: 'direct',
      });
      setSubmittedCode(res.data?.inquiry?.code || res.data?.code || 'RECEIVED');
      setForm((prev) => ({ ...prev, message: '', expectedTimeline: '' }));
      toast.success('Inquiry submitted', 'We have linked this request to your workspace.');
      loadInquiries();
    } catch (err) {
      toast.error('Submission failed', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="START A CONVERSATION"
        title="Submit Business Requirement"
        description="Scope a new engagement across HR, IT, Digital Marketing, or E-Commerce directly from your workspace."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 p-6">
          {submittedCode ? (
            <div className="py-10 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                <Check className="h-6 w-6" />
              </div>
              <h2 className="font-display text-xl font-bold text-obsidian-900 dark:text-white">Requirement Received</h2>
              {submittedCode !== 'RECEIVED' && (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Reference ID: <span className="font-mono font-semibold text-obsidian-900 dark:text-white">{submittedCode}</span>
                </p>
              )}
              <div className="flex flex-wrap justify-center gap-3">
                <Button variant="secondary" onClick={() => setSubmittedCode(null)}>
                  Submit Another Requirement
                </Button>
                <Link to="/app">
                  <Button variant="primary">Back to Dashboard</Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Full Name *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <Input label="Work Email *" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <PhoneInput label="Phone Number *" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                <Input label="Organisation" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Select label="Industry Segment" value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })}>
                  {SEGMENTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </Select>
                <Select label="Estimated Budget" value={form.budgetRange} onChange={(e) => setForm({ ...form, budgetRange: e.target.value })}>
                  {BUDGET_RANGES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </Select>
                <Input label="Expected Timeline" value={form.expectedTimeline} onChange={(e) => setForm({ ...form, expectedTimeline: e.target.value })} />
              </div>

              <div>
                <label className="block text-xs font-medium text-obsidian-700 dark:text-slate-300 mb-2">
                  Select Service Verticals *
                </label>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {services.map((srv) => {
                    const active = form.services.includes(srv._id);
                    const vMeta = VERTICALS[srv.vertical];
                    return (
                      <button
                        key={srv._id}
                        type="button"
                        onClick={() => toggleService(srv._id)}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                          active
                            ? 'border-brand-cyan bg-brand-cyan/10 text-obsidian-900 dark:text-white'
                            : 'border-surface-border bg-white text-slate-600 hover:bg-surface-muted dark:border-white/10 dark:bg-obsidian-950 dark:text-slate-300'
                        }`}
                      >
                        <div className="min-w-0">
                          {vMeta && (
                            <span className="block font-mono text-[9px] uppercase tracking-wider text-slate-400">
                              {vMeta.number} • {vMeta.shortLabel}
                            </span>
                          )}
                          <span className="block truncate">{srv.name}</span>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0 text-brand-cyan" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Textarea
                label="Requirement Brief *"
                required
                minLength={10}
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />

              <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
                <Send className="h-4 w-4" /> Submit Requirement
              </Button>
            </form>
          )}
        </Card>

        <Card className="lg:col-span-5 p-6 space-y-4 h-fit">
          <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">
            My Submitted Inquiries ({myInquiries.length})
          </h2>
          {myInquiries.length === 0 ? (
            <p className="text-xs text-slate-500">No inquiries submitted under this account yet.</p>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto">
              {myInquiries.map((inq) => (
                <div key={inq._id} className="rounded-lg border border-surface-border p-3.5 text-xs space-y-1.5 dark:border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <CodeBadge code={inq.code} />
                    <StatusBadge status={inq.status} />
                  </div>
                  <p className="text-obsidian-800 dark:text-slate-200 line-clamp-2">{inq.message}</p>
                  <p className="font-mono text-[10px] text-slate-400">{formatDate(inq.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
