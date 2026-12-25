import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Phone } from 'lucide-react';
import { OFFICIAL_CONTACT } from '../../data/companyInfo';

export function MobileQuickCta({ phone }) {
  const location = useLocation();
  if (location.pathname === '/contact') return null;
  const resolvedPhone = phone || OFFICIAL_CONTACT.phone;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 px-3 py-2.5 backdrop-blur-lg lg:hidden dark:border-white/10 dark:bg-obsidian-900/95"
      role="region"
      aria-label="Quick contact actions"
    >
      <div className="mx-auto flex max-w-md items-center gap-2.5">
        <a
          href={`tel:${resolvedPhone}`}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-surface-border bg-surface-canvas px-3 py-2.5 text-xs font-semibold text-obsidian-900 transition hover:border-brand-cyan/50 dark:border-white/15 dark:bg-obsidian-800 dark:text-white"
        >
          <Phone className="h-3.5 w-3.5 text-brand-cyan" />
          Call Now
        </a>
        <Link
          to="/contact"
          className="inline-flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-brand-navy px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-azure dark:bg-brand-cyan dark:text-obsidian-950"
        >
          Start Consultation
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
