import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Layers, ShieldCheck } from 'lucide-react';
import { publicApi } from '../../services/endpoints';
import { isRenderableMedia } from '../../utils/security';
import { Skeleton, Button } from '../../components/ui/Primitives';
import { ENGAGEMENT_CHECKPOINTS, VERTICALS } from '../../utils/constants';
import { SERVICE_CATALOG_META, sortServicesList } from '../../data/serviceCatalogMeta';
import { FadeInUp } from '../../components/motion/MotionPrimitives';

export function ServicesPage() {
  const [services, setServices] = useState([]);
  const [vertical, setVertical] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    publicApi
      .getServices(vertical || undefined)
      .then((res) => setServices(sortServicesList(res.data?.services || res.data || [])))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [vertical]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:py-18 sm:px-6 lg:px-8">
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
        <button
          type="button"
          onClick={() => setVertical('')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
            vertical === ''
              ? 'bg-brand-navy text-white shadow-sm dark:bg-brand-cyan dark:text-obsidian-950'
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
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              vertical === v.key
                ? 'bg-brand-navy text-white shadow-sm dark:bg-brand-cyan dark:text-obsidian-950'
                : 'bg-white border border-surface-border text-slate-600 hover:bg-surface-muted dark:bg-obsidian-900 dark:border-white/10 dark:text-slate-300'
            }`}
          >
            {v.number} {v.label}
          </button>
        ))}
      </div>

      <div className="mt-8 space-y-8">
        {loading ? (
          [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-64 w-full" />)
        ) : services.length === 0 ? (
          <div className="rounded-xl border border-dashed border-surface-border bg-white p-10 text-center dark:border-white/10 dark:bg-obsidian-900">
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
          </div>
        ) : (
          services.map((s) => {
            const meta = VERTICALS[s.vertical] || VERTICALS.it;
            const rich = SERVICE_CATALOG_META[s.vertical] || SERVICE_CATALOG_META.it;
            const showImage = isRenderableMedia(s.image);

            return (
              <div
                key={s._id}
                className={`rounded-xl border border-surface-border bg-white p-6 sm:p-8 border-l-4 ${meta.borderAccent} shadow-card transition-all hover:shadow-elevated dark:border-white/10 dark:bg-obsidian-900`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 border-b border-surface-border pb-6 dark:border-white/10">
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-azure dark:text-brand-sky">
                        SERVICE LINE {meta.number} • {meta.label}
                      </span>
                    </div>
                    <div className="mt-2 flex items-start gap-3.5">
                      {showImage && (
                        <img
                          src={s.image.url}
                          alt={s.name}
                          className="h-14 w-14 shrink-0 rounded-xl object-cover border border-surface-border dark:border-white/10"
                        />
                      )}
                      <div>
                        <h2 className="font-display text-2xl font-bold text-obsidian-900 dark:text-white">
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
                    </div>
                  </div>

                  <div className="flex flex-wrap lg:flex-col gap-2.5 shrink-0 lg:items-end">
                    <Link to={`/services/${s.slug}`} className="w-full sm:w-auto">
                      <Button variant="secondary" size="sm" className="w-full">
                        Full Scope &amp; Terms <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    <Link to={`/contact?service=${s._id}`} className="w-full sm:w-auto">
                      <Button variant="primary" size="sm" className="w-full">
                        Request Proposal
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-8">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
                      Proposed Service Areas
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {rich.areas.map((area) => (
                        <div
                          key={area.title}
                          className="rounded-lg border border-surface-border bg-surface-canvas/70 p-3.5 dark:border-white/10 dark:bg-obsidian-950/60"
                        >
                          <h3 className="font-display text-xs font-bold text-obsidian-900 dark:text-white">
                            {area.title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            {area.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-4 flex flex-col justify-between rounded-lg border border-surface-border bg-surface-muted/40 p-4 dark:border-white/10 dark:bg-obsidian-950/40">
                    <div>
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                        Key Deliverables
                      </p>
                      <ul className="space-y-2">
                        {(s.deliverables || []).map((d) => (
                          <li key={d} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                            <Check className="h-3.5 w-3.5 shrink-0 text-brand-cyan mt-0.5" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="mt-4 border-t border-surface-border pt-3 text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400 leading-relaxed">
                      <strong className="text-obsidian-800 dark:text-slate-200">Working principle:</strong>{' '}
                      {s.disclaimer || rich.workingPrinciple}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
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
