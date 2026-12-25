import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronRight, MapPin } from 'lucide-react';
import { SeoHead } from '../../components/seo/SeoHead';
import { Button, Card } from '../../components/ui/Primitives';
import { FadeInUp, SpotlightCard, StaggerContainer, StaggerItem } from '../../components/motion/MotionPrimitives';
import { LOCAL_SERVICE_PAGES, getLocalPageJsonLd } from '../../data/localPagesData';
import { NotFoundPage } from './NotFoundPage';

export function LocalServicePage({ slug: propSlug }) {
  const params = useParams();
  const slug = propSlug || params.slug;
  const page = LOCAL_SERVICE_PAGES[slug];

  if (!page) {
    return <NotFoundPage />;
  }

  const jsonLd = getLocalPageJsonLd(page);

  return (
    <>
      <SeoHead
        title={page.seo.title}
        description={page.seo.description}
        canonical={page.seo.canonical}
        jsonLd={jsonLd}
      />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:py-16 sm:px-6 lg:px-8 space-y-14">
        <FadeInUp className="max-w-4xl border-b border-surface-border pb-8 dark:border-white/10">
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            {page.breadcrumbs.map((crumb, idx) => {
              const isLast = idx === page.breadcrumbs.length - 1;
              return (
                <span key={crumb.path} className="inline-flex items-center gap-1.5">
                  {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
                  {isLast ? (
                    <span className="font-medium text-obsidian-900 dark:text-white">{crumb.label}</span>
                  ) : (
                    <Link to={crumb.path} className="hover:text-brand-cyan transition-colors">
                      {crumb.label}
                    </Link>
                  )}
                </span>
              );
            })}
          </nav>

          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
            <MapPin className="h-3.5 w-3.5" />
            <span>{page.eyebrow}</span>
          </div>

          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-obsidian-900 dark:text-white leading-tight">
            {page.h1}
          </h1>

          <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {page.intro}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/contact">
              <Button size="lg">
                {page.cta.buttonLabel}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/services">
              <Button variant="secondary" size="lg">
                View All Verticals
              </Button>
            </Link>
          </div>
        </FadeInUp>

        <FadeInUp>
          <Card className="border-l-4 border-l-brand-cyan bg-surface-muted/60 p-6 sm:p-7 dark:bg-obsidian-900/90">
            <h2 className="font-display text-base sm:text-lg font-bold text-obsidian-900 dark:text-white">
              {page.directAnswer.heading}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
              {page.directAnswer.body}
            </p>
          </Card>
        </FadeInUp>

        {page.sections.map((section) => (
          <section key={section.heading} className="space-y-6">
            <FadeInUp className="max-w-3xl">
              <h2 className="font-display text-2xl font-bold text-obsidian-900 dark:text-white">
                {section.heading}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {section.intro}
              </p>
            </FadeInUp>

            <StaggerContainer className="grid gap-5 md:grid-cols-2">
              {section.items.map((item, idx) => (
                <StaggerItem key={item.title} className="h-full">
                  <SpotlightCard
                    className={`h-full p-6 border-l-2 hover:-translate-y-0.5 ${
                      idx % 2 === 0
                        ? 'border-l-brand-navy dark:border-l-brand-cyan'
                        : 'border-l-brand-cyan dark:border-l-sky-400'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-cyan mt-1" />
                      <div>
                        <h3 className="font-display text-base font-bold text-obsidian-900 dark:text-white">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  </SpotlightCard>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </section>
        ))}

        <section className="space-y-6">
          <FadeInUp>
            <h2 className="font-display text-2xl font-bold text-obsidian-900 dark:text-white">
              Frequently Asked Questions
            </h2>
          </FadeInUp>
          <div className="grid gap-4 md:grid-cols-2">
            {page.faqs.map((faq) => (
              <Card key={faq.question} className="p-6">
                <h3 className="font-display text-base font-bold text-obsidian-900 dark:text-white">
                  {faq.question}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {faq.answer}
                </p>
              </Card>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-obsidian-900 dark:text-white">
            Related Services &amp; Guides
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {page.relatedLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-white px-4 py-2 text-xs font-semibold text-obsidian-900 hover:border-brand-cyan hover:text-brand-cyan dark:border-white/10 dark:bg-obsidian-900 dark:text-slate-200 dark:hover:border-brand-sky dark:hover:text-brand-sky transition-colors"
              >
                <span>{link.label}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ))}
          </div>
        </section>

        <FadeInUp>
          <div className="rounded-2xl bg-brand-navy p-8 sm:p-10 text-white shadow-card dark:bg-obsidian-900 dark:border dark:border-white/10">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl font-bold text-white">
                  {page.cta.heading}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-200 leading-relaxed">
                  {page.cta.body}
                </p>
              </div>
              <Link to="/contact" className="shrink-0">
                <Button
                  size="lg"
                  className="bg-brand-cyan text-obsidian-950 hover:bg-brand-sky dark:bg-brand-cyan dark:text-obsidian-950"
                >
                  {page.cta.buttonLabel}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </FadeInUp>
      </div>
    </>
  );
}
