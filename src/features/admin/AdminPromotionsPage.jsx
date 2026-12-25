import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  Copy,
  Download,
  Eye,
  Image as ImageIcon,
  Layers,
  Monitor,
  MousePointerClick,
  Palette,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { promotionsApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { formatDateTime } from '../../utils/formatters';
import { sanitizeText, validateUploadFile } from '../../utils/security';
import {
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge,
  Textarea,
} from '../../components/ui/Primitives';
import { PromotionalPopupCard, isSafePromoUrl } from '../../components/public/PromotionalPopup';

const FESTIVAL_OPTIONS = [
  { value: 'diwali', label: 'Diwali' },
  { value: 'holi', label: 'Holi' },
  { value: 'christmas', label: 'Christmas' },
  { value: 'new_year', label: 'New Year' },
  { value: 'independence_day', label: 'Independence Day' },
  { value: 'republic_day', label: 'Republic Day' },
  { value: 'eid', label: 'Eid' },
  { value: 'raksha_bandhan', label: 'Raksha Bandhan' },
  { value: 'navratri', label: 'Navratri' },
  { value: 'dussehra', label: 'Dussehra' },
  { value: 'custom', label: 'Custom Campaign' },
];

const TEMPLATE_OPTIONS = [
  { value: 'festive_spotlight', label: 'Festive Spotlight (Luxury Card)' },
  { value: 'split_banner', label: 'Split Banner (Media + Offer)' },
  { value: 'hero_card', label: 'Hero Card (Top Banner)' },
  { value: 'minimal_badge', label: 'Minimal Badge (Compact)' },
];

const OFFER_ICON_OPTIONS = [
  { value: 'users', label: 'Users / HR' },
  { value: 'code', label: 'Code / IT' },
  { value: 'megaphone', label: 'Megaphone / Marketing' },
  { value: 'shopping-cart', label: 'Cart / E-commerce' },
  { value: 'briefcase', label: 'Briefcase / Corporate' },
  { value: 'globe', label: 'Globe / Web' },
  { value: 'sparkles', label: 'Sparkles / Special' },
  { value: 'gift', label: 'Gift / Bonus' },
  { value: 'percent', label: 'Percent / Discount' },
  { value: 'award', label: 'Award / Premium' },
  { value: 'shield', label: 'Shield / Audit' },
  { value: 'zap', label: 'Zap / Fast Track' },
  { value: 'star', label: 'Star / Featured' },
  { value: 'check', label: 'Check / Included' },
];

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'expired', label: 'Expired' },
  { value: 'draft', label: 'Draft' },
  { value: 'paused', label: 'Paused' },
];

const FESTIVAL_THEME_PRESETS = {
  christmas: {
    backgroundColor: '#071A36',
    secondaryBgColor: '#0E2F5C',
    textColor: '#FFFFFF',
    accentColor: '#F5C451',
    buttonBgColor: '#16A34A',
    buttonTextColor: '#FFFFFF',
    borderColor: '#D4AF37',
  },
  diwali: {
    backgroundColor: '#1E0B2E',
    secondaryBgColor: '#3B1259',
    textColor: '#FFFBEB',
    accentColor: '#FBBF24',
    buttonBgColor: '#EA580C',
    buttonTextColor: '#FFFFFF',
    borderColor: '#F59E0B',
  },
  holi: {
    backgroundColor: '#16113A',
    secondaryBgColor: '#2E1A6B',
    textColor: '#FFFFFF',
    accentColor: '#F472B6',
    buttonBgColor: '#EC4899',
    buttonTextColor: '#FFFFFF',
    borderColor: '#38BDF8',
  },
  new_year: {
    backgroundColor: '#090D16',
    secondaryBgColor: '#162038',
    textColor: '#F8FAFC',
    accentColor: '#FACC15',
    buttonBgColor: '#0284C7',
    buttonTextColor: '#FFFFFF',
    borderColor: '#EAB308',
  },
  independence_day: {
    backgroundColor: '#0A2240',
    secondaryBgColor: '#123866',
    textColor: '#FFFFFF',
    accentColor: '#FB923C',
    buttonBgColor: '#16A34A',
    buttonTextColor: '#FFFFFF',
    borderColor: '#F97316',
  },
  republic_day: {
    backgroundColor: '#0A2240',
    secondaryBgColor: '#123866',
    textColor: '#FFFFFF',
    accentColor: '#FB923C',
    buttonBgColor: '#15803D',
    buttonTextColor: '#FFFFFF',
    borderColor: '#F97316',
  },
  eid: {
    backgroundColor: '#062C22',
    secondaryBgColor: '#0C4A38',
    textColor: '#ECFDF5',
    accentColor: '#F5C451',
    buttonBgColor: '#D97706',
    buttonTextColor: '#FFFFFF',
    borderColor: '#FBBF24',
  },
  raksha_bandhan: {
    backgroundColor: '#3B0A2A',
    secondaryBgColor: '#5C1442',
    textColor: '#FFF5F7',
    accentColor: '#FBBF24',
    buttonBgColor: '#E11D48',
    buttonTextColor: '#FFFFFF',
    borderColor: '#F59E0B',
  },
  navratri: {
    backgroundColor: '#22093B',
    secondaryBgColor: '#43126B',
    textColor: '#FFFFFF',
    accentColor: '#FB923C',
    buttonBgColor: '#EA580C',
    buttonTextColor: '#FFFFFF',
    borderColor: '#FACC15',
  },
  dussehra: {
    backgroundColor: '#2B0D0D',
    secondaryBgColor: '#4C1616',
    textColor: '#FFFBEB',
    accentColor: '#FBBF24',
    buttonBgColor: '#D97706',
    buttonTextColor: '#FFFFFF',
    borderColor: '#F59E0B',
  },
  custom: {
    backgroundColor: '#0F172A',
    secondaryBgColor: '#1E293B',
    textColor: '#F8FAFC',
    accentColor: '#38BDF8',
    buttonBgColor: '#0284C7',
    buttonTextColor: '#FFFFFF',
    borderColor: '#38BDF8',
  },
};

const DEFAULT_THEME = {
  backgroundColor: '#071A36',
  secondaryBgColor: '#0E2F5C',
  textColor: '#FFFFFF',
  accentColor: '#F5C451',
  buttonBgColor: '#16A34A',
  buttonTextColor: '#FFFFFF',
  borderColor: '#D4AF37',
  fontFamily: 'display',
  layoutAlignment: 'center',
  overlayOpacity: 0.62,
};

