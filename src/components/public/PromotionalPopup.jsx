import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Gift,
  Globe,
  Loader2,
  Megaphone,
  Percent,
  Phone,
  Send,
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
export const PROMO_REMIND_LATER_SESSION_KEY = 'lch_promo_remind_later_v1';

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

function readRemindLaterSession() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(PROMO_REMIND_LATER_SESSION_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function markRemindLaterSession(campaignId) {
  if (typeof window === 'undefined' || !campaignId) return;
  try {
    const list = readRemindLaterSession();
    if (!list.includes(campaignId)) {
      window.sessionStorage.setItem(PROMO_REMIND_LATER_SESSION_KEY, JSON.stringify([...list, campaignId]));
    }
  } catch {
    // Ignore storage quota errors
  }
  markSessionSeen(campaignId);
}

function clearCampaignFromLocalStore(campaignId) {
  if (typeof window === 'undefined' || !campaignId) return;
  const store = readSeenStore();
  if (Object.prototype.hasOwnProperty.call(store, campaignId)) {
    delete store[campaignId];
    writeSeenStore(store);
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
  const remindLaterIds = readRemindLaterSession();
  const ids = new Set([...Object.keys(store), ...sessionIds, ...remindLaterIds]);
  return Array.from(ids).filter(Boolean);
}

function shouldShowCampaign(campaign) {
  if (!campaign || !campaign._id) return false;
  const id = String(campaign._id);
  if (readRemindLaterSession().includes(id)) {
    return false;
  }
  const frequency = campaign.displayFrequency || 'once_per_campaign';
  if (frequency === 'every_refresh') {
    return true;
  }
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

const FESTIVAL_BADGE_LABELS = {
  christmas: 'Christmas Campaign',
  diwali: 'Diwali Special',
  holi: 'Holi Celebration',
  new_year: 'New Year Offer',
  independence_day: 'Independence Day',
  republic_day: 'Republic Day',
  eid: 'Eid Mubarak',
  raksha_bandhan: 'Raksha Bandhan',
  navratri: 'Navratri Special',
  dussehra: 'Dussehra Offer',
  custom: 'Exclusive Offer',
};

function getContrastTextColor(hexColor) {
  if (typeof hexColor !== 'string') return '#0A192F';
  const clean = hexColor.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#0A192F';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.34 ? '#071529' : '#FFFFFF';
}

function FestivalArtwork({ festivalType = 'custom', accentColor = '#F5C451', borderColor = '#D4AF37' }) {
  const uid = useId().replace(/:/g, '');
  const type = String(festivalType || 'custom').toLowerCase();

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 640 480"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.55" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-bauble`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.95" />
          <stop offset="45%" stopColor={accentColor} stopOpacity="0.88" />
          <stop offset="100%" stopColor={borderColor} stopOpacity="0.65" />
        </radialGradient>
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF3C4" stopOpacity="0.85" />
          <stop offset="50%" stopColor={accentColor} stopOpacity="0.7" />
          <stop offset="100%" stopColor={borderColor} stopOpacity="0.45" />
        </linearGradient>
      </defs>

      {type === 'christmas' && (
        <g opacity="0.72">
          {/* Subtle pine bough silhouettes in top corners */}
          <path d="M0 0 L135 0 Q82 34 18 74 L0 88 Z" fill={accentColor} fillOpacity="0.08" />
          <path d="M640 0 L505 0 Q558 34 622 74 L640 88 Z" fill={accentColor} fillOpacity="0.08" />
          {/* Fairy string light curves */}
          <path d="M-10 18 Q160 66 320 22 Q480 66 650 18" stroke={accentColor} strokeWidth="1" strokeOpacity="0.35" />
          <path d="M-10 40 Q150 84 320 38 Q490 84 650 40" stroke="#FFFFFF" strokeWidth="0.75" strokeOpacity="0.18" />
          {/* Fairy light bulbs */}
          {[42, 108, 178, 250, 390, 462, 532, 598].map((cx, i) => {
            const cy = i % 2 === 0 ? 40 : 48;
            return (
              <g key={cx}>
                <circle cx={cx} cy={cy} r="6.5" fill={`url(#${uid}-glow)`} />
                <circle cx={cx} cy={cy} r="2" fill="#FFF8DC" fillOpacity="0.85" />
              </g>
            );
          })}
          {/* Hanging gold baubles (left & right, keeping center clear) */}
          {[
            { x: 52, y: 98, r: 16 },
            { x: 96, y: 74, r: 11 },
            { x: 544, y: 74, r: 11 },
            { x: 588, y: 98, r: 16 },
          ].map((b) => (
            <g key={`${b.x}-${b.y}`}>
              <line x1={b.x} y1="0" x2={b.x} y2={b.y - b.r - 3} stroke={accentColor} strokeWidth="0.9" strokeOpacity="0.5" />
              <rect x={b.x - 3} y={b.y - b.r - 4} width="6" height="4" rx="1" fill={borderColor} fillOpacity="0.8" />
              <circle cx={b.x} cy={b.y} r={b.r} fill={`url(#${uid}-bauble)`} stroke={accentColor} strokeWidth="0.75" strokeOpacity="0.55" />
              <ellipse cx={b.x - b.r * 0.28} cy={b.y - b.r * 0.28} rx={b.r * 0.22} ry={b.r * 0.14} fill="#FFFFFF" fillOpacity="0.45" />
            </g>
          ))}
          {/* Crisp snowflakes & starlight */}
          {[
            { x: 64, y: 378, s: 10 },
            { x: 576, y: 382, s: 11 },
            { x: 118, y: 432, s: 7 },
            { x: 522, y: 436, s: 7 },
          ].map((sf) => (
            <g key={`${sf.x}-${sf.y}`} transform={`translate(${sf.x}, ${sf.y})`} stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1.1" strokeLinecap="round">
              <line x1={-sf.s} y1="0" x2={sf.s} y2="0" />
              <line x1="0" y1={-sf.s} x2="0" y2={sf.s} />
              <line x1={-sf.s * 0.7} y1={-sf.s * 0.7} x2={sf.s * 0.7} y2={sf.s * 0.7} />
              <line x1={-sf.s * 0.7} y1={sf.s * 0.7} x2={sf.s * 0.7} y2={-sf.s * 0.7} />
            </g>
          ))}
        </g>
      )}

      {type === 'diwali' && (
        <g opacity="0.78">
          {/* Corner rangoli mandala arcs */}
          {[36, 58, 82].map((r) => (
            <g key={r} stroke={accentColor} strokeOpacity="0.22" strokeWidth="1" strokeDasharray="4 4">
              <circle cx="0" cy="0" r={r} />
              <circle cx="640" cy="0" r={r} />
            </g>
          ))}
          {/* Glowing corner diyas */}
          {[56, 584].map((x) => (
            <g key={x} transform={`translate(${x}, 428)`}>
              <circle cx="0" cy="-16" r="28" fill={`url(#${uid}-glow)`} />
              <path d="M0 -28 C6 -18, 7 -10, 0 -6 C-7 -10, -6 -18, 0 -28 Z" fill="#FDE68A" fillOpacity="0.9" />
              <path d="M0 -22 C3 -16, 3 -11, 0 -8 C-3 -11, -3 -16, 0 -22 Z" fill="#FFFFFF" fillOpacity="0.85" />
              <path d="M-20 -4 Q0 8 20 -4 L14 8 Q0 14 -14 8 Z" fill={`url(#${uid}-gold)`} />
            </g>
          ))}
          {/* Warm golden sparks */}
          {[
            [92, 92, 2.2],
            [134, 54, 1.5],
            [510, 62, 1.8],
            [556, 108, 2.4],
            [88, 344, 1.8],
            [552, 340, 2],
          ].map(([cx, cy, r], idx) => (
            <circle key={idx} cx={cx} cy={cy} r={r} fill={accentColor} fillOpacity="0.55" />
          ))}
        </g>
      )}

      {type === 'holi' && (
        <g>
          {/* Perimeter gulal color splashes */}
          <circle cx="38" cy="48" r="68" fill="#EC4899" fillOpacity="0.16" />
          <circle cx="602" cy="56" r="74" fill="#06B6D4" fillOpacity="0.16" />
          <circle cx="48" cy="434" r="70" fill="#F59E0B" fillOpacity="0.15" />
          <circle cx="596" cy="426" r="72" fill="#8B5CF6" fillOpacity="0.16" />
          {/* Crisp confetti flecks */}
          {[
            { x: 74, y: 82, c: '#F472B6', rot: 25 },
            { x: 118, y: 42, c: '#22D3EE', rot: -18 },
            { x: 526, y: 46, c: '#FBBF24', rot: 35 },
            { x: 572, y: 92, c: '#A78BFA', rot: -28 },
            { x: 64, y: 368, c: '#34D399', rot: 14 },
            { x: 576, y: 374, c: '#F472B6', rot: -32 },
          ].map((p, idx) => (
            <rect
              key={idx}
              x={p.x}
              y={p.y}
              width="9"
              height="4"
              rx="2"
              fill={p.c}
              fillOpacity="0.65"
              transform={`rotate(${p.rot} ${p.x + 4} ${p.y + 2})`}
            />
          ))}
        </g>
      )}

      {type === 'new_year' && (
        <g opacity="0.75">
          {/* Fireworks starbursts */}
          {[
            { cx: 76, cy: 76, r: 44 },
            { cx: 564, cy: 82, r: 48 },
          ].map((fw, idx) => (
            <g key={idx} transform={`translate(${fw.cx}, ${fw.cy})`}>
              <circle cx="0" cy="0" r={fw.r * 0.7} fill={`url(#${uid}-glow)`} />
              {Array.from({ length: 12 }).map((_, i) => {
                const angle = (i * 30 * Math.PI) / 180;
                const x1 = Math.cos(angle) * 10;
                const y1 = Math.sin(angle) * 10;
                const x2 = Math.cos(angle) * fw.r;
                const y2 = Math.sin(angle) * fw.r;
                return (
                  <g key={i}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={accentColor} strokeWidth="1.2" strokeOpacity="0.45" strokeDasharray="3 3" />
                    <circle cx={x2} cy={y2} r="1.8" fill="#FFF8DC" fillOpacity="0.8" />
                  </g>
                );
              })}
            </g>
          ))}
          {/* Champagne effervescence */}
          {[
            [52, 430, 2.5],
            [72, 396, 1.8],
            [58, 360, 1.4],
            [588, 426, 2.4],
            [568, 392, 1.6],
            [582, 356, 1.5],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill={accentColor} fillOpacity="0.5" />
          ))}
        </g>
      )}

      {(type === 'independence_day' || type === 'republic_day') && (
        <g>
          {/* Subtle tricolour accent waves at top and bottom */}
          <path d="M0 14 Q160 40 320 14 T640 14" stroke="#FF9933" strokeWidth="2.5" strokeOpacity="0.45" />
          <path d="M0 20 Q160 46 320 20 T640 20" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.28" />
          <path d="M0 26 Q160 52 320 26 T640 26" stroke="#138808" strokeWidth="2.5" strokeOpacity="0.45" />
          <path d="M0 466 Q160 440 320 466 T640 466" stroke="#FF9933" strokeWidth="2" strokeOpacity="0.32" />
          <path d="M0 472 Q160 446 320 472 T640 472" stroke="#138808" strokeWidth="2" strokeOpacity="0.32" />
          {/* Geometric radial wheel watermark */}
          <g transform="translate(320, 240)" opacity="0.09" stroke="#FFFFFF" strokeWidth="1">
            <circle cx="0" cy="0" r="145" />
            <circle cx="0" cy="0" r="24" />
            {Array.from({ length: 24 }).map((_, i) => {
              const a = (i * 15 * Math.PI) / 180;
              return <line key={i} x1={Math.cos(a) * 24} y1={Math.sin(a) * 24} x2={Math.cos(a) * 145} y2={Math.sin(a) * 145} />;
            })}
          </g>
        </g>
      )}

      {type === 'eid' && (
        <g opacity="0.78">
          {/* Crescent moon & star */}
          <g transform="translate(94, 68)">
            <circle cx="0" cy="0" r="36" fill={`url(#${uid}-glow)`} />
            <path d="M8 -22 A22 22 0 1 0 8 22 A17 17 0 1 1 8 -22 Z" fill={accentColor} fillOpacity="0.82" />
            <polygon points="18,-8 20,-2 26,-2 21,2 23,8 18,4 13,8 15,2 10,-2 16,-2" fill="#FFF8DC" fillOpacity="0.85" />
          </g>
          {/* Hanging fanoos lanterns */}
          {[
            { x: 560, y: 88, scale: 1 },
            { x: 604, y: 64, scale: 0.78 },
          ].map((l, idx) => (
            <g key={idx} transform={`translate(${l.x}, ${l.y}) scale(${l.scale})`}>
              <line x1="0" y1="-90" x2="0" y2="-22" stroke={accentColor} strokeWidth="1" strokeOpacity="0.55" />
              <circle cx="0" cy="0" r="26" fill={`url(#${uid}-glow)`} />
              <polygon points="0,-22 12,-10 10,14 0,24 -10,14 -12,-10" fill={accentColor} fillOpacity="0.22" stroke={accentColor} strokeWidth="1.2" strokeOpacity="0.7" />
              <circle cx="0" cy="2" r="4" fill="#FFF8DC" fillOpacity="0.85" />
            </g>
          ))}
          {/* 8-point geometric starlight */}
          {[
            [64, 412],
            [576, 412],
          ].map(([cx, cy], idx) => (
            <g key={idx} transform={`translate(${cx}, ${cy})`} stroke={accentColor} strokeOpacity="0.28" strokeWidth="1">
              <rect x="-12" y="-12" width="24" height="24" />
              <rect x="-12" y="-12" width="24" height="24" transform="rotate(45)" />
            </g>
          ))}
        </g>
      )}

      {type === 'raksha_bandhan' && (
        <g opacity="0.75">
          {/* Golden silk thread arcs */}
          <path d="M0 36 Q180 86 320 34 Q460 -18 640 36" stroke={accentColor} strokeWidth="1.5" strokeOpacity="0.45" />
          <path d="M0 444 Q180 398 320 446 Q460 494 640 444" stroke={accentColor} strokeWidth="1.5" strokeOpacity="0.35" />
          {/* Ornate rakhi mandala motifs in corners */}
          {[
            [74, 72],
            [566, 72],
          ].map(([cx, cy], idx) => (
            <g key={idx} transform={`translate(${cx}, ${cy})`}>
              <circle cx="0" cy="0" r="32" fill={`url(#${uid}-glow)`} />
              <circle cx="0" cy="0" r="22" stroke={accentColor} strokeWidth="1.2" strokeOpacity="0.5" strokeDasharray="3 3" />
              <circle cx="0" cy="0" r="14" stroke="#FB7185" strokeWidth="1.2" strokeOpacity="0.55" />
              <circle cx="0" cy="0" r="6" fill={accentColor} fillOpacity="0.75" />
            </g>
          ))}
        </g>
      )}

      {(type === 'navratri' || type === 'dussehra') && (
        <g opacity="0.75">
          {/* Festive corner mandala & sunburst rays */}
          {[
            [62, 64],
            [578, 64],
          ].map(([cx, cy], idx) => (
            <g key={idx} transform={`translate(${cx}, ${cy})`}>
              <circle cx="0" cy="0" r="42" fill={`url(#${uid}-glow)`} />
              <circle cx="0" cy="0" r="28" stroke="#F97316" strokeWidth="1.2" strokeOpacity="0.45" strokeDasharray="4 3" />
              <circle cx="0" cy="0" r="18" stroke={accentColor} strokeWidth="1.2" strokeOpacity="0.6" />
              {Array.from({ length: 8 }).map((_, i) => {
                const a = (i * 45 * Math.PI) / 180;
                return (
                  <line
                    key={i}
                    x1={Math.cos(a) * 18}
                    y1={Math.sin(a) * 18}
                    x2={Math.cos(a) * 34}
                    y2={Math.sin(a) * 34}
                    stroke={accentColor}
                    strokeWidth="1.2"
                    strokeOpacity="0.5"
                  />
                );
              })}
            </g>
          ))}
          {/* Marigold garland dots */}
          {[140, 175, 465, 500].map((cx, idx) => (
            <circle key={idx} cx={cx} cy="22" r="4.5" fill="#FB923C" fillOpacity="0.45" />
          ))}
        </g>
      )}

      {type === 'custom' && (
        <g>
          {/* Corporate architectural grid */}
          <g stroke="#FFFFFF" strokeOpacity="0.055" strokeWidth="1">
            {[80, 160, 240, 320, 400, 480, 560].map((x) => (
              <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="480" />
            ))}
            {[80, 160, 240, 320, 400].map((y) => (
              <line key={`h-${y}`} x1="0" y1={y} x2="640" y2={y} />
            ))}
          </g>
          {/* Cyan & gold corner spotlight glows */}
          <circle cx="70" cy="60" r="120" fill="#0EA5E9" fillOpacity="0.14" />
          <circle cx="570" cy="420" r="130" fill={accentColor} fillOpacity="0.12" />
          {/* Precision corner brackets */}
          <path d="M22 44 L22 22 L44 22" stroke={accentColor} strokeWidth="1.4" strokeOpacity="0.45" />
          <path d="M596 22 L618 22 L618 44" stroke={accentColor} strokeWidth="1.4" strokeOpacity="0.45" />
          <path d="M22 436 L22 458 L44 458" stroke={accentColor} strokeWidth="1.4" strokeOpacity="0.45" />
          <path d="M596 458 L618 458 L618 436" stroke={accentColor} strokeWidth="1.4" strokeOpacity="0.45" />
        </g>
      )}
    </svg>
  );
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

