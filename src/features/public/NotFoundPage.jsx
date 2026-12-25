import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Home, Mail } from 'lucide-react';
import { SeoHead } from '../../components/seo/SeoHead';
import { Button, Card } from '../../components/ui/Primitives';
import { FadeInUp } from '../../components/motion/MotionPrimitives';

export function NotFoundPage() {
  return (
    <>
      <SeoHead noindex title="Page Not Found | Lakshya Corporate Hub" />
      <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <FadeInUp>
          <Card className="p-8 sm:p-12 text-center">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-brand-cyan dark:text-brand-sky">
              404 • PAGE NOT FOUND
            </span>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-obsidian-900 dark:text-white">
              We couldn&apos;t find that page
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              The URL may have moved or been mistyped. Explore our core service verticals, return to the homepage, or reach out directly to our team.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/">
                <Button size="lg">
                  <Home className="h-4 w-4" />
                  Back to Home
                </Button>
              </Link>
              <Link to="/services">
                <Button variant="secondary" size="lg">
                  <Compass className="h-4 w-4" />
                  Explore Services
                </Button>
              </Link>
              <Link to="/contact">
                <Button variant="ghost" size="lg">
                  <Mail className="h-4 w-4" />
                  Contact LCH
                </Button>
              </Link>
            </div>

            <div className="mt-8 border-t border-surface-border pt-6 dark:border-white/10">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Return to Lakshya Corporate Hub
              </Link>
            </div>
          </Card>
        </FadeInUp>
      </div>
    </>
  );
}
