import { Globe } from 'lucide-react';
import { OFFICIAL_SOCIAL_CHANNELS } from '../../data/companyInfo';

export function isSafeHttpUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeSocialChannels(channels, fallbackLinks = null) {
  const whatsappDefault = OFFICIAL_SOCIAL_CHANNELS.find((ch) => ch.platform === 'whatsapp');
  const ensureWhatsApp = (list) => {
    if (!whatsappDefault) return list;
    const hasWhatsApp = list.some((ch) => String(ch.platform || '').toLowerCase() === 'whatsapp');
    return hasWhatsApp ? list : [...list, whatsappDefault];
  };

  if (Array.isArray(channels) && channels.length > 0) {
    const filtered = [...channels]
      .filter((ch) => ch && ch.enabled !== false && isSafeHttpUrl(ch.url))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
    return ensureWhatsApp(filtered);
  }

  if (fallbackLinks && typeof fallbackLinks === 'object') {
    const mapped = OFFICIAL_SOCIAL_CHANNELS.map((def, idx) => {
      const overrideUrl = fallbackLinks[def.platform];
      if (overrideUrl === '') return null;
      return {
        ...def,
        url: isSafeHttpUrl(overrideUrl) ? overrideUrl : def.url,
        displayOrder: idx,
      };
    }).filter(Boolean);
    if (mapped.length > 0) return ensureWhatsApp(mapped);
  }

  return OFFICIAL_SOCIAL_CHANNELS.filter((ch) => ch.enabled !== false && isSafeHttpUrl(ch.url));
}

export function SocialPlatformIcon({ platform = 'website', className = 'h-4 w-4' }) {
  const key = String(platform || '').toLowerCase();

  switch (key) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.5v3h2.8v8h3.2z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.61 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.61 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.21 16.16 8.21C14.37 8.21 13.48 9.2 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.54 12 3.54 12 3.54s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81ZM9.54 15.57V8.43L15.82 12l-6.28 3.57Z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.76 14.12c-.24.68-1.39 1.3-1.93 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.59-.36.79-.36.2 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.15.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.12.59.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.44.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.66-.14.27.1 1.71.81 2 .95.29.15.49.22.56.34.07.12.07.69-.17 1.37Z" />
        </svg>
      );
    case 'threads':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M19 12a7 7 0 1 0-2.4 5.3" />
          <path d="M12 8.5c2 0 3.5 1.3 3.5 3.5s-1.3 3.5-3.3 3.5c-1.5 0-2.5-.8-2.5-2s1-2 2.4-2c1.2 0 2.2.6 2.8 1.6" />
        </svg>
      );
    default:
      return <Globe className={className} aria-hidden="true" />;
  }
}

export function SocialLinksGroup({
  channels,
  fallbackLinks,
  variant = 'pill',
  tone = 'light',
  showReference = false,
  className = '',
}) {
  const activeChannels = normalizeSocialChannels(channels, fallbackLinks);
  if (activeChannels.length === 0) return null;

  if (variant === 'compact') {
    return (
      <nav aria-label="Social media channels" className={`flex flex-wrap items-center gap-1.5 ${className}`}>
        {activeChannels.map((ch) => (
          <a
            key={ch._id || `${ch.platform}-${ch.url}`}
            href={ch.url}
            target="_blank"
            rel="noopener noreferrer"
            title={`${ch.label}${ch.handle ? ` (${ch.handle})` : ''}`}
            aria-label={`Follow Lakshya Corporate Hub on ${ch.label}`}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-sky ${
              tone === 'dark'
                ? 'border-white/10 bg-white/[0.03] text-slate-300 hover:-translate-y-0.5 hover:border-brand-sky hover:bg-white/10 hover:text-brand-sky'
                : 'border-slate-200 bg-white text-slate-600 hover:-translate-y-0.5 hover:border-brand-cyan hover:text-brand-azure dark:border-white/10 dark:bg-obsidian-900 dark:text-slate-300 dark:hover:border-brand-sky dark:hover:text-brand-sky'
            }`}
          >
            <SocialPlatformIcon platform={ch.platform} className="h-3.5 w-3.5" />
          </a>
        ))}
      </nav>
    );
  }

  if (variant === 'card') {
    return (
      <div className={`grid gap-2.5 sm:grid-cols-2 ${className}`}>
        {activeChannels.map((ch) => (
          <a
            key={ch._id || `${ch.platform}-${ch.url}`}
            href={ch.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`group flex items-start gap-3 rounded-xl border p-3 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-sky ${
              tone === 'dark'
                ? 'border-white/12 bg-white/[0.04] hover:-translate-y-0.5 hover:border-sky-300/60 hover:bg-white/[0.08]'
                : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-brand-cyan/60 hover:shadow-sm dark:border-white/10 dark:bg-obsidian-900/70 dark:hover:border-brand-sky/50'
            }`}
          >
            <span
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                tone === 'dark'
                  ? 'bg-white/10 text-sky-300 group-hover:bg-brand-cyan group-hover:text-obsidian-950'
                  : 'bg-brand-cyan/10 text-brand-azure group-hover:bg-brand-azure group-hover:text-white dark:bg-white/10 dark:text-brand-sky'
              }`}
            >
              <SocialPlatformIcon platform={ch.platform} className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span
                className={`block text-xs font-semibold ${
                  tone === 'dark' ? 'text-white' : 'text-obsidian-900 dark:text-white'
                }`}
              >
                {ch.label}
              </span>
              {ch.handle ? (
                <span
                  className={`block truncate text-[11px] ${
                    tone === 'dark' ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {ch.handle}
                </span>
              ) : null}
              {showReference && ch.contentReference ? (
                <span
                  className={`mt-0.5 block text-[11px] leading-relaxed ${
                    tone === 'dark' ? 'text-slate-400' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {ch.contentReference}
                </span>
              ) : null}
            </span>
          </a>
        ))}
      </div>
    );
  }

  return (
    <nav aria-label="Social media channels" className={`flex flex-wrap items-center gap-2 ${className}`}>
      {activeChannels.map((ch) => (
        <a
          key={ch._id || `${ch.platform}-${ch.url}`}
          href={ch.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-sky ${
            tone === 'dark'
              ? 'border-white/15 bg-white/[0.03] text-slate-200 hover:-translate-y-0.5 hover:border-sky-300 hover:text-sky-300'
              : 'border-slate-200 bg-white text-obsidian-900 hover:-translate-y-0.5 hover:border-brand-cyan hover:text-brand-azure dark:border-white/10 dark:bg-obsidian-900 dark:text-slate-200 dark:hover:border-brand-sky dark:hover:text-brand-sky'
          }`}
        >
          <SocialPlatformIcon platform={ch.platform} className="h-3.5 w-3.5 text-brand-cyan dark:text-brand-sky" />
          <span>{ch.label}</span>
        </a>
      ))}
    </nav>
  );
}