const FESTIVAL_STARTER_COPY = {
  diwali: {
    highlightText: 'Happy Diwali',
    title: 'Festival of Lights Business Growth Offer',
    subtitle: 'Illuminate your brand with exclusive festive savings across HR, IT, Marketing & E-Commerce.',
    discountType: 'percentage',
    discountValue: 15,
    discountLabel: 'Up to 15% OFF',
    promoCode: 'DIWALI15',
    offerItems: [
      { icon: 'users', label: 'HR & Recruitment', detail: 'Free Hiring Strategy & Talent Audit', highlight: 'FREE' },
      { icon: 'code', label: 'IT & Software', detail: 'Up to 15% OFF on Web & App Development', highlight: '15% OFF' },
      { icon: 'megaphone', label: 'Digital Marketing', detail: 'Complimentary SEO & Ad Account Review', highlight: 'BONUS' },
      { icon: 'shopping-cart', label: 'E-Commerce', detail: 'Fast-Track Store Launch & Optimization', highlight: 'SPECIAL' },
    ],
    urgencyText: 'Limited-Time Diwali Slots — First 15 Businesses Only',
    validityLabel: 'Valid throughout the Diwali festive week',
    ctaText: 'Claim Diwali Offer',
    ctaUrl: '/contact',
    secondaryCtaText: 'Call Now',
    secondaryCtaUrl: 'tel:+919258847990',
  },
  holi: {
    highlightText: 'Happy Holi',
    title: 'Splash of Growth Festive Campaign',
    subtitle: 'Add vibrant momentum to your hiring, tech stack, and digital presence this Holi.',
    discountType: 'percentage',
    discountValue: 15,
    discountLabel: 'Flat 15% OFF',
    promoCode: 'HOLI15',
    offerItems: [
      { icon: 'users', label: 'HR & Recruitment', detail: 'Zero-Cost Initial Candidate Screening', highlight: 'FREE' },
      { icon: 'code', label: 'IT & Software', detail: '15% OFF on Custom Portals & Websites', highlight: '15% OFF' },
      { icon: 'megaphone', label: 'Digital Marketing', detail: 'Festive Social & Performance Ad Setup', highlight: '15% OFF' },
      { icon: 'shopping-cart', label: 'E-Commerce', detail: 'Catalog & Conversion Rate Tune-Up', highlight: 'BONUS' },
    ],
    urgencyText: 'Colorful Savings — Offer Ends Soon',
    validityLabel: 'Valid for a limited Holi celebration window',
    ctaText: 'Grab Holi Deal',
    ctaUrl: '/contact',
    secondaryCtaText: 'Call Now',
    secondaryCtaUrl: 'tel:+919258847990',
  },
  christmas: {
    highlightText: 'Merry Christmas',
    title: 'Year-End Business Acceleration Offer',
    subtitle: 'Wrap up the year strong with special festive pricing on all LCH growth services.',
    discountType: 'percentage',
    discountValue: 20,
    discountLabel: 'Up to 20% OFF',
    promoCode: 'XMAS20',
    offerItems: [
      { icon: 'users', label: 'HR & Recruitment', detail: 'Complimentary Q1 Workforce Planning', highlight: 'FREE' },
      { icon: 'code', label: 'IT & Software', detail: '20% OFF on Website & Cloud Modernization', highlight: '20% OFF' },
      { icon: 'megaphone', label: 'Digital Marketing', detail: 'Holiday Campaign & Lead Gen Funnel', highlight: '20% OFF' },
      { icon: 'shopping-cart', label: 'E-Commerce', detail: 'End-to-End Storefront & Checkout Upgrade', highlight: 'PRIORITY' },
    ],
    urgencyText: 'Holiday Exclusive — Limited Year-End Slots',
    validityLabel: 'Valid until 31st December',
    ctaText: 'Unlock Christmas Offer',
    ctaUrl: '/contact',
    secondaryCtaText: 'Call Now',
    secondaryCtaUrl: 'tel:+919258847990',
  },
  new_year: {
    highlightText: 'Happy New Year',
    title: 'Kickstart Your Growth Journey',
    subtitle: 'Launch your New Year goals with dedicated HR, IT, Marketing & E-Commerce experts.',
    discountType: 'percentage',
    discountValue: 20,
    discountLabel: '20% OFF New Projects',
    promoCode: 'NEWYEAR20',
    offerItems: [
      { icon: 'users', label: 'HR & Recruitment', detail: 'Priority Talent Pipeline Setup', highlight: 'BONUS' },
      { icon: 'code', label: 'IT & Software', detail: '20% OFF on New Web & SaaS Builds', highlight: '20% OFF' },
      { icon: 'megaphone', label: 'Digital Marketing', detail: 'Full-Funnel Growth Roadmap & Audit', highlight: 'FREE' },
      { icon: 'shopping-cart', label: 'E-Commerce', detail: 'Omnichannel Store Scaling Package', highlight: '20% OFF' },
    ],
    urgencyText: 'New Year Kickoff — Book Before Slots Fill',
    validityLabel: 'Valid for Q1 kickoff bookings',
    ctaText: 'Start New Year Strong',
    ctaUrl: '/contact',
    secondaryCtaText: 'Call Now',
    secondaryCtaUrl: 'tel:+919258847990',
  },
  independence_day: {
    highlightText: 'Independence Day',
    title: 'Empower Your Business Freedom',
    subtitle: 'Celebrate self-reliance with special savings across our core enterprise services.',
    discountType: 'percentage',
    discountValue: 15,
    discountLabel: '15% OFF',
    promoCode: 'FREEDOM15',
    offerItems: [
      { icon: 'users', label: 'HR & Recruitment', detail: 'Free Hiring Consultation for Growing Teams', highlight: 'FREE' },
      { icon: 'code', label: 'IT & Software', detail: '15% OFF on Custom Web Applications', highlight: '15% OFF' },
      { icon: 'megaphone', label: 'Digital Marketing', detail: 'Local & National SEO Boost Package', highlight: '15% OFF' },
      { icon: 'shopping-cart', label: 'E-Commerce', detail: 'Made-for-India D2C Store Launch', highlight: 'SPECIAL' },
    ],
    urgencyText: 'Limited-Time Independence Week Benefit',
    validityLabel: 'Valid during Independence Week',
    ctaText: 'Claim Festive Benefit',
    ctaUrl: '/contact',
    secondaryCtaText: 'Call Now',
    secondaryCtaUrl: 'tel:+919258847990',
  },
  republic_day: {
    highlightText: 'Republic Day',
    title: 'Build With Pride & Precision',
    subtitle: 'Special Republic Day corporate packages for ambitious Indian businesses.',
    discountType: 'percentage',
    discountValue: 15,
    discountLabel: '15% OFF',
    promoCode: 'REPUBLIC15',
    offerItems: [
      { icon: 'users', label: 'HR & Recruitment', detail: 'Dedicated Recruitment Discovery Call', highlight: 'FREE' },
      { icon: 'code', label: 'IT & Software', detail: '15% OFF on Enterprise Web & CRM', highlight: '15% OFF' },
      { icon: 'megaphone', label: 'Digital Marketing', detail: 'Brand Visibility & Performance Audit', highlight: 'FREE' },
      { icon: 'shopping-cart', label: 'E-Commerce', detail: 'High-Speed Storefront Optimization', highlight: '15% OFF' },
    ],
    urgencyText: 'Republic Day Special — Limited Business Slots',
    validityLabel: 'Valid through Republic Day week',
    ctaText: 'Book Consultation',
    ctaUrl: '/contact',
    secondaryCtaText: 'Call Now',
    secondaryCtaUrl: 'tel:+919258847990',
  },
  eid: {
    highlightText: 'Eid Mubarak',
    title: 'Festive Prosperity & Growth Offer',
    subtitle: 'Share the joy of progress with exclusive Eid savings on digital and talent solutions.',
    discountType: 'percentage',
    discountValue: 15,
    discountLabel: 'Up to 15% OFF',
    promoCode: 'EID15',
    offerItems: [
      { icon: 'users', label: 'HR & Recruitment', detail: 'Complimentary Role Scoping & Sourcing Plan', highlight: 'FREE' },
      { icon: 'code', label: 'IT & Software', detail: '15% OFF on Website & Portal Projects', highlight: '15% OFF' },
      { icon: 'megaphone', label: 'Digital Marketing', detail: 'Festive Campaign Strategy & Creative Kit', highlight: 'BONUS' },
      { icon: 'shopping-cart', label: 'E-Commerce', detail: 'Mobile-First Storefront & Payment Setup', highlight: '15% OFF' },
    ],
    urgencyText: 'Eid Special — Limited New Client Slots',
    validityLabel: 'Valid during the Eid festive window',
    ctaText: 'Claim Eid Offer',
    ctaUrl: '/contact',
    secondaryCtaText: 'Call Now',
    secondaryCtaUrl: 'tel:+919258847990',
  },
  raksha_bandhan: {
    highlightText: 'Raksha Bandhan',
    title: 'Stronger Partnerships, Faster Growth',
    subtitle: 'Trusted HR, IT, Marketing & E-Commerce support with special festive benefits.',
    discountType: 'percentage',
    discountValue: 15,
    discountLabel: '15% OFF',
    promoCode: 'RAKHI15',
    offerItems: [
      { icon: 'users', label: 'HR & Recruitment', detail: 'Free Talent Pipeline & Retention Review', highlight: 'FREE' },
      { icon: 'code', label: 'IT & Software', detail: '15% OFF on Website Redesign & Speed', highlight: '15% OFF' },
      { icon: 'megaphone', label: 'Digital Marketing', detail: 'Targeted Lead Gen Campaign Setup', highlight: '15% OFF' },
      { icon: 'shopping-cart', label: 'E-Commerce', detail: 'Festive Gift & Bundle Store Setup', highlight: 'BONUS' },
    ],
    urgencyText: 'Limited Rakhi Week Offer for New Partners',
    validityLabel: 'Valid through Raksha Bandhan week',
    ctaText: 'Claim Partner Offer',
    ctaUrl: '/contact',
    secondaryCtaText: 'Call Now',
    secondaryCtaUrl: 'tel:+919258847990',
  },
  navratri: {
    highlightText: 'Shubh Navratri',
    title: 'Nine Nights of Business Momentum',
    subtitle: 'Power up your brand before peak festive demand with LCH growth solutions.',
    discountType: 'percentage',
    discountValue: 15,
    discountLabel: 'Up to 15% OFF',
    promoCode: 'NAVRATRI15',
    offerItems: [
      { icon: 'users', label: 'HR & Recruitment', detail: 'Fast-Track Festive & Core Hiring Support', highlight: 'PRIORITY' },
      { icon: 'code', label: 'IT & Software', detail: '15% OFF on High-Converting Websites', highlight: '15% OFF' },
      { icon: 'megaphone', label: 'Digital Marketing', detail: 'Peak-Season Paid Ads & SEO Sprint', highlight: '15% OFF' },
      { icon: 'shopping-cart', label: 'E-Commerce', detail: 'Festive Checkout & Catalog Readiness', highlight: 'BONUS' },
    ],
    urgencyText: 'Navratri Special — Book Early for Peak Season',
    validityLabel: 'Valid across all 9 days of Navratri',
    ctaText: 'Book Festive Slot',
    ctaUrl: '/contact',
    secondaryCtaText: 'Call Now',
    secondaryCtaUrl: 'tel:+919258847990',
  },
  dussehra: {
    highlightText: 'Happy Dussehra',
    title: 'Victory Over Growth Bottlenecks',
    subtitle: 'Conquer hiring, tech, and marketing hurdles with special Dussehra benefits.',
    discountType: 'percentage',
    discountValue: 15,
    discountLabel: '15% OFF',
    promoCode: 'DUSSEHRA15',
    offerItems: [
      { icon: 'users', label: 'HR & Recruitment', detail: 'Free Hiring Strategy & JD Optimization', highlight: 'FREE' },
      { icon: 'code', label: 'IT & Software', detail: '15% OFF on Custom Software & Web', highlight: '15% OFF' },
      { icon: 'megaphone', label: 'Digital Marketing', detail: 'Conversion Funnel & Analytics Audit', highlight: 'FREE' },
      { icon: 'shopping-cart', label: 'E-Commerce', detail: 'Scalable D2C Storefront Launch', highlight: '15% OFF' },
    ],
    urgencyText: 'Dussehra Exclusive — Limited Slots Remaining',
    validityLabel: 'Valid during Dussehra celebrations',
    ctaText: 'Claim Dussehra Offer',
    ctaUrl: '/contact',
    secondaryCtaText: 'Call Now',
    secondaryCtaUrl: 'tel:+919258847990',
  },
  custom: {
    highlightText: 'Special Offer',
    title: 'Business Growth Campaign',
    subtitle: 'Accelerate your business with tailored HR, IT, Digital Marketing & E-Commerce solutions.',
    discountType: 'percentage',
    discountValue: 15,
    discountLabel: 'Up to 15% OFF',
    promoCode: 'LCHGROW15',
    offerItems: [
      { icon: 'users', label: 'HR & Recruitment', detail: 'Free Hiring Requirement Discussion', highlight: 'FREE' },
      { icon: 'code', label: 'IT & Software', detail: 'Up to 15% OFF on Website Development', highlight: '15% OFF' },
      { icon: 'megaphone', label: 'Digital Marketing', detail: 'Complimentary Growth & SEO Audit', highlight: 'BONUS' },
      { icon: 'shopping-cart', label: 'E-Commerce', detail: 'End-to-End Online Store Launch', highlight: 'SPECIAL' },
    ],
    urgencyText: 'Limited-Time Growth Benefits for New Clients',
    validityLabel: 'Valid for a limited promotional window',
    ctaText: 'Book Your Slot Now',
    ctaUrl: '/contact',
    secondaryCtaText: 'Call Now',
    secondaryCtaUrl: 'tel:+919258847990',
  },
};

