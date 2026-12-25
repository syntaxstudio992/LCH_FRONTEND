import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Compass, Shield, Target } from 'lucide-react';
import { Card, Button } from '../../components/ui/Primitives';
import { publicApi } from '../../services/endpoints';
import { isRenderableMedia } from '../../utils/security';
import { DELIVERY_STEPS } from '../../utils/constants';
import { STRATEGIC_OBJECTIVES } from '../../data/serviceCatalogMeta';
import { ROUTE_SEO_CONFIG } from '../../data/seoConfig';
import { SeoHead } from '../../components/seo/SeoHead';
import { FadeInUp, SpotlightCard, StaggerContainer, StaggerItem } from '../../components/motion/MotionPrimitives';

const PRINCIPLES = [
  { num: '01', title: 'Client-first understanding', desc: 'We begin by listening carefully and documenting what the client actually needs.' },
  { num: '02', title: 'Skilled execution', desc: 'Work is assigned to people with relevant skills, experience and demonstrated capability.' },
  { num: '03', title: 'Clear communication', desc: 'Scope, timelines, responsibilities and updates are discussed openly.' },
  { num: '04', title: 'Responsible commitments', desc: 'We aim to promise only what can be delivered with available resources.' },
  { num: '05', title: 'Quality checks', desc: 'Deliverables are reviewed against agreed requirements before handover.' },
  { num: '06', title: 'Continuous improvement', desc: 'Feedback and project learnings are used to improve processes and service quality.' },
];

