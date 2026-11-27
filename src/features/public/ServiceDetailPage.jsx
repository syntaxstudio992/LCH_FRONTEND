import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, AlertCircle, ArrowRight } from 'lucide-react';
import { publicApi } from '../../services/endpoints';
import { isSafeHttpUrl } from '../../utils/security';
import { Button, Card, Skeleton } from '../../components/ui/Primitives';
import { VERTICALS } from '../../utils/constants';

export function ServiceDetailPage() {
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

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold dark:text-white">Service not found</h1>
        <Link to="/services" className="mt-4 inline-block text-sm font-semibold text-brand-cyan">
          Back to Services
        </Link>
      </div>
    );
  }

  const meta = VERTICALS[service.vertical] || VERTICALS.it;

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <Link
        to="/services"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All Service Verticals
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-8">
          <div className="border-b border-surface-border pb-6 dark:border-white/10">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
              SERVICE LINE {meta.number} • {meta.label}
            </span>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-obsidian-900 dark:text-white">
              {service.name}
            </h1>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {service.description || service.shortDescription}
            </p>
            {service.image?.url && isSafeHttpUrl(service.image.url) && (
              <img
                src={service.image.url}
                alt={service.name}
                className="mt-5 h-56 w-full rounded-xl object-cover border border-surface-border dark:border-white/10"
              />
            )}
          </div>

          <Card className="p-6 sm:p-7">
            <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
              Proposed Service Areas & Deliverables
            </h2>
            <ul className="mt-5 grid gap-3.5 sm:grid-cols-2">
              {(service.deliverables || []).map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                  <Check className="h-4 w-4 shrink-0 text-brand-cyan mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>

          {(service.defaultExclusions?.length > 0 || service.disclaimer) && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-6 dark:border-amber-500/20 dark:bg-amber-950/20">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                <div className="space-y-2 text-sm text-amber-950 dark:text-amber-200">
                  <h3 className="font-display font-bold">Scope Boundaries & Working Principles</h3>
                  {service.disclaimer && <p>{service.disclaimer}</p>}
                  {service.defaultExclusions?.length > 0 && (
                    <ul className="list-disc pl-5 text-xs space-y-1 text-amber-900 dark:text-amber-300">
                      {service.defaultExclusions.map((ex, i) => (
                        <li key={i}>{ex}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-xl border border-surface-border bg-brand-navy p-6 text-white shadow-elevated dark:border-white/10 dark:bg-obsidian-900">
            <p className="font-mono text-[11px] uppercase tracking-wider text-sky-300">
              Engagement Brief
            </p>
            <h3 className="mt-2 font-display text-xl font-bold">Ready to scope this service?</h3>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
              Every assignment begins with a written brief, agreed exclusions, named point of contact, and milestone schedule.
            </p>
            <div className="mt-6 space-y-2.5">
              <Link to={`/contact?service=${service._id}`} className="block">
                <Button variant="secondary" className="w-full bg-white text-brand-navy hover:bg-slate-100">
                  Start a Conversation <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/signup" className="block">
                <Button variant="ghost" className="w-full text-slate-200 hover:bg-white/10 hover:text-white">
                  Register Client Account
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