function toLocalInputValue(isoOrDate) {
  const d = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function createEmptyForm() {
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 86400000);
  return {
    festivalType: 'diwali',
    template: 'festive_spotlight',
    status: 'draft',
    priority: 10,
    title: 'Business Growth Campaign',
    highlightText: 'Festive',
    subtitle: 'Something Special Is Here This Festive Season!',
    description: '',
    discountType: 'percentage',
    discountValue: 15,
    discountLabel: '',
    promoCode: '',
    offerItems: [
      {
        icon: 'users',
        label: 'HR & Recruitment',
        detail: 'Free Hiring Requirement Discussion',
        highlight: '',
      },
      {
        icon: 'code',
        label: 'IT & Software Development',
        detail: 'Up to 15% OFF on Website Development',
        highlight: '15% OFF',
      },
    ],
    urgencyText: 'Limited-Time Festive Benefits for New Clients',
    validityLabel: 'Valid for a limited festive window',
    ctaText: 'Book Your Slot Now',
    ctaUrl: '/contact',
    secondaryCtaText: 'Call Now',
    secondaryCtaUrl: 'tel:+919258847990',
    bannerImage: null,
    startsAt: toLocalInputValue(now),
    expiresAt: toLocalInputValue(nextWeek),
    displayFrequency: 'once_per_campaign',
    cooldownDays: 7,
    delaySeconds: 1.5,
    targetAudience: 'all',
    showCountdown: true,
    showRemindLater: true,
    enableQuickCallback: false,
    theme: { ...DEFAULT_THEME, ...FESTIVAL_THEME_PRESETS.diwali },
  };
}

function computeLifecycleStatus(promo) {
  if (promo?.lifecycleStatus) return promo.lifecycleStatus;
  if (promo?.status === 'draft') return 'draft';
  if (promo?.status === 'paused') return 'paused';
  const now = Date.now();
  const start = promo?.startsAt ? new Date(promo.startsAt).getTime() : 0;
  const end = promo?.expiresAt ? new Date(promo.expiresAt).getTime() : Infinity;
  if (now < start) return 'scheduled';
  if (now >= end) return 'expired';
  return 'active';
}

function formatCtr(impressions, clicks) {
  const imp = Number(impressions || 0);
  const clk = Number(clicks || 0);
  if (imp <= 0) return '0.0%';
  return `${((clk / imp) * 100).toFixed(1)}%`;
}

