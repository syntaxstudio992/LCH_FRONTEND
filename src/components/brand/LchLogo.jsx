import { useId } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const SIZE_PRESETS = {
  sm: {
    mark: 'h-7 w-[44px]',
    gap: 'gap-2',
    divider: 'h-7 w-[1.5px]',
    title: 'text-[12.5px]',
    taglineWrap: 'mt-0.5 gap-1',
    taglineRule: 'w-2',
    taglineText: 'text-[6.8px] tracking-[0.09em]',
  },
  md: {
    mark: 'h-6 w-[38px] min-[380px]:h-7 min-[380px]:w-[46px] min-[440px]:h-9 min-[440px]:w-[60px]',
    gap: 'gap-1.5 min-[440px]:gap-2.5',
    divider: 'h-5 min-[380px]:h-6 min-[440px]:h-8 w-[1.5px]',
    title: 'text-[11px] min-[380px]:text-[12.5px] min-[440px]:text-sm sm:text-[15px]',
    taglineWrap: 'hidden min-[350px]:flex mt-0.5 min-[440px]:mt-1 gap-1 min-[440px]:gap-1.5',
    taglineRule: 'w-1.5 min-[440px]:w-2.5',
    taglineText: 'text-[6.5px] min-[380px]:text-[7px] min-[440px]:text-[8.5px] sm:text-[9px] tracking-[0.07em] min-[440px]:tracking-[0.11em]',
  },
  lg: {
    mark: 'h-12 w-[84px]',
    gap: 'gap-3.5',
    divider: 'h-11 w-[2px]',
    title: 'text-lg sm:text-xl',
    taglineWrap: 'mt-1.5 gap-2',
    taglineRule: 'w-5',
    taglineText: 'text-[10.5px] tracking-[0.16em]',
  },
};

export function LchLogo({
  to = '/',
  variant = 'dark',
  size = 'md',
  compact = false,
  showTagline = true,
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const isDark = variant === 'dark';
  const preset = SIZE_PRESETS[size] || SIZE_PRESETS.md;
  const cyanId = `lch-cyan-${uid}`;
  const swooshId = `lch-swoosh-${uid}`;
  const hId = `lch-h-${uid}`;

  const primaryInk = isDark ? '#FFFFFF' : '#0A2540';

  const mark = (
    <motion.div
      whileHover={{ scale: 1.03 }}
      transition={{ duration: 0.18 }}
      className={`relative flex shrink-0 items-center justify-center ${
        compact ? 'h-8 w-[54px]' : preset.mark
      }`}
    >
      <svg viewBox="0 0 120 68" fill="none" className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={cyanId} x1="34" y1="14" x2="66" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id={swooshId} x1="26" y1="6" x2="94" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="50%" stopColor="#7DD3FC" />
            <stop offset="100%" stopColor="#0EA5E9" />
          </linearGradient>
          <linearGradient id={hId} x1="72" y1="18" x2="96" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={primaryInk} />
            <stop offset="48%" stopColor={primaryInk} />
            <stop offset="58%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>

        {/* Upper tapered orbital crescent arching high over C toward H */}
        <path
          d="M 27 29 C 33 10, 62 2, 83 14 C 66 8.5, 40 13, 30 30 Z"
          fill={`url(#${swooshId})`}
        />

        {/* Upper-right signature accents matching brand banner (circle + mini arc) */}
        <circle cx="87.5" cy="11.5" r="3.3" fill="#38BDF8" />
        <path
          d="M 93.2 8.2 C 97 10, 97 13.6, 93.2 15.2 C 95 13, 95 10.4, 93.2 8.2 Z"
          fill="#0EA5E9"
        />

        {/* Lower tapered orbital crescent sweeping beneath C toward right foot of H */}
        <path
          d="M 27 45 C 38 61, 69 65, 92 49 C 70 57, 42 56, 30 43.5 Z"
          fill={`url(#${swooshId})`}
        />

        {/* Bold L aligned smoothly with H cap height and baseline */}
        <path
          d="M 10 21 H 19.8 V 44 H 31.5 V 51.5 H 10 Z"
          fill={primaryInk}
        />

        {/* Tall heroic C nested inside the orbital crescents */}
        <path
          d="M 62.5 22.8 C 58.8 18.8, 53.6 17, 47.8 17.8 C 39.2 19, 34 25.8, 34 34.8 C 34 44.2, 39.6 50.8, 48.2 51.8 C 54 52.5, 59 50.5, 62.6 46.8 L 57.1 40.6 C 54.8 43, 52 44.2, 49.1 43.8 C 44.8 43.2, 42.3 39.6, 42.3 34.8 C 42.3 29.8, 44.9 26.2, 49.3 25.6 C 52.2 25.2, 54.9 26.4, 57.1 28.8 Z"
          fill={`url(#${cyanId})`}
        />

        {/* Heavy geometric H with two-tone horizontal-diagonal cyan split */}
        <path
          d="M 67.5 21 H 77 V 32.4 H 90.5 V 21 H 100 V 51.5 H 90.5 V 39.8 H 77 V 51.5 H 67.5 Z"
          fill={`url(#${hId})`}
        />
      </svg>
    </motion.div>
  );

  const content = (
    <div className={`group inline-flex shrink-0 items-center ${preset.gap} select-none ${className}`}>
      {mark}

      {!compact && (
        <>
          <div className={`${preset.divider} shrink-0 ${isDark ? 'bg-white/80' : 'bg-obsidian-800/25'}`} />
          <div className="flex shrink-0 flex-col leading-none">
            <span
              className={`font-display ${preset.title} font-bold tracking-tight whitespace-nowrap ${
                isDark ? 'text-white' : 'text-obsidian-900'
              }`}
            >
              Lakshya Corporate Hub
            </span>
            {showTagline && (
              <div className={`flex items-center whitespace-nowrap ${preset.taglineWrap}`}>
                <span className={`h-[1.5px] shrink-0 rounded-full bg-brand-cyan/90 ${preset.taglineRule}`} />
                <span
                  className={`${preset.taglineText} font-medium uppercase ${
                    isDark ? 'text-slate-200' : 'text-slate-600'
                  }`}
                >
                  Connect <span className="text-brand-cyan">•</span> Innovate{' '}
                  <span className="text-brand-cyan">•</span> Grow
                </span>
                <span className={`h-[1.5px] shrink-0 rounded-full bg-brand-cyan/90 ${preset.taglineRule}`} />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );

  if (!to) return content;
  return (
    <Link to={to} className="inline-flex shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan rounded-lg">
      {content}
    </Link>
  );
}
