import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Cpu,
  Handshake,
  Layers,
  MessageSquareText,
} from 'lucide-react';
import { Button } from '../ui/Primitives';
import { FadeInUp, StaggerContainer, StaggerItem } from '../motion/MotionPrimitives';

const VALUE_PILLARS = [
  {
    num: '01',
    title: 'Client-Focused Solutions',
    highlight: 'Tailored to real goals',
    description:
      'Every engagement starts by documenting your actual business requirements, constraints, and objectives before scope or commercials are proposed.',
    icon: Compass,
  },
  {
    num: '02',
    title: 'Transparent Communication',
    highlight: 'Written scope & exclusions',
    description:
      'You work with a named point of contact, clear commercial boundaries, milestone visibility, and regular progress reviews with no hidden assumptions.',
    icon: MessageSquareText,
  },
  {
    num: '03',
    title: 'Practical & Scalable Technology',
    highlight: 'Built for operational fit',
    description:
      'Websites, web applications, and digital workflows are structured around what your team actually uses today while remaining ready to scale.',
    icon: Cpu,
  },
  {
    num: '04',
    title: 'Quality-Focused Execution',
    highlight: 'Capability-verified talent',
    description:
      'Work is assigned only after relevant skills and capacity are verified, and deliverables are reviewed against agreed criteria before handover.',
    icon: CheckCircle2,
  },
  {
    num: '05',
    title: 'Reliable Project Delivery',
    highlight: 'Four-stage discipline',
    description:
      'Our structured Understand, Plan, Execute, and Review workflow keeps responsibilities, timelines, and approval checkpoints aligned from day one.',
    icon: Layers,
  },
  {
    num: '06',
    title: 'Long-Term Support',
    highlight: 'One accountable hub',
    description:
      'Beyond initial delivery, we provide coordinated maintenance, technical support, and multi-vertical assistance as your organisation grows.',
    icon: Handshake,
  },
];

export function WhyChooseLchSection({ id = 'why-choose-lch', compact = false }) {
  return (
    <section
      id={id}
      className={
        compact
          ? 'scroll-mt-20 rounded-xl border border-surface-border bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-obsidian-900'
          : 'scroll-mt-20 border-y border-surface-border bg-white py-20 dark:border-white/10 dark:bg-obsidian-900'
      }
    >
      <div className={compact ? '' : 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'}>
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start lg:gap-14">
          {/* Left editorial lead */}
          <FadeInUp className="lg:col-span-5 [@media(min-width:1024px)_and_(min-height:700px)]:sticky [@media(min-width:1024px)_and_(min-height:700px)]:top-24">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
              WHY CHOOSE LCH
            </span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-obsidian-900 dark:text-white leading-[1.12]">
              One coordinated partner for{' '}
              <span className="text-brand-cyan dark:text-brand-sky">clear, accountable delivery.</span>
            </h2>
            <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Growing organisations often deal with fragmented vendors across hiring, software, marketing, and online
              operations. Lakshya Corporate Hub brings these connected functions under{' '}
              <strong className="font-semibold text-obsidian-900 dark:text-white">
                one structured point of accountability
              </strong>
              —committed to clear scoping, verified capability, and honest timelines.
            </p>

            <div className="mt-7 border-l-2 border-brand-cyan pl-4">
              <p className="text-xs sm:text-sm font-medium text-obsidian-800 dark:text-slate-200 leading-relaxed">
                We scope what can be delivered responsibly, communicate openly at every checkpoint, and verify every
                output before handover.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/contact">
                <Button variant="primary" size="lg">
                  Discuss Your Requirement <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/about">
                <Button variant="secondary" size="lg">
                  Our Working Model
                </Button>
              </Link>
            </div>
          </FadeInUp>

          {/* Right pillars grid */}
          <StaggerContainer stagger={0.04} className="lg:col-span-7 grid gap-4 sm:grid-cols-2 sm:gap-5">
            {VALUE_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem key={item.num} className="h-full">
                  <div className="flex h-full flex-col justify-between rounded-xl border border-surface-border bg-surface-canvas/70 p-6 transition-colors duration-200 hover:border-brand-cyan/40 hover:bg-white dark:border-white/10 dark:bg-obsidian-950/70 dark:hover:border-brand-sky/30 dark:hover:bg-obsidian-950">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-navy/5 text-brand-azure dark:bg-brand-cyan/15 dark:text-brand-sky">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <span className="font-mono text-xs font-semibold text-slate-400">{item.num}</span>
                      </div>

                      <h3 className="mt-4 font-display text-base sm:text-lg font-bold text-obsidian-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1 font-mono text-[11px] font-medium text-brand-cyan dark:text-brand-sky">
                        {item.highlight}
                      </p>
                      <p className="mt-2.5 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </div>
    </section>
  );
}
