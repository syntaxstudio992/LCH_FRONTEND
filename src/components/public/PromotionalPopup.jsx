import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  Gift,
  Globe,
  Megaphone,
  Percent,
  Phone,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { LchLogo } from '../brand/LchLogo';
import { publicApi } from '../../services/endpoints';
import { isSafeHttpUrl } from '../../utils/security';

export const PROMO_STORAGE_KEY = 'lch_promo_seen_v1';
export const PROMO_SESSION_KEY = 'lch_promo_session_v1';

const ICON_MAP = {
  users: Users,
  code: Code2,
  megaphone: Megaphone,
  'shopping-cart': ShoppingCart,
  cart: ShoppingCart,
  sparkles: Sparkles,
  gift: Gift,
  award: Award,
  briefcase: Briefcase,
  globe: Globe,
  shield: ShieldCheck,
  zap: Zap,
  percent: Percent,
  star: Star,
  tag: Tag,
  check: CheckCircle2,
  phone: Phone,
  clock: Clock,
};

export function isSafePromoUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return true;
  }
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('tel:') || lower.startsWith('mailto:')) {
    return trimmed.length > 4 && !/[\u0000-\u001F\u007F]/.test(trimmed);
  }
  return isSafeHttpUrl(trimmed);
}

function readSeenStore() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PROMO_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeSeenStore(store) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROMO_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