export function AdminPromotionsPage() {
  const toast = useToast();
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [quickPreviewPromo, setQuickPreviewPromo] = useState(null);

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [generatingBanner, setGeneratingBanner] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [previewMode, setPreviewMode] = useState('desktop');

  const loadPromotions = useCallback(() => {
    setLoading(true);
    promotionsApi
      .list()
      .then((res) => {
        const list = res?.data?.promotions || res?.data?.campaigns || res?.data || [];
        setPromotions(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        toast.error('Failed to load promotions', extractApiError(err));
      })
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => {
    loadPromotions();
    const onRefresh = () => loadPromotions();
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, [loadPromotions]);

  const filteredPromotions = useMemo(() => {
    if (statusFilter === 'all') return promotions;
    return promotions.filter((p) => computeLifecycleStatus(p) === statusFilter);
  }, [promotions, statusFilter]);

  const stats = useMemo(() => {
    let active = 0;
    let impressions = 0;
    let clicks = 0;
    for (const p of promotions) {
      if (computeLifecycleStatus(p) === 'active') active += 1;
      impressions += Number(p?.metrics?.impressions || 0);
      clicks += Number(p?.metrics?.clicks || 0);
    }
    return {
      total: promotions.length,
      active,
      impressions,
      ctr: formatCtr(impressions, clicks),
    };
  }, [promotions]);

  const openCreate = () => {
    setEditingId(null);
    setForm(createEmptyForm());
    setFormErrors({});
    setAiPrompt('');
    setEditorOpen(true);
  };

  const openEdit = (promo) => {
    setEditingId(promo._id);
    setForm({
      festivalType: promo.festivalType || 'custom',
      template: promo.template || 'festive_spotlight',
      status: promo.status || 'draft',
      priority: promo.priority ?? 0,
      title: promo.title || '',
      highlightText: promo.highlightText || '',
      subtitle: promo.subtitle || '',
      description: promo.description || '',
      discountType: promo.discountType || 'none',
      discountValue: promo.discountValue ?? 0,
      discountLabel: promo.discountLabel || '',
      promoCode: promo.promoCode || '',
      offerItems: Array.isArray(promo.offerItems) ? promo.offerItems.map((i) => ({ ...i })) : [],
      urgencyText: promo.urgencyText || '',
      validityLabel: promo.validityLabel || '',
      ctaText: promo.ctaText || '',
      ctaUrl: promo.ctaUrl || '',
      secondaryCtaText: promo.secondaryCtaText || '',
      secondaryCtaUrl: promo.secondaryCtaUrl || '',
      bannerImage: promo.bannerImage || null,
      startsAt: toLocalInputValue(promo.startsAt),
      expiresAt: toLocalInputValue(promo.expiresAt),
      displayFrequency: promo.displayFrequency || 'once_per_campaign',
      cooldownDays: promo.cooldownDays ?? 7,
      delaySeconds: promo.delaySeconds ?? 1.5,
      targetAudience: promo.targetAudience || 'all',
      showCountdown: promo.showCountdown ?? true,
      showRemindLater: promo.showRemindLater ?? true,
      enableQuickCallback: promo.enableQuickCallback ?? false,
      theme: { ...DEFAULT_THEME, ...(promo.theme || {}) },
    });
    setFormErrors({});
    setAiPrompt('');
    setEditorOpen(true);
  };

  const openDuplicate = (promo) => {
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 86400000);
    setEditingId(null);
    setForm({
      festivalType: promo.festivalType || 'custom',
      template: promo.template || 'festive_spotlight',
      status: 'draft',
      priority: promo.priority ?? 0,
      title: promo.title ? `${promo.title} (Copy)` : '',
      highlightText: promo.highlightText || '',
      subtitle: promo.subtitle || '',
      description: promo.description || '',
      discountType: promo.discountType || 'none',
      discountValue: promo.discountValue ?? 0,
      discountLabel: promo.discountLabel || '',
      promoCode: promo.promoCode || '',
      offerItems: Array.isArray(promo.offerItems) ? promo.offerItems.map((i) => ({ ...i })) : [],
      urgencyText: promo.urgencyText || '',
      validityLabel: promo.validityLabel || '',
      ctaText: promo.ctaText || '',
      ctaUrl: promo.ctaUrl || '',
      secondaryCtaText: promo.secondaryCtaText || '',
      secondaryCtaUrl: promo.secondaryCtaUrl || '',
      bannerImage: promo.bannerImage ? { ...promo.bannerImage } : null,
      startsAt: toLocalInputValue(now),
      expiresAt: toLocalInputValue(nextWeek),
      displayFrequency: promo.displayFrequency || 'once_per_campaign',
      cooldownDays: promo.cooldownDays ?? 7,
      delaySeconds: promo.delaySeconds ?? 1.5,
      targetAudience: promo.targetAudience || 'all',
      showCountdown: promo.showCountdown ?? true,
      showRemindLater: promo.showRemindLater ?? true,
      enableQuickCallback: promo.enableQuickCallback ?? false,
      theme: { ...DEFAULT_THEME, ...(promo.theme || {}) },
    });
    setFormErrors({});
    setAiPrompt('');
    setEditorOpen(true);
    toast.success('Campaign cloned into new draft');
  };

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (formErrors[key]) {
      setFormErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const updateThemeField = (key, value) => {
    setForm((prev) => ({
      ...prev,
      theme: { ...prev.theme, [key]: value },
    }));
  };

  const applyFestivalPreset = (festival) => {
    const preset = FESTIVAL_THEME_PRESETS[festival];
    if (preset) {
      setForm((prev) => ({
        ...prev,
        theme: { ...prev.theme, ...preset },
      }));
      toast.success('Theme preset applied');
    }
  };

  const loadStarterCopy = () => {
    const copy = FESTIVAL_STARTER_COPY[form.festivalType] || FESTIVAL_STARTER_COPY.custom;
    const preset = FESTIVAL_THEME_PRESETS[form.festivalType];
    setForm((prev) => ({
      ...prev,
      title: copy.title,
      highlightText: copy.highlightText,
      subtitle: copy.subtitle,
      discountType: copy.discountType,
      discountValue: copy.discountValue,
      discountLabel: copy.discountLabel,
      promoCode: copy.promoCode,
      offerItems: copy.offerItems.map((item) => ({ ...item })),
      urgencyText: copy.urgencyText,
      validityLabel: copy.validityLabel,
      ctaText: copy.ctaText,
      ctaUrl: copy.ctaUrl,
      secondaryCtaText: copy.secondaryCtaText,
      secondaryCtaUrl: copy.secondaryCtaUrl,
      theme: preset ? { ...prev.theme, ...preset } : prev.theme,
    }));
    setFormErrors((prev) => ({
      ...prev,
      title: undefined,
      ctaText: undefined,
      ctaUrl: undefined,
      secondaryCtaUrl: undefined,
    }));
    toast.success(`Loaded starter copy for ${form.festivalType.replace('_', ' ')}`);
  };

  const handleDownloadPoster = () => {
    try {
      const width = 1200;
      const height = 900;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        toast.error('Canvas is not supported in this browser');
        return;
      }

      const theme = { ...DEFAULT_THEME, ...(form.theme || {}) };
      const roundRectPath = (x, y, w, h, r) => {
        const radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, radius);
        ctx.arcTo(x, y + h, x, y, radius);
        ctx.arcTo(x, y, x + w, y, radius);
        ctx.closePath();
      };

      const wrapLines = (text, maxWidth, font, maxLines = 3) => {
        if (!text) return [];
        ctx.font = font;
        const words = String(text).trim().split(/\s+/);
        const lines = [];
        let current = '';
        for (const word of words) {
          const test = current ? `${current} ${word}` : word;
          if (ctx.measureText(test).width <= maxWidth) {
            current = test;
          } else {
            if (current) lines.push(current);
            current = word;
            if (lines.length >= maxLines) break;
          }
        }
        if (current && lines.length < maxLines) lines.push(current);
        return lines;
      };

      // Background gradient
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, theme.backgroundColor);
      bgGrad.addColorStop(1, theme.secondaryBgColor);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle radial glow
      const glow = ctx.createRadialGradient(width * 0.5, height * 0.25, 40, width * 0.5, height * 0.25, 580);
      glow.addColorStop(0, `${theme.accentColor}28`);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Outer border frame
      roundRectPath(28, 28, width - 56, height - 56, 28);
      ctx.strokeStyle = theme.borderColor;
      ctx.lineWidth = 3;
      ctx.stroke();

      roundRectPath(40, 40, width - 80, height - 80, 20);
      ctx.strokeStyle = `${theme.borderColor}44`;
      ctx.lineWidth = 1;
      ctx.stroke();

      // LCH Header bar
      ctx.fillStyle = theme.accentColor;
      ctx.font = '700 20px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('LEADING CAREERS HUB (LCH)', 72, 84);

      const festivalLabel = String(form.festivalType || 'custom').replace(/_/g, ' ').toUpperCase();
      ctx.font = '600 15px Inter, system-ui, sans-serif';
      const festTextWidth = ctx.measureText(festivalLabel).width;
      roundRectPath(72, 108, festTextWidth + 28, 30, 15);
      ctx.fillStyle = `${theme.accentColor}24`;
      ctx.fill();
      ctx.strokeStyle = `${theme.accentColor}88`;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = theme.accentColor;
      ctx.fillText(festivalLabel, 86, 123);

      // Discount badge top-right
      let discountText = (form.discountLabel || '').trim();
      if (!discountText && form.discountType !== 'none' && Number(form.discountValue) > 0) {
        discountText =
          form.discountType === 'percentage'
            ? `${form.discountValue}% OFF`
            : `₹${form.discountValue} OFF`;
      }
      if (discountText) {
        ctx.font = '800 22px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        const badgeW = Math.max(170, ctx.measureText(discountText).width + 44);
        const badgeX = width - 72 - badgeW;
        roundRectPath(badgeX, 68, badgeW, 54, 14);
        ctx.fillStyle = theme.buttonBgColor;
        ctx.fill();
        ctx.strokeStyle = theme.accentColor;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = theme.buttonTextColor;
        ctx.textAlign = 'center';
        ctx.fillText(discountText, badgeX + badgeW / 2, 95);
        ctx.textAlign = 'left';
      }

      // Highlight + Title + Subtitle
      let cursorY = 185;
      if (form.highlightText) {
        ctx.fillStyle = theme.accentColor;
        ctx.font = '700 28px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        ctx.fillText(form.highlightText.toUpperCase(), 72, cursorY);
        cursorY += 48;
      }

      const titleFont = '800 46px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      const titleLines = wrapLines(form.title || 'Promotional Campaign', width - 144, titleFont, 2);
      ctx.fillStyle = theme.textColor;
      ctx.font = titleFont;
      for (const line of titleLines) {
        ctx.fillText(line, 72, cursorY);
        cursorY += 54;
      }

      if (form.subtitle) {
        const subFont = '500 22px Inter, system-ui, sans-serif';
        const subLines = wrapLines(form.subtitle, width - 144, subFont, 2);
        ctx.fillStyle = `${theme.textColor}CC`;
        ctx.font = subFont;
        cursorY += 4;
        for (const line of subLines) {
          ctx.fillText(line, 72, cursorY);
          cursorY += 30;
        }
      }

      // Promo Code pill
      if (form.promoCode) {
        cursorY += 10;
        const codeText = `USE CODE: ${String(form.promoCode).toUpperCase()}`;
        ctx.font = '700 19px monospace';
        const pillW = ctx.measureText(codeText).width + 44;
        roundRectPath(72, cursorY, pillW, 42, 10);
        ctx.fillStyle = `${theme.accentColor}1E`;
        ctx.fill();
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = theme.accentColor;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = theme.accentColor;
        ctx.fillText(codeText, 94, cursorY + 21);
        cursorY += 58;
      } else {
        cursorY += 16;
      }

      // Offer items (up to 4 in 2x2 grid)
      const items = (form.offerItems || []).filter((i) => i.label).slice(0, 4);
      if (items.length > 0) {
        const gridTop = Math.max(cursorY + 6, 390);
        const cardW = (width - 144 - 24) / 2;
        const cardH = 140;
        items.forEach((item, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const x = 72 + col * (cardW + 24);
          const y = gridTop + row * (cardH + 20);

          roundRectPath(x, y, cardW, cardH, 16);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
          ctx.fill();
          ctx.strokeStyle = `${theme.borderColor}66`;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = theme.accentColor;
          ctx.font = '700 21px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
          ctx.fillText(item.label, x + 22, y + 36);

          if (item.highlight) {
            ctx.font = '700 13px Inter, system-ui, sans-serif';
            const hw = ctx.measureText(item.highlight).width + 20;
            roundRectPath(x + cardW - hw - 18, y + 20, hw, 26, 13);
            ctx.fillStyle = theme.buttonBgColor;
            ctx.fill();
            ctx.fillStyle = theme.buttonTextColor;
            ctx.textAlign = 'center';
            ctx.fillText(item.highlight, x + cardW - hw / 2 - 18, y + 33);
            ctx.textAlign = 'left';
          }

          const detailFont = '400 17px Inter, system-ui, sans-serif';
          const detailLines = wrapLines(item.detail || '', cardW - 44, detailFont, 2);
          ctx.fillStyle = `${theme.textColor}DD`;
          ctx.font = detailFont;
          detailLines.forEach((dl, dIdx) => {
            ctx.fillText(dl, x + 22, y + 76 + dIdx * 24);
          });
        });
      }

      // Footer bar (urgency, validity, CTA)
      const footerY = height - 122;
      if (form.urgencyText) {
        ctx.fillStyle = theme.accentColor;
        ctx.font = '700 19px Inter, system-ui, sans-serif';
        ctx.fillText(form.urgencyText, 72, footerY);
      }
      if (form.validityLabel) {
        ctx.fillStyle = `${theme.textColor}B3`;
        ctx.font = '400 16px Inter, system-ui, sans-serif';
        ctx.fillText(form.validityLabel, 72, footerY + 32);
      }

      const ctaLabel = form.ctaText || 'Book Your Slot Now';
      ctx.font = '700 20px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
      const ctaW = Math.max(220, ctx.measureText(ctaLabel).width + 56);
      const ctaX = width - 72 - ctaW;
      roundRectPath(ctaX, footerY - 12, ctaW, 56, 14);
      ctx.fillStyle = theme.buttonBgColor;
      ctx.fill();
      ctx.fillStyle = theme.buttonTextColor;
      ctx.textAlign = 'center';
      ctx.fillText(ctaLabel, ctaX + ctaW / 2, footerY + 16);
      ctx.textAlign = 'left';

      const filename = `${String(form.festivalType || 'campaign').toLowerCase()}-poster.png`;
      canvas.toBlob((blob) => {
        if (!blob) {
          toast.error('Could not generate poster PNG');
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        toast.success(`Downloaded ${filename}`);
      }, 'image/png');
    } catch (err) {
      toast.error('Poster download failed', err?.message || 'Unexpected canvas error');
    }
  };

  const handleFestivalChange = (nextFestival) => {
    const preset = FESTIVAL_THEME_PRESETS[nextFestival];
    setForm((prev) => ({
      ...prev,
      festivalType: nextFestival,
      theme: !editingId && preset ? { ...prev.theme, ...preset } : prev.theme,
    }));
    if (formErrors.festivalType) {
      setFormErrors((prev) => ({ ...prev, festivalType: undefined }));
    }
  };

  const addOfferItem = () => {
    setForm((prev) => ({
      ...prev,
      offerItems: [
        ...prev.offerItems,
        { icon: 'sparkles', label: '', detail: '', highlight: '' },
      ],
    }));
  };

  const updateOfferItem = (idx, key, value) => {
    setForm((prev) => ({
      ...prev,
      offerItems: prev.offerItems.map((item, i) => (i === idx ? { ...item, [key]: value } : item)),
    }));
  };

  const removeOfferItem = (idx) => {
    setForm((prev) => ({
      ...prev,
      offerItems: prev.offerItems.filter((_, i) => i !== idx),
    }));
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const check = await validateUploadFile(file, 'image');
    if (!check.valid) {
      toast.error('Invalid image file', check.error);
      return;
    }

    setUploadingBanner(true);
    try {
      const res = await promotionsApi.uploadBanner(file);
      const bannerImage = res?.data?.bannerImage || res?.bannerImage;
      if (bannerImage?.url) {
        updateField('bannerImage', bannerImage);
        toast.success('Banner uploaded to ImageKit');
      } else {
        toast.error('Upload succeeded but no banner URL was returned');
      }
    } catch (err) {
      toast.error('Banner upload failed', extractApiError(err));
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleGenerateBanner = async () => {
    setGeneratingBanner(true);
    try {
      const res = await promotionsApi.generateBanner({
        prompt: sanitizeText(aiPrompt, 500) || `${form.festivalType} corporate promotional banner`,
        festivalType: form.festivalType,
        title: sanitizeText(form.title, 120),
        style: form.template,
        campaignId: editingId || undefined,
      });
      const bannerImage = res?.data?.bannerImage || res?.bannerImage;
      if (bannerImage?.url) {
        updateField('bannerImage', bannerImage);
        toast.success('AI banner generated & saved');
      }
    } catch (err) {
      toast.error('AI banner generation unavailable', extractApiError(err));
    } finally {
      setGeneratingBanner(false);
    }
  };

  const validateForm = () => {
    const errs = {};
    if (!sanitizeText(form.title, 140)) {
      errs.title = 'Campaign title is required.';
    }
    if (!form.startsAt) {
      errs.startsAt = 'Start date & time is required.';
    }
    if (!form.expiresAt) {
      errs.expiresAt = 'Expiry date & time is required.';
    }
    if (form.startsAt && form.expiresAt) {
      const start = new Date(form.startsAt).getTime();
      const end = new Date(form.expiresAt).getTime();
      if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
        errs.expiresAt = 'Expiry must be after the start date & time.';
      }
    }
    if (!sanitizeText(form.ctaText, 60)) {
      errs.ctaText = 'Primary CTA button text is required.';
    }
    if (!isSafePromoUrl(form.ctaUrl)) {
      errs.ctaUrl = 'Enter a valid https://, http://, /, tel:, or mailto: URL.';
    }
    if (form.secondaryCtaText && !isSafePromoUrl(form.secondaryCtaUrl)) {
      errs.secondaryCtaUrl = 'Enter a valid https://, http://, /, tel:, or mailto: URL.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error('Please fix the highlighted form errors');
      return;
    }

    const payload = {
      festivalType: form.festivalType,
      template: form.template,
      status: form.status,
      priority: Number(form.priority || 0),
      title: sanitizeText(form.title, 140),
      highlightText: sanitizeText(form.highlightText, 80),
      subtitle: sanitizeText(form.subtitle, 200),
      description: sanitizeText(form.description, 600),
      discountType: form.discountType,
      discountValue: Number(form.discountValue || 0),
      discountLabel: sanitizeText(form.discountLabel, 60),
      promoCode: sanitizeText(form.promoCode, 40).toUpperCase(),
      offerItems: form.offerItems
        .filter((i) => sanitizeText(i.label, 80))
        .map((i) => ({
          icon: i.icon || 'sparkles',
          label: sanitizeText(i.label, 80),
          detail: sanitizeText(i.detail, 180),
          highlight: sanitizeText(i.highlight, 40),
        })),
      urgencyText: sanitizeText(form.urgencyText, 160),
      validityLabel: sanitizeText(form.validityLabel, 120),
      ctaText: sanitizeText(form.ctaText, 60),
      ctaUrl: String(form.ctaUrl || '').trim(),
      secondaryCtaText: sanitizeText(form.secondaryCtaText, 60),
      secondaryCtaUrl: String(form.secondaryCtaUrl || '').trim(),
      bannerImage: form.bannerImage || undefined,
      startsAt: new Date(form.startsAt).toISOString(),
      expiresAt: new Date(form.expiresAt).toISOString(),
      displayFrequency: form.displayFrequency,
      cooldownDays: Number(form.cooldownDays || 7),
      delaySeconds: Number(form.delaySeconds ?? 1.5),
      targetAudience: form.targetAudience,
      showCountdown: Boolean(form.showCountdown),
      showRemindLater: Boolean(form.showRemindLater),
      enableQuickCallback: Boolean(form.enableQuickCallback),
      theme: {
        ...form.theme,
        overlayOpacity: Number(form.theme.overlayOpacity ?? 0.62),
      },
    };

    setSaving(true);
    try {
      if (editingId) {
        await promotionsApi.update(editingId, payload);
        toast.success('Campaign updated');
      } else {
        await promotionsApi.create(payload);
        toast.success('Campaign created');
      }
      setEditorOpen(false);
      loadPromotions();
    } catch (err) {
      toast.error('Failed to save campaign', extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (promo, nextStatus) => {
    setBusyId(promo._id);
    try {
      await promotionsApi.updateStatus(promo._id, nextStatus);
      toast.success(`Campaign marked ${nextStatus}`);
      loadPromotions();
    } catch (err) {
      toast.error('Status update failed', extractApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    try {
      await promotionsApi.remove(deleteTarget._id);
      toast.success('Campaign deleted');
      setDeleteTarget(null);
      loadPromotions();
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  // Live preview object
  const previewCampaign = useMemo(
    () => ({
      ...form,
      _id: editingId || 'preview',
    }),
    [form, editingId]
  );

  if (editorOpen) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Promotions Studio"
          title={editingId ? 'Edit Promotional Campaign' : 'Create Promotional Campaign'}
          description="Configure festival offers, scheduling, targeting, and customize the live popup card."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={() => setEditorOpen(false)}>
                <ArrowLeft className="h-4 w-4" /> Back to Campaigns
              </Button>
              <Button variant="primary" loading={saving} onClick={handleSave}>
                {editingId ? 'Save Changes' : 'Create Campaign'}
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left: Configuration Form */}
          <form onSubmit={handleSave} className="lg:col-span-7 space-y-5">
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-surface-border dark:border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-brand-azure dark:text-brand-sky" />
                  <h2 className="font-display text-sm font-semibold text-obsidian-900 dark:text-white">
                    Campaign Identity & Template
                  </h2>
                </div>
                {FESTIVAL_THEME_PRESETS[form.festivalType] && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => applyFestivalPreset(form.festivalType)}
                  >
                    <Palette className="h-3.5 w-3.5" /> Apply {form.festivalType.replace('_', ' ')} Palette
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Select
                        label="Festival / Occasion"
                        value={form.festivalType}
                        onChange={(e) => handleFestivalChange(e.target.value)}
                      >
                        {FESTIVAL_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={loadStarterCopy}
                      title="Populate authentic LCH starter copy for the selected festival"
                      className="shrink-0"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Load Starter Copy
                    </Button>
                  </div>
                  {FESTIVAL_THEME_PRESETS[form.festivalType] && (
                    <div
                      className="flex items-center gap-1.5 pt-0.5"
                      title="Festival theme palette preview"
                    >
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Palette:
                      </span>
                      <div className="flex items-center gap-1">
                        {[
                          ['Background', FESTIVAL_THEME_PRESETS[form.festivalType].backgroundColor],
                          ['Secondary', FESTIVAL_THEME_PRESETS[form.festivalType].secondaryBgColor],
                          ['Accent', FESTIVAL_THEME_PRESETS[form.festivalType].accentColor],
                          ['Button', FESTIVAL_THEME_PRESETS[form.festivalType].buttonBgColor],
                          ['Text', FESTIVAL_THEME_PRESETS[form.festivalType].textColor],
                          ['Border', FESTIVAL_THEME_PRESETS[form.festivalType].borderColor],
                        ].map(([name, color]) => (
                          <span
                            key={name}
                            title={`${name}: ${color}`}
                            className="h-3.5 w-3.5 rounded-full border border-black/15 dark:border-white/25"
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <Select
                  label="Popup Template"
                  value={form.template}
                  onChange={(e) => updateField('template', e.target.value)}
                >
                  {TEMPLATE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Gold / Accent Highlight Phrase"
                  placeholder="e.g. Diwali, Christmas, Year-End"
                  value={form.highlightText}
                  onChange={(e) => updateField('highlightText', e.target.value)}
                />
                <Input
                  label="Main Headline *"
                  placeholder="e.g. Business Growth Campaign"
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  error={formErrors.title}
                />
              </div>

              <Input
                label="Subtitle / Festive Tagline"
                placeholder="e.g. Something Special Is Here This Festive Season!"
                value={form.subtitle}
                onChange={(e) => updateField('subtitle', e.target.value)}
              />

              <Textarea
                label="Optional Description"
                rows={2}
                placeholder="Short supporting copy shown beneath the headline..."
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
              />
            </Card>

            {/* Offer Items Builder */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-surface-border dark:border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-brand-azure dark:text-brand-sky" />
                  <h2 className="font-display text-sm font-semibold text-obsidian-900 dark:text-white">
                    Offer Highlights & Discount
                  </h2>
                </div>
                <Button type="button" size="sm" variant="secondary" onClick={addOfferItem}>
                  <Plus className="h-3.5 w-3.5" /> Add Offer Row
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Select
                  label="Discount Type"
                  value={form.discountType}
                  onChange={(e) => updateField('discountType', e.target.value)}
                >
                  <option value="none">None</option>
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (₹)</option>
                </Select>
                <Input
                  label="Discount Value"
                  type="number"
                  min={0}
                  value={form.discountValue}
                  onChange={(e) => updateField('discountValue', e.target.value)}
                />
                <Input
                  label="Custom Discount Badge"
                  placeholder="e.g. Up to 15% OFF"
                  value={form.discountLabel}
                  onChange={(e) => updateField('discountLabel', e.target.value)}
                />
                <Input
                  label="Promo Code"
                  placeholder="e.g. FESTIVE15"
                  value={form.promoCode}
                  onChange={(e) => updateField('promoCode', e.target.value.toUpperCase())}
                  className="font-mono uppercase"
                />
              </div>

              <div className="space-y-3">
                {form.offerItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-surface-border bg-surface-canvas/60 p-3 dark:border-white/10 dark:bg-obsidian-950/60 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Offer Row #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeOfferItem(idx)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 transition"
                        aria-label={`Remove offer row ${idx + 1}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Select
                        label="Icon"
                        value={item.icon || 'sparkles'}
                        onChange={(e) => updateOfferItem(idx, 'icon', e.target.value)}
                      >
                        {OFFER_ICON_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </Select>
                      <Input
                        label="Vertical / Title"
                        placeholder="e.g. HR & Recruitment"
                        value={item.label}
                        onChange={(e) => updateOfferItem(idx, 'label', e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <Input
                          label="Offer Detail"
                          placeholder="e.g. Free Hiring Requirement Discussion"
                          value={item.detail}
                          onChange={(e) => updateOfferItem(idx, 'detail', e.target.value)}
                        />
                      </div>
                      <Input
                        label="Highlight Tag"
                        placeholder="e.g. FREE"
                        value={item.highlight}
                        onChange={(e) => updateOfferItem(idx, 'highlight', e.target.value)}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <Input
                  label="Urgency Ribbon Text"
                  placeholder="e.g. Special Benefits for First 10 Clients Only"
                  value={form.urgencyText}
                  onChange={(e) => updateField('urgencyText', e.target.value)}
                />
                <Input
                  label="Validity Label"
                  placeholder="e.g. Valid from 25th Dec to 1st Jan"
                  value={form.validityLabel}
                  onChange={(e) => updateField('validityLabel', e.target.value)}
                />
              </div>
            </Card>

            {/* CTAs */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-surface-border dark:border-white/10 pb-3">
                <MousePointerClick className="h-4 w-4 text-brand-azure dark:text-brand-sky" />
                <h2 className="font-display text-sm font-semibold text-obsidian-900 dark:text-white">
                  Call-to-Action Buttons
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Primary CTA Label *"
                  placeholder="e.g. Book Your Slot Now"
                  value={form.ctaText}
                  onChange={(e) => updateField('ctaText', e.target.value)}
                  error={formErrors.ctaText}
                />
                <Input
                  label="Primary CTA URL *"
                  placeholder="/contact or https://..."
                  value={form.ctaUrl}
                  onChange={(e) => updateField('ctaUrl', e.target.value)}
                  error={formErrors.ctaUrl}
                />
                <Input
                  label="Secondary CTA Label (Optional)"
                  placeholder="e.g. Call Now"
                  value={form.secondaryCtaText}
                  onChange={(e) => updateField('secondaryCtaText', e.target.value)}
                />
                <Input
                  label="Secondary CTA URL"
                  placeholder="tel:+919258847990"
                  value={form.secondaryCtaUrl}
                  onChange={(e) => updateField('secondaryCtaUrl', e.target.value)}
                  error={formErrors.secondaryCtaUrl}
                />
              </div>
            </Card>

            {/* Banner Media */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-surface-border dark:border-white/10 pb-3">
                <ImageIcon className="h-4 w-4 text-brand-azure dark:text-brand-sky" />
                <h2 className="font-display text-sm font-semibold text-obsidian-900 dark:text-white">
                  Banner Image (ImageKit & Gemini AI)
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-surface-border bg-white px-4 py-2 text-xs font-semibold text-obsidian-900 shadow-sm hover:bg-surface-muted transition dark:border-white/15 dark:bg-obsidian-800 dark:text-white dark:hover:bg-obsidian-700">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingBanner ? 'Uploading...' : 'Upload Banner Image'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sr-only"
                    disabled={uploadingBanner}
                    onChange={handleBannerUpload}
                  />
                </label>

                {form.bannerImage?.url && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => updateField('bannerImage', null)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-500" /> Remove Banner
                  </Button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
                <div className="flex-1">
                  <Input
                    label="AI Banner Prompt (Optional)"
                    placeholder="e.g. Deep navy festive Diwali diyas with warm golden bokeh..."
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  loading={generatingBanner}
                  onClick={handleGenerateBanner}
                  className="shrink-0"
                >
                  <Wand2 className="h-4 w-4" /> Generate with Gemini AI
                </Button>
              </div>
            </Card>

            {/* Schedule & Targeting */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-surface-border dark:border-white/10 pb-3">
                <Calendar className="h-4 w-4 text-brand-azure dark:text-brand-sky" />
                <h2 className="font-display text-sm font-semibold text-obsidian-900 dark:text-white">
                  Schedule, Priority & Display Frequency
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Starts At *"
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => updateField('startsAt', e.target.value)}
                  error={formErrors.startsAt}
                />
                <Input
                  label="Expires At *"
                  type="datetime-local"
                  value={form.expiresAt}
                  onChange={(e) => updateField('expiresAt', e.target.value)}
                  error={formErrors.expiresAt}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select
                  label="Status"
                  value={form.status}
                  onChange={(e) => updateField('status', e.target.value)}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="paused">Paused</option>
                </Select>
                <Input
                  label="Priority (Higher wins)"
                  type="number"
                  value={form.priority}
                  onChange={(e) => updateField('priority', e.target.value)}
                />
                <Select
                  label="Target Audience"
                  value={form.targetAudience}
                  onChange={(e) => updateField('targetAudience', e.target.value)}
                >
                  <option value="all">All Visitors</option>
                  <option value="anonymous">Anonymous Only</option>
                  <option value="authenticated">Logged-in Users</option>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select
                  label="Display Frequency"
                  value={form.displayFrequency}
                  onChange={(e) => updateField('displayFrequency', e.target.value)}
                >
                  <option value="once_per_campaign">Once per Campaign</option>
                  <option value="once_per_session">Once per Session</option>
                  <option value="cooldown_days">Cooldown Days</option>
                  <option value="every_refresh">Every Page Refresh (Always Show)</option>
                </Select>
                <Input
                  label="Cooldown Days"
                  type="number"
                  min={1}
                  disabled={form.displayFrequency !== 'cooldown_days'}
                  value={form.cooldownDays}
                  onChange={(e) => updateField('cooldownDays', e.target.value)}
                />
                <Input
                  label="Entry Delay (seconds)"
                  type="number"
                  step="0.5"
                  min={0}
                  max={30}
                  value={form.delaySeconds}
                  onChange={(e) => updateField('delaySeconds', e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                {[
                  ['showCountdown', 'Show Live Countdown Timer'],
                  ['showRemindLater', "Show 'Remind me later' Link"],
                  ['enableQuickCallback', 'Enable Inline Quick Callback Form'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-surface-border bg-surface-canvas/60 px-3 py-2.5 text-xs font-medium text-obsidian-800 transition hover:border-brand-cyan/50 dark:border-white/10 dark:bg-obsidian-950/60 dark:text-slate-200"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(form[key])}
                      onChange={(e) => updateField(key, e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-brand-cyan focus:ring-brand-cyan"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </Card>

            {/* Theme & Layout Customization */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-surface-border dark:border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Palette className="h-4 w-4 text-brand-azure dark:text-brand-sky" />
                  <h2 className="font-display text-sm font-semibold text-obsidian-900 dark:text-white">
                    Theme, Typography & Layout
                  </h2>
                </div>
                {editingId && FESTIVAL_THEME_PRESETS[form.festivalType] && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => applyFestivalPreset(form.festivalType)}
                  >
                    <Palette className="h-3.5 w-3.5" /> Apply Festival Theme
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ['backgroundColor', 'Primary Bg'],
                  ['secondaryBgColor', 'Secondary Bg'],
                  ['accentColor', 'Accent / Gold'],
                  ['borderColor', 'Border'],
                  ['textColor', 'Text Color'],
                  ['buttonBgColor', 'Button Bg'],
                  ['buttonTextColor', 'Button Text'],
                ].map(([key, label]) => (
                  <label key={key} className="block space-y-1">
                    <span className="block text-[11px] font-medium text-obsidian-700 dark:text-slate-300">
                      {label}
                    </span>
                    <div className="flex items-center gap-1.5 rounded-lg border border-surface-border bg-white px-2 py-1 dark:border-white/15 dark:bg-obsidian-950">
                      <input
                        type="color"
                        value={form.theme[key]}
                        onChange={(e) => updateThemeField(key, e.target.value)}
                        className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 uppercase">
                        {form.theme[key]}
                      </span>
                    </div>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select
                  label="Font Family"
                  value={form.theme.fontFamily}
                  onChange={(e) => updateThemeField('fontFamily', e.target.value)}
                >
                  <option value="display">Display (Plus Jakarta)</option>
                  <option value="sans">Clean Sans (Inter)</option>
                  <option value="serif">Editorial Serif</option>
                </Select>
                <Select
                  label="Text Alignment"
                  value={form.theme.layoutAlignment}
                  onChange={(e) => updateThemeField('layoutAlignment', e.target.value)}
                >
                  <option value="center">Centered</option>
                  <option value="left">Left Aligned</option>
                </Select>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-obsidian-700 dark:text-slate-300">
                    Overlay Scrim ({Math.round(Number(form.theme.overlayOpacity) * 100)}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={form.theme.overlayOpacity}
                    onChange={(e) => updateThemeField('overlayOpacity', Number(e.target.value))}
                    className="w-full accent-brand-cyan"
                  />
                </div>
              </div>
            </Card>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditorOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={saving}>
                {editingId ? 'Save Campaign' : 'Create Campaign'}
              </Button>
            </div>
          </form>

          {/* Right: Live Side-by-Side Preview */}
          <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-3">
            <Card className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-obsidian-900 dark:text-white">
                  <Eye className="h-3.5 w-3.5 text-brand-cyan" /> Live Popup Preview
                </span>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-lg border border-surface-border bg-surface-canvas p-0.5 dark:border-white/10 dark:bg-obsidian-950">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('desktop')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                        previewMode === 'desktop'
                          ? 'bg-brand-navy text-white dark:bg-brand-cyan'
                          : 'text-slate-600 hover:text-obsidian-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      <Monitor className="h-3 w-3" /> Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('mobile')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                        previewMode === 'mobile'
                          ? 'bg-brand-navy text-white dark:bg-brand-cyan'
                          : 'text-slate-600 hover:text-obsidian-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      <Smartphone className="h-3 w-3" /> Mobile (375px)
                    </button>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={handleDownloadPoster}
                    title="Download 1200x900 high-resolution PNG poster"
                  >
                    <Download className="h-3.5 w-3.5" /> Download Poster PNG
                  </Button>
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/90 p-3 sm:p-4">
                <div className={previewMode === 'mobile' ? 'max-w-[375px] mx-auto' : 'w-full'}>
                  <PromotionalPopupCard campaign={previewCampaign} isPreview />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Exact rendering of the public modal card ({previewMode === 'mobile' ? '375px Mobile' : 'Desktop'}). CTAs are disabled in preview mode.
              </p>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Marketing & Growth"
        title="Promotional Popups"
        description="Launch festival campaigns, schedule active windows, customize templates, and track conversion metrics."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={loadPromotions} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            <Button variant="primary" onClick={openCreate}>
              <Plus className="h-4 w-4" /> New Campaign
            </Button>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total Campaigns', value: stats.total, icon: Layers },
          { label: 'Active Now', value: stats.active, icon: Sparkles },
          { label: 'Total Impressions', value: stats.impressions.toLocaleString('en-IN'), icon: Eye },
          { label: 'Overall CTR', value: stats.ctr, icon: BarChart3 },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
                <p className="mt-1 font-display text-xl font-bold tabular-nums text-obsidian-900 dark:text-white">
                  {kpi.value}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-cyan/10 text-brand-azure dark:text-brand-sky">
                <Icon className="h-4 w-4" />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {STATUS_FILTERS.map((f) => {
          const active = statusFilter === f.value;
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-brand-navy text-white dark:bg-brand-cyan'
                  : 'border border-surface-border bg-white text-slate-600 hover:bg-surface-muted dark:border-white/10 dark:bg-obsidian-900 dark:text-slate-300 dark:hover:bg-white/5'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Campaign List */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : filteredPromotions.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No promotional campaigns found"
          description={
            statusFilter === 'all'
              ? 'Create your first festive or seasonal popup campaign to engage website visitors.'
              : `No campaigns match the "${statusFilter}" filter.`
          }
          action={
            <Button variant="primary" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Create Campaign
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredPromotions.map((promo) => {
            const lifecycle = computeLifecycleStatus(promo);
            const impressions = Number(promo?.metrics?.impressions || 0);
            const clicks = Number(promo?.metrics?.clicks || 0);
            const dismissals = Number(promo?.metrics?.dismissals || 0);
            const isBusy = busyId === promo._id;

            return (
              <Card key={promo._id} className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={lifecycle} />
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        Priority #{promo.priority ?? 0}
                      </span>
                      <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600 dark:bg-obsidian-800 dark:text-slate-300">
                        {String(promo.festivalType || 'custom').replace('_', ' ')}
                      </span>
                      <span className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-obsidian-800 dark:text-slate-400">
                        {promo.template || 'festive_spotlight'}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-bold text-obsidian-900 dark:text-white truncate">
                      {promo.highlightText ? `${promo.highlightText} — ` : ''}
                      {promo.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDateTime(promo.startsAt)} → {formatDateTime(promo.expiresAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:w-auto lg:justify-end">
                    <div className="grid grid-cols-2 min-[420px]:grid-cols-4 gap-2.5 sm:gap-3 text-center">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-slate-400">Impr.</p>
                        <p className="font-mono text-xs font-bold tabular-nums text-obsidian-900 dark:text-white">
                          {impressions.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-slate-400">Clicks</p>
                        <p className="font-mono text-xs font-bold tabular-nums text-obsidian-900 dark:text-white">
                          {clicks.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-slate-400">CTR</p>
                        <p className="font-mono text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatCtr(impressions, clicks)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-slate-400">Dismiss</p>
                        <p className="font-mono text-xs font-bold tabular-nums text-obsidian-900 dark:text-white">
                          {dismissals.toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {promo.status !== 'published' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={isBusy}
                          onClick={() => handleToggleStatus(promo, 'published')}
                          title="Publish campaign"
                        >
                          <Play className="h-3.5 w-3.5 text-emerald-600" /> Publish
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={isBusy}
                          onClick={() => handleToggleStatus(promo, 'paused')}
                          title="Pause campaign"
                        >
                          <Pause className="h-3.5 w-3.5 text-amber-600" /> Pause
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={isBusy}
                        onClick={() => setQuickPreviewPromo(promo)}
                        aria-label={`Preview ${promo.title}`}
                        title="Preview popup"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={isBusy}
                        onClick={() => openDuplicate(promo)}
                        aria-label={`Duplicate ${promo.title}`}
                        title="Duplicate / Clone campaign"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={isBusy}
                        onClick={() => openEdit(promo)}
                        aria-label={`Edit ${promo.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isBusy}
                        onClick={() => setDeleteTarget(promo)}
                        aria-label={`Delete ${promo.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(quickPreviewPromo)}
        onClose={() => setQuickPreviewPromo(null)}
        title="Popup Preview"
        subtitle={quickPreviewPromo?.title || ''}
        maxWidth="max-w-3xl"
      >
        {quickPreviewPromo && (
          <div className="flex justify-center py-2">
            <PromotionalPopupCard
              campaign={quickPreviewPromo}
              onClose={() => setQuickPreviewPromo(null)}
              isPreview
            />
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Promotional Campaign"
        subtitle="This permanently deletes the campaign and its uploaded banner."
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Are you sure you want to delete{' '}
            <span className="font-semibold text-obsidian-900 dark:text-white">
              {deleteTarget?.title}
            </span>
            ?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={busyId === deleteTarget?._id}
              onClick={handleDelete}
            >
              Delete Campaign
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default AdminPromotionsPage;