function buildPromoCtaUrl(url, promoCode) {
  if (!url || typeof url !== 'string') return url;
  const trimmedUrl = url.trim();
  const cleanCode = typeof promoCode === 'string' ? promoCode.trim() : '';
  if (cleanCode && trimmedUrl === '/contact') {
    return `/contact?topic=Promo+Code:+${encodeURIComponent(cleanCode)}`;
  }
  return trimmedUrl;
}

function CornerFiligree({ color }) {
  return (
    <div className="lch-promo-filigree pointer-events-none absolute inset-2.5 sm:inset-3 z-[5]" aria-hidden="true">
      {/* Top-left */}
      <svg className="absolute left-0 top-0 h-5 w-5" viewBox="0 0 24 24" fill="none">
        <path d="M1 14V4C1 2.343 2.343 1 4 1H14" stroke={color} strokeWidth="1.25" strokeOpacity="0.65" />
        <circle cx="4" cy="4" r="1.4" fill={color} fillOpacity="0.75" />
      </svg>
      {/* Top-right */}
      <svg className="absolute right-0 top-0 h-5 w-5" viewBox="0 0 24 24" fill="none">
        <path d="M23 14V4C23 2.343 21.657 1 20 1H10" stroke={color} strokeWidth="1.25" strokeOpacity="0.65" />
        <circle cx="20" cy="4" r="1.4" fill={color} fillOpacity="0.75" />
      </svg>
      {/* Bottom-left */}
      <svg className="absolute bottom-0 left-0 h-5 w-5" viewBox="0 0 24 24" fill="none">
        <path d="M1 10V20C1 21.657 2.343 23 4 23H14" stroke={color} strokeWidth="1.25" strokeOpacity="0.65" />
        <circle cx="4" cy="20" r="1.4" fill={color} fillOpacity="0.75" />
      </svg>
      {/* Bottom-right */}
      <svg className="absolute bottom-0 right-0 h-5 w-5" viewBox="0 0 24 24" fill="none">
        <path d="M23 10V20C23 21.657 21.657 23 20 23H10" stroke={color} strokeWidth="1.25" strokeOpacity="0.65" />
        <circle cx="20" cy="20" r="1.4" fill={color} fillOpacity="0.75" />
      </svg>
    </div>
  );
}

