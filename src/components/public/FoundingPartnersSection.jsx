import { UserRound } from 'lucide-react';
import { resolveFoundingPartners } from '../../data/companyInfo';
import { isRenderableMedia } from '../../utils/security';
import { FadeInUp, StaggerContainer, StaggerItem } from '../motion/MotionPrimitives';

export function FoundingPartnersSection({
  partners = null,
  id = 'founding-partners',
  compact = false,
  className = '',
}) {
  const items = resolveFoundingPartners(partners);

  return (
    <section id={id} className={`scroll-mt-20 ${className}`}>
      <div className={compact ? '' : 'mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8'}>
        <FadeInUp className="flex flex-col gap-3 border-b border-surface-border pb-7 sm:flex-row sm:items-end sm:justify-between dark:border-white/10">
          <div>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
              LEADERSHIP &amp; FOUNDING TEAM
            </span>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-obsidian-900 dark:text-white">
              Our Founding Partners
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600 dark:text-slate-300">
              The people behind Lakshya Corporate Hub.
            </p>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            04 Core Partners
          </p>
        </FadeInUp>

        <StaggerContainer
          stagger={0.05}
          className="mt-8 grid grid-cols-1 min-[360px]:grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4"
        >
          {items.map((partner) => {
            const hasPhoto = isRenderableMedia(partner.photoUrl);
            const hasName = Boolean(partner.name);
            const hasDesignation = Boolean(partner.designation);

            return (
              <StaggerItem key={partner.id} className="h-full">
                <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-surface-border bg-white shadow-card transition-colors duration-200 hover:border-slate-300 dark:border-white/10 dark:bg-obsidian-900 dark:hover:border-white/20">
                  <div className="relative aspect-[4/4] sm:aspect-[5/6] w-full overflow-hidden border-b border-surface-border bg-surface-muted/70 dark:border-white/10 dark:bg-obsidian-950">
                    {hasPhoto ? (
                      <img
                        src={partner.photoUrl}
                        alt={
                          hasName
                            ? `${partner.name}${hasDesignation ? ` — ${partner.designation}` : ''}`
                            : `Founding Partner ${partner.slotLabel}`
                        }
                        loading="lazy"
                        className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-architectural-grid p-4 text-center">
                        <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full border border-surface-border bg-white text-slate-400 shadow-card dark:border-white/10 dark:bg-obsidian-900 dark:text-slate-500">
                          <UserRound className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={1.5} aria-hidden="true" />
                        </div>
                        <span className="mt-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                          Photo Placeholder
                        </span>
                      </div>
                    )}
                    <span className="absolute left-3 top-3 rounded bg-white/90 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-obsidian-800 backdrop-blur-xs dark:bg-obsidian-900/90 dark:text-slate-200">
                      {partner.slotLabel}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <h3
                        className={`font-display text-sm sm:text-base font-bold leading-snug ${
                          hasName
                            ? 'text-obsidian-900 dark:text-white'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {hasName ? partner.name : `Founding Partner ${partner.slotLabel}`}
                      </h3>
                      <p
                        className={`mt-1 text-xs sm:text-[13px] font-medium leading-relaxed ${
                          hasDesignation
                            ? 'text-brand-azure dark:text-brand-sky'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {hasDesignation ? partner.designation : 'Designation to be updated'}
                      </p>
                    </div>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </div>
    </section>
  );
}
