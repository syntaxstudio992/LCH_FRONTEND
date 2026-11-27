import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export function LchLogo({
  to = '/',
  variant = 'dark',
  compact = false,
  showTagline = true,
  className = '',
}) {
  const isDark = variant === 'dark';

  const content = (
    <div className={`group inline-flex items-center gap-3 select-none ${className}`}>
      <motion.div
        whileHover={{ scale: 1.06, rotate: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        className="relative flex h-10 w-12 shrink-0 items-center justify-center"
      >
        <svg viewBox="0 0 88 64" className="h-full w-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="lchCyanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#00A8FF" />
            </linearGradient>
          </defs>
          <path
            d="M 22 16 A 24 24 0 0 1 64 14"
            fill="none"
            stroke="url(#lchCyanGrad)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M 62 49 A 24 24 0 0 1 22 48"
            fill="none"
            stroke="url(#lchCyanGrad)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="67" cy="9" r="3" fill="#38BDF8" />
          <circle cx="74" cy="13" r="2.2" fill="#00A8FF" opacity="0.85" />
          <text
            x="10"
            y="43"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="30"
            fill={isDark ? '#FFFFFF' : '#0A1424'}
          >
            L
          </text>
          <text
            x="30"
            y="44"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="32"
            fill="url(#lchCyanGrad)"
          >
            C
          </text>
          <text
            x="52"
            y="43"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="800"
            fontSize="30"
            fill={isDark ? '#FFFFFF' : '#0A1424'}
          >
            H
          </text>
        </svg>
      </motion.div>

      {!compact && (
        <>
          <div className={`h-8 w-px ${isDark ? 'bg-white/25' : 'bg-obsidian-800/15'}`} />
          <div className="flex flex-col leading-tight">
            <span
              className={`font-display text-sm sm:text-base font-bold tracking-tight ${
                isDark ? 'text-white' : 'text-obsidian-900'
              }`}
            >
              Lakshya Corporate Hub
            </span>
            {showTagline && (
              <span
                className={`mt-0.5 text-[10px] font-medium tracking-[0.16em] uppercase ${
                  isDark ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                Connect <span className="text-brand-cyan">•</span> Innovate{' '}
                <span className="text-brand-cyan">•</span> Grow
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );

  if (!to) return content;
  return (
    <Link to={to} className="focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan rounded-lg">
      {content}
    </Link>
  );
}
