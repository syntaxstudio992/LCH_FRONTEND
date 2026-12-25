import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, ChevronRight } from 'lucide-react';
import { SeoHead } from '../../components/seo/SeoHead';
import { Button, Card } from '../../components/ui/Primitives';
import { FadeInUp } from '../../components/motion/MotionPrimitives';
import { INSIGHT_GUIDE_PAGES, getInsightPageJsonLd } from '../../data/localPagesData';
import { NotFoundPage } from './NotFoundPage';

export function InsightGuidePage({ slug: propSlug }) {
  const params = useParams();
  const slug = propSlug || params.slug;
  const guide = INSIGHT_GUIDE_PAGES[slug];

  if (!guide) {
    return <NotFoundPage />;
  }

  const jsonLd = getInsightPageJsonLd(guide);

  return (
    <>
      <SeoHead
        title={guide.seo.title}
        description={guide.seo.description}
        canonical={guide.seo.canonical}
        ogType="article"
        jsonLd={jsonLd}
      />

      <article className="mx-auto max-w-5xl px-4 py-14 sm:py-16 sm:px-6 lg:px-8 space-y-12">
        <FadeInUp className="border-b border-surface-border pb-8 dark:border-white/10">
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            {guide.breadcrumbs.map((crumb, idx) => {
              const isLast = idx === guide.breadcrumbs.length - 1;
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

          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              {guide.eyebrow}
            </span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-500 dark:text-slate-400">{guide.publishedLabel}</span>
          </div>

          <h1 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-obsidian-900 dark:text-white leading-tight">
            {guide.h1}
          </h1>

          <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {guide.intro}
          </p>
        </FadeInUp>

        <FadeInUp>
          <Card className="border-l-4 border-l-brand-cyan bg-surface-muted/60 p-6 sm:p-7 dark:bg-obsidian-900/90">
            <h2 className="font-display text-base sm:text-lg font-bold text-obsidian-900 dark:text-white">
              {guide.directAnswer.heading}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
              {guide.directAnswer.body}
            </p>
          </Card>
        </FadeInUp>

        <section className="space-y-4">
          <FadeInUp>
            <h2 className="font-display text-2xl font-bold text-obsidian-900 dark:text-white">
              {guide.comparisonTable.heading}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {guide.comparisonTable.caption}
            </p>
          </FadeInUp>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-surface-border bg-surface-muted/80 dark:border-white/10 dark:bg-obsidian-800/80">
                    {guide.comparisonTable.columns.map((col) => (
                      <th
                        key={col}
                        scope="col"
                        className="px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-obsidian-900 dark:text-white"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border dark:divide-white/10">
                  {guide.comparisonTable.rows.map((row) => (
                    <tr key={row[0]} className="hover:bg-surface-muted/40 dark:hover:bg-white/[0.02]">
                      {row.map((cell, idx) => (
                        <td
                          key={`${row[0]}-${idx}`}
                          className={`px-4 py-3.5 align-top ${
                            idx === 0
                              ? 'font-semibold text-obsidian-900 dark:text-white'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>

        {guide.sections.map((section) => (
          <section key={section.heading} className="space-y-5">
            <h2 className="font-display text-2xl font-bold text-obsidian-900 dark:text-white">
              {section.heading}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {section.blocks.map((block) => (
                <Card key={block.title} className="p-6">
                  <h3 className="font-display text-base font-bold text-obsidian-900 dark:text-white">
                    {block.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {block.body}
                  </p>
                </Card>
              ))}
            </div>
          </section>
        ))}

        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold text-obsidian-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {guide.faqs.map((faq) => (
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
            Explore Related Services
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {guide.relatedLinks.map((link) => (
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
                  {guide.cta.heading}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-200 leading-relaxed">
                  {guide.cta.body}
                </p>
              </div>
              <Link to="/contact" className="shrink-0">
                <Button
                  size="lg"
                  className="bg-brand-cyan text-obsidian-950 hover:bg-brand-sky dark:bg-brand-cyan dark:text-obsidian-950"
                >
                  {guide.cta.buttonLabel}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </FadeInUp>
      </article>
    </>
  );
}