export function AboutPage() {
  const [content, setContent] = useState(null);
  const [company, setCompany] = useState(null);

  useEffect(() => {
    Promise.all([
      publicApi.getOverview().catch(() => null),
      publicApi.getContent().catch(() => null),
    ]).then(([ovRes, contentRes]) => {
      setCompany(ovRes?.data?.company || null);
      setContent(contentRes?.data?.websiteContent || ovRes?.data?.websiteContent || null);
    });
  }, []);

  const about = content?.about;
  const objectives = about?.objectives?.length > 0 ? about.objectives : STRATEGIC_OBJECTIVES;
  const showAboutImg = isRenderableMedia(about?.image);

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-16">
      <SeoHead {...ROUTE_SEO_CONFIG['/about']} />
      <FadeInUp className="grid gap-8 lg:grid-cols-12 lg:items-end border-b border-surface-border pb-10 dark:border-white/10">
        <div className="lg:col-span-8">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
            01 &amp; 02 | ABOUT LCH &amp; DIRECTION
          </span>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-obsidian-900 dark:text-white leading-tight">
            About Lakshya Corporate Hub
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {company?.name || 'LCH – Lakshya Corporate Hub'} is a corporate-solutions hub designed around one coordinated point of contact across HR &amp; Recruitment, IT &amp; Software Development, Digital Marketing, and E-Commerce support, starting with focused scope and scaling with verified domain teams.
          </p>
        </div>

        {showAboutImg && (
          <div className="lg:col-span-4">
            <img
              src={about.image.url}
              alt="Lakshya Corporate Hub Workspace"
              width={400}
              height={176}
              loading="lazy"
              className="h-44 w-full rounded-xl object-cover border border-surface-border dark:border-white/10"
            />
          </div>
        )}
      </FadeInUp>

      <StaggerContainer className="grid gap-6 md:grid-cols-2">
        <StaggerItem className="h-full">
          <div className="h-full rounded-xl bg-brand-navy p-8 text-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated dark:bg-obsidian-900 dark:border dark:border-white/10">
            <div className="flex items-center gap-2 text-sky-300 font-mono text-xs font-semibold uppercase">
              <Compass className="h-4 w-4" /> Vision
            </div>
            <p className="mt-4 font-display text-xl font-bold leading-snug">
              {about?.vision ||
                'To grow into a trusted corporate-solutions company that helps organisations work smarter, build stronger teams and adapt to a digital-first business environment.'}
            </p>
          </div>
        </StaggerItem>
        <StaggerItem className="h-full">
          <SpotlightCard className="h-full p-8 flex flex-col justify-between hover:-translate-y-0.5">
            <div>
              <div className="flex items-center gap-2 text-brand-cyan font-mono text-xs font-semibold uppercase">
                <Target className="h-4 w-4" /> Mission
              </div>
              <p className="mt-4 text-base text-obsidian-800 dark:text-slate-200 leading-relaxed font-medium">
                {about?.mission ||
                  'To understand each client’s needs and deliver practical HR, technology and digital services through skilled people, transparent communication and accountable execution.'}
              </p>
            </div>
            <p className="mt-5 border-t border-surface-border pt-4 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
              <strong className="text-obsidian-800 dark:text-slate-200">Approach:</strong>{' '}
              {about?.approach || 'Understand the requirement, define the scope, assign the right skills and deliver against agreed timelines.'}
            </p>
          </SpotlightCard>
        </StaggerItem>
      </StaggerContainer>

      <FadeInUp>
        <Card className="p-6 sm:p-8">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
            OUR OBJECTIVES
          </span>
          <ul className="mt-4 grid gap-3.5 sm:grid-cols-2">
            {objectives.map((obj, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <Check className="h-4 w-4 shrink-0 text-brand-cyan mt-0.5" />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </Card>
      </FadeInUp>

      <div id="working-principles" className="scroll-mt-20">
        <FadeInUp>
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
            09 | WORKING PRINCIPLES
          </span>
          <h2 className="mt-2 font-display text-2xl font-bold text-obsidian-900 dark:text-white">
            What LCH stands for
          </h2>
        </FadeInUp>
        <StaggerContainer className="mt-6 grid gap-px overflow-hidden rounded-xl border border-surface-border bg-surface-border sm:grid-cols-2 lg:grid-cols-3 dark:border-white/10 dark:bg-white/10">
          {PRINCIPLES.map((p) => (
            <StaggerItem key={p.title} className="h-full bg-white dark:bg-obsidian-900">
              <div className="group h-full p-6 transition-colors hover:bg-surface-canvas dark:hover:bg-obsidian-800/70">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-brand-cyan">{p.num}</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-cyan/40 transition-transform duration-200 group-hover:scale-150 group-hover:bg-brand-cyan" />
                </div>
                <h3 className="mt-2 font-display text-sm font-bold text-obsidian-900 dark:text-white">
                  {p.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{p.desc}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>

      <FadeInUp>
        <Card className="p-6 sm:p-8 bg-surface-muted/60 dark:bg-obsidian-900">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase text-brand-cyan">
            <Shield className="h-4 w-4" /> 10 | CAPABILITY-LED TEAM MODEL
          </div>
          <h2 className="mt-2 font-display text-xl font-bold text-obsidian-900 dark:text-white">
            Structured Delivery &amp; Account Governance
          </h2>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 max-w-3xl">
            LCH operates with dedicated operations and technical delivery leads. Specific services are undertaken only where relevant expertise, ownership, and delivery capacity are in place.
          </p>
          <div className="mt-5 grid gap-6 md:grid-cols-2 text-sm">
            <SpotlightCard className="p-6 hover:-translate-y-0.5 dark:bg-obsidian-950">
              <h3 className="font-display font-bold text-obsidian-900 dark:text-white">Business &amp; Client Operations</h3>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Dedicated focus on client acquisition, HR coordination, operations, administration, and structured account governance.
              </p>
            </SpotlightCard>
            <SpotlightCard className="p-6 hover:-translate-y-0.5 dark:bg-obsidian-950">
              <h3 className="font-display font-bold text-obsidian-900 dark:text-white">Technology &amp; Digital Delivery</h3>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Technical and growth execution: IT requirements, software &amp; web delivery, digital marketing campaigns, e-commerce operations, and quality reviews.
              </p>
            </SpotlightCard>
          </div>
        </Card>
      </FadeInUp>

      <div>
        <FadeInUp>
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
            11 | HOW WE WORK
          </span>
          <div className="mt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-obsidian-900 dark:text-white">
              From requirement to delivery
            </h2>
            <div className="flex gap-2.5">
              <Link to="/services">
                <Button variant="secondary" size="sm">Explore Services</Button>
              </Link>
              <Link to="/contact">
                <Button variant="primary" size="sm" className="group">
                  Start a Conversation <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Button>
              </Link>
            </div>
          </div>
        </FadeInUp>
        <StaggerContainer className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DELIVERY_STEPS.map((st) => (
            <StaggerItem key={st.step} className="h-full">
              <SpotlightCard className="h-full p-5 hover:-translate-y-0.5">
                <span className="font-mono text-xs font-bold text-brand-cyan">{st.step}</span>
                <h3 className="mt-2 font-display text-base font-bold text-obsidian-900 dark:text-white">{st.title}</h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{st.description}</p>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </div>
  );
}
