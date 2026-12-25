import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, AlertCircle, ArrowRight } from 'lucide-react';
import { publicApi } from '../../services/endpoints';
import { isRenderableMedia } from '../../utils/security';
import { Button, Card, Skeleton } from '../../components/ui/Primitives';
import { ENGAGEMENT_CHECKPOINTS, VERTICALS } from '../../utils/constants';
import { SERVICE_CATALOG_META } from '../../data/serviceCatalogMeta';
import { ROUTE_SEO_CONFIG, SITE_NAME, SITE_URL } from '../../data/seoConfig';
import { SeoHead } from '../../components/seo/SeoHead';
import { FALLBACK_SERVICES } from './ServicesPage';
import { FadeInUp, SpotlightCard, StaggerContainer, StaggerItem } from '../../components/motion/MotionPrimitives';

export function ServiceDetailPage() {
  const { slug } = useParams();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const fallbackMatch = FALLBACK_SERVICES.find((s) => s.slug === slug) || null;
    publicApi
      .getServiceBySlug(slug)
      .then((res) => {
        const fetched = res.data?.service || res.data;
        setService(fetched || fallbackMatch);
      })
      .catch(() => {
        setService(fallbackMatch);
      })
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
  const rich = SERVICE_CATALOG_META[service.vertical] || SERVICE_CATALOG_META.it;
  const showImage = isRenderableMedia(service.image);
  const routePath = `/services/${service.slug || slug}`;
  const presetSeo = ROUTE_SEO_CONFIG[routePath];
  const seoProps = presetSeo || {
    title: `${service.name} | ${SITE_NAME}`,
    description: service.shortDescription || service.description || rich.subtitle,
    canonical: `${SITE_URL}${routePath}`,
    ogType: 'website',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: service.name,
        description: service.description || service.shortDescription || rich.subtitle,
        url: `${SITE_URL}${routePath}`,
        serviceType: meta.label,
        provider: {
          '@type': 'Organization',
          '@id': `${SITE_URL}/#organization`,
          name: SITE_NAME,
          url: SITE_URL,
        },
        areaServed: 'India',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Services', item: `${SITE_URL}/services` },
          { '@type': 'ListItem', position: 3, name: service.name, item: `${SITE_URL}${routePath}` },
        ],
      },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <SeoHead {...seoProps} />
      <Link
        to="/services"
        className="group inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" /> All Service Verticals
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-8">
          <FadeInUp className="border-b border-surface-border pb-6 dark:border-white/10">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
              SERVICE LINE {meta.number} • {meta.label}
            </span>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-obsidian-900 dark:text-white">
              {service.name}
            </h1>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {service.description || rich.subtitle}
            </p>
            {service.shortDescription && (
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {service.shortDescription}
              </p>
            )}
            {showImage && (
              <div className="mt-5 aspect-video overflow-hidden rounded-xl border border-surface-border bg-surface-canvas dark:border-white/10 dark:bg-obsidian-950/60">
                <img
                  src={service.image.url}
                  alt={service.name}
                  width={1200}
                  height={675}
                  loading="lazy"
                  className="mx-auto block h-full w-full object-contain"
                />
              </div>
            )}
          </FadeInUp>

          <div>
            <FadeInUp>
              <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
                Proposed Service Areas
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {rich.scopeNote}
              </p>
            </FadeInUp>
            <StaggerContainer className="mt-4 grid gap-4 sm:grid-cols-2">
              {rich.areas.map((area, idx) => (
                <StaggerItem key={area.title} className="h-full">
                  <SpotlightCard className={`h-full p-4 border-l-2 hover:-translate-y-0.5 ${idx % 2 === 0 ? 'border-l-brand-navy dark:border-l-brand-cyan' : 'border-l-brand-cyan dark:border-l-sky-400'}`}>
                    <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">
                      {area.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {area.detail}
                    </p>
                  </SpotlightCard>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>

          <FadeInUp>
            <Card className="p-6 sm:p-7">
              <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
                Deliverables &amp; Engagement Outputs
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
          </FadeInUp>

          <FadeInUp delay={0.05}>
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-6 dark:border-amber-500/20 dark:bg-amber-950/20">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                <div className="space-y-2 text-sm text-amber-950 dark:text-amber-200">
                  <h3 className="font-display font-bold">Scope Boundaries &amp; Working Principles</h3>
                  <p className="text-xs leading-relaxed">
                    {service.disclaimer || rich.workingPrinciple}
                  </p>
                  {service.defaultExclusions?.length > 0 && (
                    <div className="pt-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300 mb-1">
                        Standard Exclusions (Unless Explicitly Scoped)
                      </p>
                      <ul className="list-disc pl-5 text-xs space-y-1 text-amber-900 dark:text-amber-300">
                        {service.defaultExclusions.map((ex, i) => (
                          <li key={i}>{ex}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </FadeInUp>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <FadeInUp delay={0.06} className="[@media(min-width:1024px)_and_(min-height:700px)]:sticky [@media(min-width:1024px)_and_(min-height:700px)]:top-24 space-y-5">
            <div className="rounded-xl border border-surface-border bg-brand-navy p-6 text-white shadow-elevated dark:border-white/10 dark:bg-obsidian-900">
              <p className="font-mono text-[11px] uppercase tracking-wider text-sky-300">
                Engagement Brief
              </p>
              <h2 className="mt-2 font-display text-xl font-bold">Ready to scope this service?</h2>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                Every assignment begins with a written brief, agreed exclusions, named point of contact, and milestone schedule.
              </p>
              <div className="mt-6 space-y-2.5">
                <Link
                  to={`/contact?service=${service._id}`}
                  className="group inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-brand-navy shadow-sm transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                >
                  Start a Conversation <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-white/20 bg-white/5 px-4 text-sm font-medium text-white transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                >
                  Register Client Account
                </Link>
              </div>
            </div>

            <Card className="p-5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Standard Checkpoints
              </p>
              <ul className="mt-3 space-y-2.5">
                {ENGAGEMENT_CHECKPOINTS.map((cp, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <span className="font-mono text-[10px] font-bold text-brand-cyan mt-0.5">0{i + 1}</span>
                    <span>{cp}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </FadeInUp>
        </div>
      </div>
    </div>
  );
}
