import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { publicApi } from '../../services/endpoints';
import { isSafeHttpUrl } from '../../utils/security';
import { Skeleton, Button } from '../../components/ui/Primitives';
import { VERTICALS } from '../../utils/constants';
import { FadeInUp } from '../../components/motion/MotionPrimitives';

export function ServicesPage() {
  const [services, setServices] = useState([]);
  const [vertical, setVertical] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    publicApi
      .getServices(vertical || undefined)
      .then((res) => setServices(res.data?.services || res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [vertical]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <FadeInUp className="max-w-3xl border-b border-surface-border pb-8 dark:border-white/10">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
          SERVICE PORTFOLIO
        </span>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-obsidian-900 dark:text-white">
          Capability-Gated Business Services
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Service scope, timelines, commercials and deliverables are defined separately for each client engagement. Specialist work is assigned only after capability and availability are verified.
        </p>
      </FadeInUp>

      <div className="mt-8 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setVertical('')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
            vertical === ''
              ? 'bg-brand-navy text-white dark:bg-brand-cyan'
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
                ? 'bg-brand-navy text-white dark:bg-brand-cyan'
                : 'bg-white border border-surface-border text-slate-600 hover:bg-surface-muted dark:bg-obsidian-900 dark:border-white/10 dark:text-slate-300'
            }`}
          >
            {v.number} {v.label}
          </button>
        ))}
      </div>

      <div className="mt-8 space-y-6">
        {loading
          ? [1, 2, 3].map((i) => <Skeleton key={i} className="h-52 w-full" />)
          : services.map((s) => {
              const meta = VERTICALS[s.vertical] || VERTICALS.it;
              return (
                <div
                  key={s._id}
                  className={`rounded-xl border border-surface-border bg-white p-7 border-l-4 ${meta.borderAccent} shadow-card transition-all hover:shadow-elevated dark:border-white/10 dark:bg-obsidian-900`}
                >
                  <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
                    <div className="lg:col-span-5">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {meta.number} • {meta.label}
                      </span>
                      <div className="mt-1.5 flex items-start gap-3">
                        {s.image?.url && isSafeHttpUrl(s.image.url) && (
                          <img
                            src={s.image.url}
                            alt={s.name}
                            className="h-12 w-12 shrink-0 rounded-lg object-cover border border-surface-border dark:border-white/10"
                          />
                        )}
                        <h2 className="font-display text-2xl font-bold text-obsidian-900 dark:text-white">
                          {s.name}
                        </h2>
                      </div>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {s.description || s.shortDescription}
                      </p>
                    </div>

                    <div className="lg:col-span-4">
                      <ul className="space-y-2">
                        {(s.deliverables || []).slice(0, 5).map((d) => (
                          <li key={d} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                            <Check className="h-3.5 w-3.5 shrink-0 text-brand-cyan mt-0.5" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="lg:col-span-3 flex flex-wrap lg:flex-col gap-2.5 lg:items-end">
                      <Link to={`/services/${s.slug}`} className="w-full sm:w-auto">
                        <Button variant="secondary" size="sm" className="w-full">
                          Full Scope & Terms <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                      <Link to={`/contact?service=${s._id}`} className="w-full sm:w-auto">
                        <Button variant="primary" size="sm" className="w-full">
                          Request Proposal
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
      </div>
    </div>
  );
}