function readSessionSeen() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(PROMO_SESSION_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function markSessionSeen(campaignId) {
  if (typeof window === 'undefined' || !campaignId) return;
  try {
    const list = readSessionSeen();
    if (!list.includes(campaignId)) {
      window.sessionStorage.setItem(PROMO_SESSION_KEY, JSON.stringify([...list, campaignId]));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function markCampaignSeen(campaignId, action = 'viewed') {
  if (!campaignId) return;
  const store = readSeenStore();
  const prev = store[campaignId] || {};
  const now = Date.now();
  store[campaignId] = {
    ...prev,
    seenAt: prev.seenAt || now,
    lastSeenAt: now,
    count: Number(prev.count || 0) + 1,
    ...(action === 'dismiss' ? { dismissedAt: now } : {}),
    ...(action === 'click' ? { clickedAt: now } : {}),
  };
  writeSeenStore(store);
  markSessionSeen(campaignId);
}

function getExcludedCampaignIds() {
  const store = readSeenStore();
  const sessionIds = readSessionSeen();
  const ids = new Set([...Object.keys(store), ...sessionIds]);
  return Array.from(ids).filter(Boolean);
}

function shouldShowCampaign(campaign) {
  if (!campaign || !campaign._id) return false;
  const id = String(campaign._id);
  const frequency = campaign.displayFrequency || 'once_per_campaign';
  const store = readSeenStore();
  const record = store[id];

  if (frequency === 'once_per_session') {
    return !readSessionSeen().includes(id);
  }
  if (frequency === 'cooldown_days') {
    if (!record?.lastSeenAt && !record?.seenAt) return true;
    const days = Math.max(1, Number(campaign.cooldownDays || 7));
    const elapsed = Date.now() - Number(record.lastSeenAt || record.seenAt);
    return elapsed >= days * 86400000;
  }
  // Default: once_per_campaign
  return !record;
}

function formatDiscountBadge(campaign) {
  if (campaign?.discountLabel && String(campaign.discountLabel).trim()) {
    return String(campaign.discountLabel).trim();
  }
  const type = campaign?.discountType || 'none';
  const val = Number(campaign?.discountValue || 0);
  if (type === 'percentage' && val > 0) return `Up to ${val}% OFF`;
  if (type === 'fixed' && val > 0) return `Save ₹${val.toLocaleString('en-IN')}`;
  return '';
}

function getFontClass(fontFamily) {
  if (fontFamily === 'serif') return 'font-serif';
  if (fontFamily === 'sans') return 'font-sans';
  return 'font-display';
}

function renderHeadline(title, highlightText, accentColor) {
  const cleanTitle = String(title || '').trim();
  const cleanHighlight = String(highlightText || '').trim();

  if (!cleanHighlight) return cleanTitle;
  if (!cleanTitle) {
    return <span style={{ color: accentColor }}>{cleanHighlight}</span>;
  }

  const lowerTitle = cleanTitle.toLowerCase();
  const lowerHighlight = cleanHighlight.toLowerCase();
  const idx = lowerTitle.indexOf(lowerHighlight);

  if (idx !== -1) {
    const before = cleanTitle.slice(0, idx);
    const match = cleanTitle.slice(idx, idx + cleanHighlight.length);
    const after = cleanTitle.slice(idx + cleanHighlight.length);
    return (
      <>
        {before}
        <span style={{ color: accentColor }} className="italic">
          {match}
        </span>
        {after}
      </>
    );
  }

  return (
    <>
      <span style={{ color: accentColor }} className="italic">
        {cleanHighlight}
      </span>{' '}
      {cleanTitle}
    </>
  );
}

function OfferIcon({ name, accentColor }) {
  const key = String(name || 'sparkles').toLowerCase().trim();
  const Icon = ICON_MAP[key] || Sparkles;
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-transform duration-200 group-hover/offer:scale-105"
      style={{
        borderColor: accentColor,
        backgroundColor: `${accentColor}1A`,
        color: accentColor,
      }}
      aria-hidden="true"
    >
      <Icon className="h-4 w-4" />
    </span>
  );
}

function PromoCtaButton({
  text,
  url,
  variant = 'primary',
  theme,
  onCtaClick,
  isPreview,
}) {
  if (!text || !String(text).trim()) return null;
  const safe = isSafePromoUrl(url);
  const href = safe ? String(url).trim() : '#';
  const isTel = href.toLowerCase().startsWith('tel:');
  const isExternal = /^https?:\/\//i.test(href);

  const style =
    variant === 'primary'
      ? {
          backgroundColor: theme.buttonBgColor,
          color: theme.buttonTextColor,
          boxShadow: `0 10px 24px -6px ${theme.buttonBgColor}66`,
        }
      : {
          borderColor: theme.accentColor,
          color: theme.textColor,
          backgroundColor: 'rgba(255,255,255,0.06)',
        };

  const baseClass =
    variant === 'primary'
      ? 'inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold tracking-tight transition-all duration-150 hover:brightness-110 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80'
      : 'inline-flex items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold tracking-tight transition-all duration-150 hover:bg-white/10 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80';

  const handleClick = (e) => {
    if (isPreview || !safe) {
      e.preventDefault();
    }
    onCtaClick?.(href, variant);
  };

  return (
    <a
      href={href}
      onClick={handleClick}
      target={!isPreview && isExternal ? '_blank' : undefined}
      rel={!isPreview && isExternal ? 'noopener noreferrer' : undefined}
      style={style}
      className={baseClass}
    >
      {isTel && <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />}
      <span>{text}</span>
      {variant === 'primary' && !isTel && <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
    </a>
  );
}

/**
 * Reusable presentational promotion card.
 * Used inside the native <dialog> popup AND as a live preview in AdminPromotionsPage.
 */
export function PromotionalPopupCard({
  campaign,
  onClose,
  onCtaClick,
  isPreview = false,
  headingId,
}) {
  const rawTheme = campaign?.theme || {};
  const theme = {
    backgroundColor: rawTheme.backgroundColor || '#071A36',
    secondaryBgColor: rawTheme.secondaryBgColor || '#0E2F5C',
    textColor: rawTheme.textColor || '#FFFFFF',
    accentColor: rawTheme.accentColor || '#F5C451',
    buttonBgColor: rawTheme.buttonBgColor || '#16A34A',
    buttonTextColor: rawTheme.buttonTextColor || '#FFFFFF',
    borderColor: rawTheme.borderColor || '#D4AF37',
    fontFamily: rawTheme.fontFamily || 'display',
    layoutAlignment: rawTheme.layoutAlignment || 'center',
    overlayOpacity:
      rawTheme.overlayOpacity != null ? Math.min(1, Math.max(0, Number(rawTheme.overlayOpacity))) : 0.62,
  };

  const template = campaign?.template || 'festive_spotlight';
  const bannerUrl =
    campaign?.bannerImage?.url && isSafeHttpUrl(campaign.bannerImage.url)
      ? campaign.bannerImage.url
      : null;
  const discountBadge = formatDiscountBadge(campaign);
  const offerItems = Array.isArray(campaign?.offerItems) ? campaign.offerItems : [];
  const alignCenter = theme.layoutAlignment !== 'left';
  const fontClass = getFontClass(theme.fontFamily);

  const closeButton = onClose ? (
    <button
      type="button"
      onClick={onClose}
      aria-label="Close promotion"
      className="absolute right-3 top-3 z-30 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/35 text-white/90 backdrop-blur-sm transition hover:bg-black/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <X className="h-4 w-4" />
    </button>
  ) : null;

  const urgencyRibbon = campaign?.urgencyText ? (
    <div className="relative mx-auto flex max-w-md items-center justify-center">
      <div
        className="w-full rounded-sm px-4 py-1.5 text-center text-xs sm:text-sm font-bold tracking-wide shadow-md"
        style={{
          background: `linear-gradient(90deg, ${theme.accentColor}22 0%, ${theme.accentColor} 18%, ${theme.accentColor} 82%, ${theme.accentColor}22 100%)`,
          color: '#0A192F',
        }}
      >
        {campaign.urgencyText}
      </div>
    </div>
  ) : null;

  const validityRow = campaign?.validityLabel ? (
    <p
      className={`inline-flex items-center gap-1.5 text-xs font-medium opacity-90 ${
        alignCenter ? 'justify-center' : 'justify-start'
      }`}
      style={{ color: theme.textColor }}
    >
      <Calendar className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentColor }} aria-hidden="true" />
      <span>{campaign.validityLabel}</span>
    </p>
  ) : null;

  const ctaRow = (campaign?.ctaText || campaign?.secondaryCtaText) ? (
    <div
      className={`flex flex-wrap items-center gap-2.5 pt-1 ${
        alignCenter ? 'justify-center' : 'justify-start'
      }`}
    >
      <PromoCtaButton
        text={campaign?.ctaText}
        url={campaign?.ctaUrl}
        variant="primary"
        theme={theme}
        onCtaClick={onCtaClick}
        isPreview={isPreview}
      />
      <PromoCtaButton
        text={campaign?.secondaryCtaText}
        url={campaign?.secondaryCtaUrl}
        variant="secondary"
        theme={theme}
        onCtaClick={onCtaClick}
        isPreview={isPreview}
      />
    </div>
  ) : null;

  const offerList = offerItems.length > 0 ? (
    <ul className="divide-y divide-white/12 text-left">
      {offerItems.map((item, idx) => (
        <li
          key={item._id || `${item.label}-${idx}`}
          className="group/offer flex items-center gap-3 py-2.5 first:pt-1 last:pb-1"
        >
          <OfferIcon name={item.icon} accentColor={theme.accentColor} />
          <div className="min-w-0 flex-1 text-xs sm:text-sm leading-snug" style={{ color: theme.textColor }}>
            <span className="font-semibold">{item.label}</span>
            {item.detail && (
              <>
                <span className="mx-1.5 opacity-60">—</span>
                <span className="opacity-90">{item.detail}</span>
              </>
            )}
            {item.highlight && (
              <span
                className="ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: `${theme.accentColor}26`,
                  color: theme.accentColor,
                }}
              >
                {item.highlight}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  ) : null;

  // Template 4: minimal_badge
  if (template === 'minimal_badge') {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-2xl border-2 p-5 sm:p-6 shadow-2xl ${fontClass}`}
        style={{
          background: `linear-gradient(145deg, ${theme.backgroundColor} 0%, ${theme.secondaryBgColor} 100%)`,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
      >
        {closeButton}
        <div className={`space-y-3.5 ${alignCenter ? 'text-center' : 'text-left'}`}>
          <div className={`flex flex-wrap items-center gap-2 ${alignCenter ? 'justify-center' : 'justify-start'}`}>
            <LchLogo to={null} variant="dark" size="sm" showTagline={false} />
            {discountBadge && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ backgroundColor: theme.accentColor, color: '#0A192F' }}
              >
                <Tag className="h-3 w-3" aria-hidden="true" />
                {discountBadge}
              </span>
            )}
          </div>

          <h2 id={headingId} className="text-xl sm:text-2xl font-extrabold leading-tight tracking-tight">
            {renderHeadline(campaign?.title, campaign?.highlightText, theme.accentColor)}
          </h2>

          {campaign?.subtitle && (
            <p className="text-xs sm:text-sm italic opacity-90" style={{ color: theme.accentColor }}>
              {campaign.subtitle}
            </p>
          )}

          {campaign?.description && (
            <p className="text-xs sm:text-sm opacity-85 leading-relaxed">{campaign.description}</p>
          )}

          {offerItems.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-black/20 px-3.5 py-2">{offerList}</div>
          )}

          {urgencyRibbon}
          {validityRow}
          {ctaRow}
        </div>
      </div>
    );
  }

  // Template 2: split_banner
  if (template === 'split_banner') {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-2xl border-2 shadow-2xl ${fontClass}`}
        style={{
          background: `linear-gradient(155deg, ${theme.backgroundColor} 0%, ${theme.secondaryBgColor} 100%)`,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
      >
        {closeButton}
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="relative min-h-[180px] md:col-span-5 md:min-h-[380px] overflow-hidden bg-black/30">
            {bannerUrl ? (
              <img
                src={bannerUrl}
                alt={campaign?.title || 'Promotional banner'}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full flex-col items-center justify-center p-6 text-center"
                style={{
                  background: `radial-gradient(circle at 30% 25%, ${theme.accentColor}33 0%, ${theme.secondaryBgColor} 55%, ${theme.backgroundColor} 100%)`,
                }}
              >
                <Sparkles className="h-10 w-10 mb-3" style={{ color: theme.accentColor }} aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-[0.2em] opacity-80">
                  Special Offer
                </span>
              </div>
            )}
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to top, ${theme.backgroundColor} 0%, rgba(0,0,0,${theme.overlayOpacity * 0.55}) 55%, transparent 100%)`,
              }}
            />
            {discountBadge && (
              <div className="absolute bottom-4 left-4 right-4 z-10">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider shadow-lg"
                  style={{ backgroundColor: theme.accentColor, color: '#0A192F' }}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {discountBadge}
                </span>
              </div>
            )}
          </div>

          <div className={`md:col-span-7 p-5 sm:p-7 space-y-4 ${alignCenter ? 'text-center' : 'text-left'}`}>
            <div className={alignCenter ? 'flex justify-center' : 'flex justify-start'}>
              <LchLogo to={null} variant="dark" size="sm" showTagline={true} />
            </div>

            <div className="space-y-1.5">
              <h2 id={headingId} className="text-2xl sm:text-[26px] font-extrabold leading-tight tracking-tight">
                {renderHeadline(campaign?.title, campaign?.highlightText, theme.accentColor)}
              </h2>
              {campaign?.subtitle && (
                <p className="text-xs sm:text-sm italic font-medium" style={{ color: theme.accentColor }}>
                  {campaign.subtitle}
                </p>
              )}
            </div>

            {campaign?.description && (
              <p className="text-xs sm:text-sm opacity-85 leading-relaxed">{campaign.description}</p>
            )}

            {offerItems.length > 0 && (
              <div className="rounded-xl border border-white/10 bg-black/20 px-3.5 py-1.5">{offerList}</div>
            )}

            {urgencyRibbon}
            <div className={alignCenter ? 'flex justify-center' : 'flex justify-start'}>{validityRow}</div>
            {ctaRow}
          </div>
        </div>
      </div>
    );
  }

  // Template 3: hero_card
  if (template === 'hero_card') {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-2xl border-2 shadow-2xl ${fontClass}`}
        style={{
          background: `linear-gradient(165deg, ${theme.backgroundColor} 0%, ${theme.secondaryBgColor} 100%)`,
          borderColor: theme.borderColor,
          color: theme.textColor,
        }}
      >
        {closeButton}
        <div className="relative h-44 sm:h-52 w-full overflow-hidden">
          {bannerUrl ? (
            <img
              src={bannerUrl}
              alt={campaign?.title || 'Promotional banner'}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="h-full w-full"
              style={{
                background: `radial-gradient(circle at 50% 20%, ${theme.accentColor}40 0%, ${theme.secondaryBgColor} 55%, ${theme.backgroundColor} 100%)`,
              }}
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to bottom, rgba(7,26,54,${theme.overlayOpacity * 0.45}) 0%, ${theme.backgroundColor} 100%)`,
            }}
          />
          <div className="absolute inset-x-5 bottom-3 flex items-end justify-between gap-3">
            <LchLogo to={null} variant="dark" size="sm" showTagline={false} />
            {discountBadge && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider shadow-lg"
                style={{ backgroundColor: theme.accentColor, color: '#0A192F' }}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {discountBadge}
              </span>
            )}
          </div>
        </div>

        <div className={`px-5 pb-6 pt-3 sm:px-7 space-y-4 ${alignCenter ? 'text-center' : 'text-left'}`}>
          <div className="space-y-1.5">
            <h2 id={headingId} className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
              {renderHeadline(campaign?.title, campaign?.highlightText, theme.accentColor)}
            </h2>
            {campaign?.subtitle && (
              <p className="text-xs sm:text-sm italic font-medium" style={{ color: theme.accentColor }}>
                {campaign.subtitle}
              </p>
            )}
          </div>

          {campaign?.description && (
            <p className="text-xs sm:text-sm opacity-85 leading-relaxed">{campaign.description}</p>
          )}

          {offerItems.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-2">{offerList}</div>
          )}

          {urgencyRibbon}
          <div className={alignCenter ? 'flex justify-center' : 'flex justify-start'}>{validityRow}</div>
          {ctaRow}
        </div>
      </div>
    );
  }

  // Template 1 (Default): festive_spotlight (inspired by reference layout)
  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border-2 p-5 sm:p-7 shadow-2xl ${fontClass}`}
      style={{
        background: `radial-gradient(circle at 50% 18%, ${theme.secondaryBgColor} 0%, ${theme.backgroundColor} 78%)`,
        borderColor: theme.borderColor,
        color: theme.textColor,
      }}
    >
      {/* Optional atmospheric banner image with gradient scrim */}
      {bannerUrl && (
        <>
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(135deg, ${theme.backgroundColor} 18%, rgba(7,26,54,${theme.overlayOpacity}) 60%, ${theme.backgroundColor} 100%)`,
            }}
          />
        </>
      )}

      {/* Subtle decorative corner gold swooshes & top ambient glow */}
      <div
        className="pointer-events-none absolute -top-20 left-1/2 h-40 w-80 -translate-x-1/2 rounded-full blur-3xl opacity-25"
        style={{ backgroundColor: theme.accentColor }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-12 -left-12 h-28 w-44 rotate-12 rounded-full opacity-20"
        style={{ background: `linear-gradient(135deg, ${theme.accentColor}, transparent)` }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-12 -right-12 h-28 w-44 -rotate-12 rounded-full opacity-20"
        style={{ background: `linear-gradient(225deg, ${theme.accentColor}, transparent)` }}
        aria-hidden="true"
      />

      {closeButton}

      <div className={`relative z-10 space-y-4 ${alignCenter ? 'text-center' : 'text-left'}`}>
        {/* Brand Header & Discount Pill */}
        <div className={`flex flex-col gap-2 ${alignCenter ? 'items-center' : 'items-start'}`}>
          <LchLogo to={null} variant="dark" size="sm" showTagline={true} />
          {discountBadge && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider shadow"
              style={{ backgroundColor: theme.accentColor, color: '#0A192F' }}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {discountBadge}
            </span>
          )}
        </div>

        {/* Main Headline */}
        <div className="space-y-2">
          <h2
            id={headingId}
            className="text-2xl sm:text-3xl md:text-[32px] font-extrabold leading-[1.15] tracking-tight"
          >
            {renderHeadline(campaign?.title, campaign?.highlightText, theme.accentColor)}
          </h2>

          {/* Star divider */}
          <div className={`flex items-center gap-2.5 ${alignCenter ? 'justify-center' : 'justify-start'}`}>
            <span className="h-px w-12 sm:w-16 opacity-45" style={{ backgroundColor: theme.accentColor }} />
            <Star className="h-3.5 w-3.5 fill-current" style={{ color: theme.accentColor }} aria-hidden="true" />
            <span className="h-px w-12 sm:w-16 opacity-45" style={{ backgroundColor: theme.accentColor }} />
          </div>

          {campaign?.subtitle && (
            <p className="text-sm sm:text-base italic font-medium" style={{ color: theme.accentColor }}>
              {campaign.subtitle}
            </p>
          )}
        </div>

        {campaign?.description && (
          <p className="mx-auto max-w-xl text-xs sm:text-sm opacity-90 leading-relaxed">
            {campaign.description}
          </p>
        )}

        {/* Structured Offer Rows */}
        {offerItems.length > 0 && (
          <div className="rounded-xl border border-white/12 bg-black/25 px-4 py-2 backdrop-blur-xs">
            {offerList}
          </div>
        )}

        {/* Urgency Ribbon */}
        {urgencyRibbon}

        {/* Validity Date */}
        <div className={alignCenter ? 'flex justify-center' : 'flex justify-start'}>{validityRow}</div>

        {/* Dual CTA Buttons */}
        {ctaRow}
      </div>
    </div>
  );
}

/**
 * Native <dialog> promotional popup mounted in PublicLayout.
 * Fetches the highest-priority active promotion and handles one-time per-campaign display & tracking.
 */
export function PromotionalPopup() {
  const [campaign, setCampaign] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef(null);
  const pointerDownOnBackdropRef = useRef(false);
  const impressionTrackedRef = useRef(new Set());
  const headingId = useId();
  const navigate = useNavigate();

  const closeWithAnimation = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) {
      setIsOpen(false);
      return;
    }
    dialog.setAttribute('data-closing', 'true');
    window.setTimeout(() => {
      if (dialog.open) dialog.close();
      dialog.removeAttribute('data-closing');
      setIsOpen(false);
    }, 240);
  }, []);

  const handleDismiss = useCallback(() => {
    if (campaign?._id) {
      markCampaignSeen(campaign._id, 'dismiss');
      publicApi.trackPromotion(campaign._id, 'dismiss').catch(() => {});
    }
    closeWithAnimation();
  }, [campaign, closeWithAnimation]);

  const handleCtaClick = useCallback(
    (href) => {
      if (campaign?._id) {
        markCampaignSeen(campaign._id, 'click');
        publicApi.trackPromotion(campaign._id, 'click').catch(() => {});
      }
      closeWithAnimation();
      if (href && href.startsWith('/') && !href.startsWith('//')) {
        navigate(href);
      }
    },
    [campaign, closeWithAnimation, navigate]
  );

  // Fetch active promotion on mount
  useEffect(() => {
    let cancelled = false;
    let timerId = null;

    const excludeIds = getExcludedCampaignIds();
    const params = excludeIds.length > 0 ? { excludeIds: excludeIds.join(',') } : undefined;

    publicApi
      .getActivePromotion(params)
      .then((res) => {
        if (cancelled) return;
        const promo = res?.data?.promotion || res?.data?.campaign || null;
        if (!promo || !shouldShowCampaign(promo)) return;

        setCampaign(promo);
        const delayMs = Math.min(30, Math.max(0, Number(promo.delaySeconds ?? 1.5))) * 1000;
        timerId = window.setTimeout(() => {
          if (!cancelled) setIsOpen(true);
        }, delayMs);
      })
      .catch(() => {
        // Silently ignore if no active promotion or network unavailable
      });

    return () => {
      cancelled = true;
      if (timerId) window.clearTimeout(timerId);
    };
  }, []);

  // Open native <dialog> via showModal() when isOpen flips true
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen || !campaign) return;

    if (!dialog.open) {
      dialog.removeAttribute('data-closing');
      dialog.showModal();
    }

    if (campaign._id && !impressionTrackedRef.current.has(campaign._id)) {
      impressionTrackedRef.current.add(campaign._id);
      markCampaignSeen(campaign._id, 'viewed');
      publicApi.trackPromotion(campaign._id, 'impression').catch(() => {});
    }
  }, [isOpen, campaign]);

  if (!campaign) return null;

  const isMinimal = campaign.template === 'minimal_badge';
  const isSplit = campaign.template === 'split_banner';

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={headingId}
      onCancel={(e) => {
        e.preventDefault();
        handleDismiss();
      }}
      onPointerDown={(e) => {
        pointerDownOnBackdropRef.current = e.target === dialogRef.current;
      }}
      onPointerUp={(e) => {
        if (pointerDownOnBackdropRef.current && e.target === dialogRef.current) {
          handleDismiss();
        }
        pointerDownOnBackdropRef.current = false;
      }}
      className={`lch-promo-dialog m-auto bg-transparent p-0 border-0 outline-none max-h-[92dvh] overflow-y-auto scrollbar-none ${
        isMinimal
          ? 'w-[min(92vw,30rem)]'
          : isSplit
            ? 'w-[min(94vw,48rem)]'
            : 'w-[min(94vw,40rem)]'
      }`}
    >
      <PromotionalPopupCard
        campaign={campaign}
        headingId={headingId}
        onClose={handleDismiss}
        onCtaClick={handleCtaClick}
      />
    </dialog>
  );
}

export default PromotionalPopup;