function AccentDivider({ accentColor, alignCenter, withStar = false }) {
  return (
    <div
      className={`lch-promo-divider-glow flex items-center gap-2.5 ${
        alignCenter ? 'justify-center' : 'justify-start'
      }`}
      aria-hidden="true"
    >
      <span
        className="h-px w-12 sm:w-16"
        style={{ background: `linear-gradient(90deg, transparent, ${accentColor})` }}
      />
      {withStar ? (
        <Star className="h-3.5 w-3.5 fill-current shrink-0" style={{ color: accentColor }} />
      ) : (
        <span className="h-1.5 w-1.5 rotate-45 shrink-0" style={{ backgroundColor: accentColor }} />
      )}
      <span
        className="h-px w-12 sm:w-16"
        style={{ background: `linear-gradient(90deg, ${accentColor}, transparent)` }}
      />
    </div>
  );
}

function formatCountdownParts(targetMs, nowMs) {
  const diff = targetMs - nowMs;
  if (!Number.isFinite(diff) || diff <= 0) return null;
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(days)}d : ${pad(hours)}h : ${pad(minutes)}m : ${pad(seconds)}s`;
}

function CountdownBadge({ expiresAt, showCountdown, theme }) {
  const [now, setNow] = useState(() => Date.now());
  const targetMs = expiresAt ? new Date(expiresAt).getTime() : NaN;
  const enabled = showCountdown !== false && Number.isFinite(targetMs) && targetMs > now;

  useEffect(() => {
    if (!enabled) return undefined;
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [enabled, targetMs]);

  if (!enabled) return null;
  const formatted = formatCountdownParts(targetMs, now);
  if (!formatted) return null;

  return (
    <span
      className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] sm:text-xs font-semibold tabular-nums tracking-wide backdrop-blur-md shadow-sm"
      style={{
        borderColor: `${theme.accentColor}66`,
        backgroundColor: 'rgba(2, 6, 23, 0.56)',
        color: theme.textColor,
      }}
    >
      <span
        className="lch-promo-countdown-dot h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: theme.accentColor }}
        aria-hidden="true"
      />
      <Clock className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentColor }} aria-hidden="true" />
      <span className="truncate">Ends in {formatted}</span>
    </span>
  );
}

function PromoCodeChip({ code, theme }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);
  const cleanCode = typeof code === 'string' ? code.trim() : '';

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!cleanCode) return null;

  const handleCopy = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(cleanCode);
      } else {
        const el = document.createElement('textarea');
        el.value = cleanCode;
        el.setAttribute('readonly', '');
        el.style.position = 'absolute';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? 'Promo code copied' : `Copy promo code ${cleanCode}`}
      className="group/code inline-flex min-h-[34px] max-w-full items-center gap-2 rounded-full border border-dashed px-3.5 py-1 text-xs font-bold tracking-wider backdrop-blur-md transition-all duration-150 hover:bg-white/10 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/85"
      style={{
        borderColor: `${theme.accentColor}99`,
        backgroundColor: 'rgba(2, 6, 23, 0.5)',
        color: theme.textColor,
      }}
    >
      <Tag className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentColor }} aria-hidden="true" />
      {copied ? (
        <span className="inline-flex items-center gap-1" style={{ color: theme.accentColor }}>
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Copied!
        </span>
      ) : (
        <>
          <span className="truncate">
            Code: <span style={{ color: theme.accentColor }}>{cleanCode}</span>
          </span>
          <Copy
            className="h-3.5 w-3.5 shrink-0 opacity-80 transition-transform group-hover/code:scale-110"
            style={{ color: theme.accentColor }}
            aria-hidden="true"
          />
        </>
      )}
    </button>
  );
}

function QuickCallbackForm({ campaignId, theme, isPreview, alignCenter }) {
  const [contact, setContact] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'submitting' | 'success' | 'error' | 'preview'
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = contact.trim();
    if (!trimmed || trimmed.length < 5) {
      setStatus('error');
      setFeedback('Please enter a valid phone number or email.');
      return;
    }

    if (isPreview) {
      setStatus('preview');
      setFeedback('Preview mode: callback submissions are disabled in admin preview.');
      return;
    }

    if (!campaignId) return;
    setStatus('submitting');
    setFeedback('');

    try {
      const payload = {
        contact: trimmed,
        ...(trimmed.includes('@') ? { email: trimmed } : { phone: trimmed }),
      };
      await publicApi.submitPromoCallback(campaignId, payload);
      setStatus('success');
      setFeedback("Thanks! We'll reach out shortly.");
      setContact('');
    } catch (err) {
      setStatus('error');
      setFeedback(err?.response?.data?.message || 'Unable to submit right now. Please try again.');
    }
  };

  if (status === 'success') {
    return (
      <div
        className={`flex w-full max-w-md items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold backdrop-blur-md ${
          alignCenter ? 'mx-auto justify-center' : 'justify-start'
        }`}
        style={{
          borderColor: `${theme.accentColor}80`,
          backgroundColor: 'rgba(22, 163, 74, 0.2)',
          color: theme.textColor,
        }}
      >
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
        <span className="break-words">{feedback}</span>
      </div>
    );
  }

  return (
    <div className={`w-full max-w-md space-y-1.5 ${alignCenter ? 'mx-auto' : ''}`}>
      <form
        onSubmit={handleSubmit}
        className="flex w-full min-w-0 items-center gap-1.5 rounded-full border bg-slate-950/55 p-1 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
        style={{ borderColor: `${theme.accentColor}59` }}
      >
        <input
          type="text"
          value={contact}
          onChange={(e) => {
            setContact(e.target.value);
            if (status !== 'idle') {
              setStatus('idle');
              setFeedback('');
            }
          }}
          placeholder="Get a Quick Callback (phone or email)"
          aria-label="Get a Quick Callback"
          disabled={status === 'submitting'}
          className="min-w-0 flex-1 bg-transparent px-3 py-1.5 text-xs text-white placeholder:text-white/65 focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/85"
          style={{
            backgroundColor: theme.accentColor,
            color: getContrastTextColor(theme.accentColor),
          }}
        >
          {status === 'submitting' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-3 w-3" aria-hidden="true" />
          )}
          <span>Call Me</span>
        </button>
      </form>
      {feedback && (
        <p
          className={`px-2 text-[11px] font-medium ${
            status === 'error'
              ? 'text-rose-300'
              : status === 'preview'
                ? 'text-amber-200'
                : 'text-emerald-300'
          } ${alignCenter ? 'text-center' : 'text-left'}`}
        >
          {feedback}
        </p>
      )}
    </div>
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
          boxShadow: `0 12px 26px -6px ${theme.buttonBgColor}80, inset 0 1px 0 rgba(255, 255, 255, 0.25)`,
        }
      : {
          borderColor: `${theme.accentColor}B3`,
          color: theme.textColor,
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.12)',
        };

  const baseClass =
    variant === 'primary'
      ? 'inline-flex min-h-[42px] w-full sm:w-auto max-w-full items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold tracking-tight transition-all duration-150 hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/85'
      : 'inline-flex min-h-[42px] w-full sm:w-auto max-w-full items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold tracking-tight backdrop-blur-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-white/15 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/85';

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
      <span className="truncate">{text}</span>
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
  onRemindLater,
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
  const festivalType = campaign?.festivalType || 'custom';
  const festivalLabel = FESTIVAL_BADGE_LABELS[festivalType] || '';
  const bannerUrl =
    campaign?.bannerImage?.url && isSafeHttpUrl(campaign.bannerImage.url)
      ? campaign.bannerImage.url
      : null;
  const discountBadge = formatDiscountBadge(campaign);
  const badgeContrastColor = getContrastTextColor(theme.accentColor);
  const offerItems = Array.isArray(campaign?.offerItems) ? campaign.offerItems : [];
  const promoCode = typeof campaign?.promoCode === 'string' ? campaign.promoCode.trim() : '';
  const primaryCtaUrl = buildPromoCtaUrl(campaign?.ctaUrl, promoCode);
  const secondaryCtaUrl = buildPromoCtaUrl(campaign?.secondaryCtaUrl, promoCode);
  const alignCenter = theme.layoutAlignment !== 'left';
  const fontClass = getFontClass(theme.fontFamily);
  const cardShadow = '0 24px 60px -15px rgba(2, 6, 23, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.08)';

  const innerMetallicFrame = (
    <>
      <div
        className="pointer-events-none absolute inset-1.5 sm:inset-2 rounded-[12px] border"
        style={{
          borderColor: `${theme.borderColor}4D`,
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.12)',
        }}
        aria-hidden="true"
      />
      <CornerFiligree color={theme.accentColor} />
    </>
  );

  const festivalBadgePill = festivalLabel ? (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-sm"
      style={{
        borderColor: `${theme.accentColor}66`,
        backgroundColor: 'rgba(2, 6, 23, 0.42)',
        color: theme.textColor,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: theme.accentColor }}
        aria-hidden="true"
      />
      {festivalLabel}
    </span>
  ) : null;

  const closeButton = onClose ? (
    <button
      type="button"
      onClick={onClose}
      aria-label="Close promotion"
      className="absolute right-3.5 top-3.5 z-30 flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-slate-950/55 text-white/95 backdrop-blur-md transition hover:bg-slate-950/80 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <X className="h-4 w-4" />
    </button>
  ) : null;

  const urgencyRibbon = campaign?.urgencyText ? (
    <div className="relative mx-auto flex w-full max-w-md items-center justify-center">
      <div
        className="lch-promo-ribbon-shine inline-flex w-full items-center justify-center gap-2 rounded-md border px-4 py-1.5 text-center text-xs sm:text-sm font-bold tracking-wide shadow-md"
        style={{
          background: `linear-gradient(90deg, ${theme.accentColor}D9 0%, ${theme.accentColor} 20%, ${theme.accentColor} 80%, ${theme.accentColor}D9 100%)`,
          borderColor: `${theme.borderColor}80`,
          color: badgeContrastColor,
        }}
      >
        <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="break-words">{campaign.urgencyText}</span>
      </div>
    </div>
  ) : null;

  const validityRow = campaign?.validityLabel ? (
    <p
      className={`inline-flex items-center gap-1.5 text-xs font-medium opacity-95 ${
        alignCenter ? 'justify-center' : 'justify-start'
      }`}
      style={{ color: theme.textColor }}
    >
      <Calendar className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accentColor }} aria-hidden="true" />
      <span>{campaign.validityLabel}</span>
    </p>
  ) : null;

  const ctaRow = (
    <>
      {(campaign?.ctaText || campaign?.secondaryCtaText) && (
        <div
          className={`flex flex-col sm:flex-row sm:flex-wrap items-center gap-2.5 pt-1 ${
            alignCenter ? 'justify-center' : 'justify-start'
          }`}
        >
          <PromoCtaButton
            text={campaign?.ctaText}
            url={primaryCtaUrl}
            variant="primary"
            theme={theme}
            onCtaClick={onCtaClick}
            isPreview={isPreview}
          />
          <PromoCtaButton
            text={campaign?.secondaryCtaText}
            url={secondaryCtaUrl}
            variant="secondary"
            theme={theme}
            onCtaClick={onCtaClick}
            isPreview={isPreview}
          />
        </div>
      )}

      {campaign?.enableQuickCallback && (
        <div className="pt-1">
          <QuickCallbackForm
            campaignId={campaign?._id}
            theme={theme}
            isPreview={isPreview}
            alignCenter={alignCenter}
          />
        </div>
      )}

      {campaign?.showRemindLater && (
        <div className={`pt-0.5 ${alignCenter ? 'flex justify-center' : 'flex justify-start'}`}>
          <button
            type="button"
            onClick={() => {
              if (!isPreview) onRemindLater?.();
            }}
            className="text-xs font-medium underline underline-offset-4 opacity-75 transition hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded px-1.5 py-0.5"
            style={{ color: theme.textColor }}
          >
            Remind me later
          </button>
        </div>
      )}
    </>
  );

  const metaChipsRow =
    promoCode || (campaign?.showCountdown !== false && campaign?.expiresAt) ? (
      <div
        className={`flex flex-wrap items-center gap-2 ${
          alignCenter ? 'justify-center' : 'justify-start'
        }`}
      >
        <CountdownBadge
          expiresAt={campaign?.expiresAt}
          showCountdown={campaign?.showCountdown}
          theme={theme}
        />
        <PromoCodeChip code={promoCode} theme={theme} />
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
          <div className="min-w-0 flex-1 break-words text-xs sm:text-sm leading-snug" style={{ color: theme.textColor }}>
            <span className="font-semibold">{item.label}</span>
            {item.detail && (
              <>
                <span className="mx-1.5 opacity-65">—</span>
                <span className="opacity-95">{item.detail}</span>
              </>
            )}
            {item.highlight && (
              <span
                className="ml-2 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                style={{
                  borderColor: `${theme.accentColor}55`,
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
        className={`relative w-full overflow-hidden rounded-2xl border-2 p-5 sm:p-6 ${fontClass}`}
        style={{
          background: `linear-gradient(145deg, ${theme.backgroundColor} 0%, ${theme.secondaryBgColor} 100%)`,
          borderColor: theme.borderColor,
          color: theme.textColor,
          boxShadow: cardShadow,
        }}
      >
        <FestivalArtwork
          festivalType={festivalType}
          accentColor={theme.accentColor}
          borderColor={theme.borderColor}
        />
        {innerMetallicFrame}
        {closeButton}
        <div className={`relative z-10 min-w-0 space-y-3.5 ${alignCenter ? 'text-center' : 'text-left'}`}>
          <div className={`flex flex-wrap items-center gap-2 pr-8 sm:pr-0 ${alignCenter ? 'justify-center' : 'justify-start'}`}>
            <LchLogo to={null} variant="dark" size="sm" showTagline={false} />
            {festivalBadgePill}
            {discountBadge && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider shadow"
                style={{ backgroundColor: theme.accentColor, color: badgeContrastColor }}
              >
                <Tag className="h-3 w-3" aria-hidden="true" />
                {discountBadge}
              </span>
            )}
          </div>

          <h2 id={headingId} className="break-words text-xl sm:text-2xl font-extrabold leading-tight tracking-tight">
            {renderHeadline(campaign?.title, campaign?.highlightText, theme.accentColor)}
          </h2>

          <AccentDivider accentColor={theme.accentColor} alignCenter={alignCenter} />

          {campaign?.subtitle && (
            <p className="text-xs sm:text-sm italic font-medium" style={{ color: theme.accentColor }}>
              {campaign.subtitle}
            </p>
          )}

          {campaign?.description && (
            <p className="text-xs sm:text-sm opacity-95 leading-relaxed">{campaign.description}</p>
          )}

          {offerItems.length > 0 && (
            <div className="rounded-xl border border-white/15 bg-slate-950/45 px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md">
              {offerList}
            </div>
          )}

          {metaChipsRow}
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
        className={`relative w-full overflow-hidden rounded-2xl border-2 ${fontClass}`}
        style={{
          background: `linear-gradient(155deg, ${theme.backgroundColor} 0%, ${theme.secondaryBgColor} 100%)`,
          borderColor: theme.borderColor,
          color: theme.textColor,
          boxShadow: cardShadow,
        }}
      >
        {innerMetallicFrame}
        {closeButton}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12">
          <div className="relative min-h-[190px] md:col-span-5 md:min-h-[390px] overflow-hidden bg-slate-950/40">
            {bannerUrl ? (
              <img
                src={bannerUrl}
                alt={campaign?.title || 'Promotional banner'}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center"
                style={{
                  background: `radial-gradient(circle at 30% 25%, ${theme.accentColor}33 0%, ${theme.secondaryBgColor} 55%, ${theme.backgroundColor} 100%)`,
                }}
              >
                <FestivalArtwork
                  festivalType={festivalType}
                  accentColor={theme.accentColor}
                  borderColor={theme.borderColor}
                />
                <Sparkles className="relative z-10 h-10 w-10 mb-3" style={{ color: theme.accentColor }} aria-hidden="true" />
                <span className="relative z-10 text-xs font-semibold uppercase tracking-[0.2em] opacity-90">
                  {festivalLabel || 'Special Offer'}
                </span>
              </div>
            )}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `linear-gradient(to top, ${theme.backgroundColor} 0%, rgba(0,0,0,${theme.overlayOpacity * 0.55}) 55%, transparent 100%)`,
              }}
            />
            {(discountBadge || festivalBadgePill) && (
              <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-wrap items-center gap-2">
                {discountBadge && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider shadow-lg"
                    style={{ backgroundColor: theme.accentColor, color: badgeContrastColor }}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {discountBadge}
                  </span>
                )}
                {festivalBadgePill}
              </div>
            )}
          </div>

          <div className={`relative min-w-0 md:col-span-7 p-5 sm:p-7 space-y-4 ${alignCenter ? 'text-center' : 'text-left'}`}>
            <div className={`pr-8 sm:pr-0 ${alignCenter ? 'flex justify-center' : 'flex justify-start'}`}>
              <LchLogo to={null} variant="dark" size="sm" showTagline={true} />
            </div>

            <div className="space-y-2">
              <h2 id={headingId} className="break-words text-2xl sm:text-[26px] font-extrabold leading-tight tracking-tight">
                {renderHeadline(campaign?.title, campaign?.highlightText, theme.accentColor)}
              </h2>
              <AccentDivider accentColor={theme.accentColor} alignCenter={alignCenter} />
              {campaign?.subtitle && (
                <p className="text-xs sm:text-sm italic font-medium" style={{ color: theme.accentColor }}>
                  {campaign.subtitle}
                </p>
              )}
            </div>

            {campaign?.description && (
              <p className="text-xs sm:text-sm opacity-95 leading-relaxed">{campaign.description}</p>
            )}

            {offerItems.length > 0 && (
              <div className="rounded-xl border border-white/15 bg-slate-950/45 px-3.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md">
                {offerList}
              </div>
            )}

            {metaChipsRow}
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
        className={`relative w-full overflow-hidden rounded-2xl border-2 ${fontClass}`}
        style={{
          background: `linear-gradient(165deg, ${theme.backgroundColor} 0%, ${theme.secondaryBgColor} 100%)`,
          borderColor: theme.borderColor,
          color: theme.textColor,
          boxShadow: cardShadow,
        }}
      >
        {innerMetallicFrame}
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
              className="relative h-full w-full"
              style={{
                background: `radial-gradient(circle at 50% 20%, ${theme.accentColor}40 0%, ${theme.secondaryBgColor} 55%, ${theme.backgroundColor} 100%)`,
              }}
            >
              <FestivalArtwork
                festivalType={festivalType}
                accentColor={theme.accentColor}
                borderColor={theme.borderColor}
              />
            </div>
          )}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(to bottom, rgba(7,26,54,${theme.overlayOpacity * 0.45}) 0%, ${theme.backgroundColor} 100%)`,
            }}
          />
          <div className="absolute inset-x-4 sm:inset-x-5 bottom-3 z-10 flex flex-wrap items-end justify-between gap-2">
            <LchLogo to={null} variant="dark" size="sm" showTagline={false} />
            <div className="flex flex-wrap items-center gap-2">
              {festivalBadgePill}
              {discountBadge && (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider shadow-lg"
                  style={{ backgroundColor: theme.accentColor, color: badgeContrastColor }}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {discountBadge}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className={`relative z-10 min-w-0 px-5 pb-6 pt-3.5 sm:px-7 space-y-4 ${alignCenter ? 'text-center' : 'text-left'}`}>
          <div className="space-y-2">
            <h2 id={headingId} className="break-words text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
              {renderHeadline(campaign?.title, campaign?.highlightText, theme.accentColor)}
            </h2>
            <AccentDivider accentColor={theme.accentColor} alignCenter={alignCenter} />
            {campaign?.subtitle && (
              <p className="text-xs sm:text-sm italic font-medium" style={{ color: theme.accentColor }}>
                {campaign.subtitle}
              </p>
            )}
          </div>

          {campaign?.description && (
            <p className="text-xs sm:text-sm opacity-95 leading-relaxed">{campaign.description}</p>
          )}

          {offerItems.length > 0 && (
            <div className="rounded-xl border border-white/15 bg-slate-950/45 px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md">
              {offerList}
            </div>
          )}

          {metaChipsRow}
          {urgencyRibbon}
          <div className={alignCenter ? 'flex justify-center' : 'flex justify-start'}>{validityRow}</div>
          {ctaRow}
        </div>
      </div>
    );
  }

  // Template 1 (Default): festive_spotlight (studio-crafted executive poster)
  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border-2 p-5 sm:p-7 ${fontClass}`}
      style={{
        background: `radial-gradient(circle at 50% 18%, ${theme.secondaryBgColor} 0%, ${theme.backgroundColor} 78%)`,
        borderColor: theme.borderColor,
        color: theme.textColor,
        boxShadow: cardShadow,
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

      {/* Bespoke vector festival artwork + double-border metallic framing */}
      <FestivalArtwork
        festivalType={festivalType}
        accentColor={theme.accentColor}
        borderColor={theme.borderColor}
      />
      {innerMetallicFrame}
      <div
        className="pointer-events-none absolute -top-20 left-1/2 h-44 w-80 -translate-x-1/2 rounded-full blur-3xl opacity-30"
        style={{ backgroundColor: theme.accentColor }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-12 -left-12 h-32 w-48 rotate-12 rounded-full opacity-20"
        style={{ background: `linear-gradient(135deg, ${theme.accentColor}, transparent)` }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-12 -right-12 h-32 w-48 -rotate-12 rounded-full opacity-20"
        style={{ background: `linear-gradient(225deg, ${theme.accentColor}, transparent)` }}
        aria-hidden="true"
      />

      {closeButton}

      <div className={`relative z-10 min-w-0 space-y-4 ${alignCenter ? 'text-center' : 'text-left'}`}>
        {/* Brand Header, Festival Pill & Discount Badge */}
        <div className={`flex flex-col gap-2.5 ${alignCenter ? 'items-center' : 'items-start pr-8 sm:pr-0'}`}>
          <LchLogo to={null} variant="dark" size="sm" showTagline={true} />
          {(festivalBadgePill || discountBadge) && (
            <div className={`flex flex-wrap items-center gap-2 ${alignCenter ? 'justify-center' : 'justify-start'}`}>
              {festivalBadgePill}
              {discountBadge && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider shadow-md"
                  style={{ backgroundColor: theme.accentColor, color: badgeContrastColor }}
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {discountBadge}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Main Headline */}
        <div className="space-y-2">
          <h2
            id={headingId}
            className="break-words text-2xl sm:text-3xl md:text-[32px] font-extrabold leading-[1.14] tracking-tight"
          >
            {renderHeadline(campaign?.title, campaign?.highlightText, theme.accentColor)}
          </h2>

          {/* Star divider */}
          <AccentDivider accentColor={theme.accentColor} alignCenter={alignCenter} withStar />

          {campaign?.subtitle && (
            <p className="text-sm sm:text-base italic font-medium" style={{ color: theme.accentColor }}>
              {campaign.subtitle}
            </p>
          )}
        </div>

        {campaign?.description && (
          <p className="mx-auto max-w-xl text-xs sm:text-sm opacity-95 leading-relaxed">
            {campaign.description}
          </p>
        )}

        {/* Frosted Glass Offer Rows */}
        {offerItems.length > 0 && (
          <div className="rounded-xl border border-white/15 bg-slate-950/45 px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-md">
            {offerList}
          </div>
        )}

        {/* Countdown & Promo Code Chips */}
        {metaChipsRow}

        {/* Urgency Ribbon */}
        {urgencyRibbon}

        {/* Validity Date */}
        <div className={alignCenter ? 'flex justify-center' : 'flex justify-start'}>{validityRow}</div>

        {/* Elevated CTA Buttons */}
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

  const handleRemindLater = useCallback(() => {
    if (campaign?._id) {
      clearCampaignFromLocalStore(campaign._id);
      markRemindLaterSession(campaign._id);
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
      className={`lch-promo-dialog m-auto bg-transparent p-0 border-0 outline-none max-h-[92dvh] overflow-y-auto overflow-x-hidden scrollbar-none ${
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
        onRemindLater={handleRemindLater}
      />
    </dialog>
  );
}

export default PromotionalPopup;
