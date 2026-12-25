import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Lock, Mail, Phone, Send, ShieldCheck } from 'lucide-react';
import { publicApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { BUDGET_RANGES, SEGMENTS, VERTICALS } from '../../utils/constants';
import { isValidEmail, sanitizeText, validatePhoneNumber } from '../../utils/security';
import { sortServicesList } from '../../data/serviceCatalogMeta';
import { OFFICIAL_CONTACT } from '../../data/companyInfo';
import { ROUTE_SEO_CONFIG } from '../../data/seoConfig';
import { SeoHead } from '../../components/seo/SeoHead';
import { Button, Card, Input, PhoneInput, Select, ServiceVerticalsDropdown, Textarea } from '../../components/ui/Primitives';
import { SocialLinksGroup } from '../../components/public/SocialLinksGroup';
import { EASE_OUT_EXPO, FadeInUp } from '../../components/motion/MotionPrimitives';

function createSubmissionKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `lch-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ContactPage() {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const preselectedService = searchParams.get('service');
  const preselectedTopic = searchParams.get('topic');
  const [services, setServices] = useState([]);
  const [companyInfo, setCompanyInfo] = useState(null);
  const [socialChannels, setSocialChannels] = useState([]);
  const [submittedInquiry, setSubmittedInquiry] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const formStartedAtRef = useRef(Date.now());
  const idempotencyKeyRef = useRef(createSubmissionKey());

  const userCompany = user?.companyName || user?.client?.companyName || '';
  const userLocation = [user?.city, user?.state].filter(Boolean).join(', ');
  const lockedFields = {
    name: Boolean(user && String(user.name || '').trim()),
    email: Boolean(user && String(user.email || '').trim()),
    phone: Boolean(user && String(user.phone || '').trim()),
    companyName: Boolean(user && String(userCompany).trim()),
    location: Boolean(user && userLocation),
  };
  const hasLockedProfileFields =
    lockedFields.name ||
    lockedFields.email ||
    lockedFields.phone ||
    lockedFields.companyName ||
    lockedFields.location;

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    companyName: userCompany,
    segment: 'startup_sme',
    services: preselectedService ? [preselectedService] : [],
    budgetRange: 'undecided',
    expectedTimeline: '',
    location: userLocation,
    message: preselectedTopic ? `Interested in: ${sanitizeText(preselectedTopic, 160)}\n\n` : '',
    consent: false,
  });

  useEffect(() => {
    const loadData = (event) => {
      if (Array.isArray(event?.detail?.channels)) {
        setSocialChannels(event.detail.channels);
      }
      Promise.all([
        publicApi.getServices().catch(() => null),
        publicApi.getOverview(event ? { _v: Date.now() } : undefined).catch(() => null),
      ]).then(([svcRes, ovRes]) => {
        if (ovRes?.data?.company) {
          setCompanyInfo({
            ...ovRes.data.company,
            socialLinks: ovRes.data?.websiteContent?.socialLinks,
          });
        }
        setSocialChannels(ovRes?.data?.websiteContent?.socialChannels || []);
        const rawSvc = svcRes?.data?.services ?? svcRes?.data;
        const list = sortServicesList(Array.isArray(rawSvc) ? rawSvc : []);
        setServices(list);
        if (preselectedService && list.length > 0) {
          const matched = list.find((s) => s._id === preselectedService || s.slug === preselectedService);
          if (matched) {
            setForm((prev) =>
              prev.services.includes(matched._id)
                ? prev
                : { ...prev, services: [...prev.services.filter((id) => id !== preselectedService), matched._id].slice(0, 10) }
            );
          }
        }
      });
    };

    loadData();
    window.addEventListener('lch:social-updated', loadData);
    return () => window.removeEventListener('lch:social-updated', loadData);
  }, [preselectedService]);

  useEffect(() => {
    if (!user) return;
    const derivedLoc = [user.city, user.state].filter(Boolean).join(', ');
    const resolvedCompany = user.companyName || user.client?.companyName || '';
    setForm((prev) => ({
      ...prev,
      name: user.name ? String(user.name) : prev.name,
      email: user.email ? String(user.email) : prev.email,
      phone: user.phone ? String(user.phone) : prev.phone,
      companyName: resolvedCompany ? String(resolvedCompany) : prev.companyName,
      location: derivedLoc ? String(derivedLoc) : prev.location,
    }));
  }, [user]);

  const toggleService = (id) => {
    setForm((prev) => {
      if (prev.services.includes(id)) {
        return { ...prev, services: prev.services.filter((s) => s !== id) };
      }
      if (prev.services.length >= 10) {
        toast.info('Maximum 10 services', 'You can select up to 10 services per inquiry.');
        return prev;
      }
      return { ...prev, services: [...prev.services, id] };
    });
  };

  const markTouched = (field) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const resolveValues = () => {
    const cleanName = sanitizeText(lockedFields.name ? user.name : form.name, 120);
    const cleanEmail = String((lockedFields.email ? user.email : form.email) || '').trim().toLowerCase();
    const phoneCheck = validatePhoneNumber(lockedFields.phone ? user.phone : form.phone, { required: true });
    const cleanCompany = sanitizeText(lockedFields.companyName ? userCompany : form.companyName, 180);
    const cleanMessage = sanitizeText(form.message, 2000);
    const validServices = form.services
      .map((id) => {
        const matched = services.find((s) => s._id === id || s.slug === id);
        return matched ? matched._id : id;
      })
      .filter((id) => /^[0-9a-fA-F]{24}$/.test(String(id || '')));

    const errors = {};
    if (cleanName.length < 2) errors.name = 'Enter your full name (2–120 characters).';
    if (!isValidEmail(cleanEmail)) errors.email = 'Provide a valid email address.';
    if (!phoneCheck.valid) errors.phone = phoneCheck.error || 'Enter a valid 7–15 digit phone number.';
    if (validServices.length === 0) errors.services = 'Select at least one service vertical.';
    if (cleanMessage.length < 10) errors.message = 'Describe your requirement in at least 10 characters.';
    if (!form.consent) errors.consent = 'Please confirm consent so LCH can contact you.';

    return { cleanName, cleanEmail, phoneCheck, cleanCompany, cleanMessage, validServices, errors };
  };

  const { errors: validationErrors } = resolveValues();
  const fieldError = (field) => (submitAttempted || touched[field] ? validationErrors[field] : undefined);
  const errorEntries = Object.entries(validationErrors);

  const resetFormForNewInquiry = () => {
    setSubmittedInquiry(null);
    setSubmitAttempted(false);
    setTouched({});
    setHoneypot('');
    formStartedAtRef.current = Date.now();
    idempotencyKeyRef.current = createSubmissionKey();
    setForm((prev) => ({
      ...prev,
      services: [],
      expectedTimeline: '',
      message: '',
      consent: false,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitAttempted(true);

    const { cleanName, cleanEmail, phoneCheck, cleanCompany, cleanMessage, validServices, errors } = resolveValues();
    if (Object.keys(errors).length > 0) {
      const firstKey = Object.keys(errors)[0];
      toast.error('Please review the form', errors[firstKey]);
      const targetId =
        firstKey === 'name'
          ? 'inquiry-name'
          : firstKey === 'email'
          ? 'inquiry-email'
          : firstKey === 'phone'
          ? 'inquiry-phone'
          : firstKey === 'message'
          ? 'inquiry-message'
          : firstKey === 'consent'
          ? 'inquiry-consent'
          : null;
      if (targetId) {
        document.getElementById(targetId)?.focus();
      }
      return;
    }

    setSubmitting(true);
    try {
      const res = await publicApi.submitInquiry(
        {
          name: cleanName,
          email: cleanEmail,
          phone: phoneCheck.normalized,
          companyName: cleanCompany || undefined,
          segment: form.segment || 'other',
          services: validServices,
          budgetRange: form.budgetRange || 'undecided',
          expectedTimeline: sanitizeText(form.expectedTimeline, 120) || undefined,
          location: sanitizeText(lockedFields.location ? userLocation : form.location, 150) || undefined,
          message: cleanMessage,
          consent: Boolean(form.consent),
          source: 'website',
          companyWebsite: honeypot,
          formStartedAt: formStartedAtRef.current,
          idempotencyKey: idempotencyKeyRef.current,
        },
        { headers: { 'Idempotency-Key': idempotencyKeyRef.current } }
      );
      setSubmittedInquiry({
        code: res.data?.inquiry?.code || res.data?.code || 'RECEIVED',
        email: cleanEmail,
      });
      toast.success(
        'Inquiry submitted',
        'Confirmation sent to your email and our team has been notified.'
      );
    } catch (err) {
      toast.error('Submission failed', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <SeoHead {...ROUTE_SEO_CONFIG['/contact']} />
      <div className="grid gap-10 lg:grid-cols-5">
        <FadeInUp className="lg:col-span-2 space-y-6">
          <div>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
              START A CONVERSATION
            </span>
            <h1 className="mt-2 font-display text-3xl font-bold text-obsidian-900 dark:text-white">
              Share your business requirement
            </h1>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Every engagement begins with a written brief. Tell us what you need across HR, IT, Digital Marketing, or E-Commerce and we will prepare a structured scope.
            </p>
          </div>

          <div className="rounded-xl bg-brand-navy p-6 text-white space-y-4 text-sm shadow-elevated dark:bg-obsidian-900 dark:border dark:border-white/10">
            <h2 className="font-display text-base font-bold text-white">
              Direct Contact Channels
            </h2>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300">Email</p>
              <a
                href={`mailto:${companyInfo?.contact?.email || OFFICIAL_CONTACT.email}`}
                className="mt-0.5 inline-flex items-center gap-1.5 text-xs min-[360px]:text-sm text-slate-200 hover:text-sky-300 [overflow-wrap:anywhere] transition-colors"
              >
                <Mail className="h-3.5 w-3.5 text-sky-300 shrink-0" /> {companyInfo?.contact?.email || OFFICIAL_CONTACT.email}
              </a>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300">Phone</p>
              <a
                href={`tel:${companyInfo?.contact?.phone || OFFICIAL_CONTACT.phone}`}
                className="mt-0.5 inline-flex items-center gap-1.5 text-slate-200 hover:text-sky-300 transition-colors"
              >
                <Phone className="h-3.5 w-3.5 text-sky-300 shrink-0" /> {companyInfo?.contact?.phone || OFFICIAL_CONTACT.phone}
              </a>
            </div>
            <div className="border-t border-white/10 pt-3.5 space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300">Official Channels</p>
              <SocialLinksGroup
                channels={socialChannels}
                fallbackLinks={companyInfo?.socialLinks}
                variant="pill"
                tone="dark"
              />
            </div>
          </div>
        </FadeInUp>

        <FadeInUp delay={0.08} className="lg:col-span-3">
          <Card className="p-6 sm:p-8">
            <AnimatePresence mode="wait">
              {submittedInquiry ? (
                <motion.div
                  key="inquiry-submitted"
                  initial={{ opacity: 0, scale: 0.97, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                  className="py-10 text-center space-y-4"
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                    <Check className="h-6 w-6" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-obsidian-900 dark:text-white">Requirement Received</h2>
                  {submittedInquiry.code !== 'RECEIVED' && (
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Reference ID:{' '}
                      <span className="font-mono font-semibold text-obsidian-900 dark:text-white">
                        {submittedInquiry.code}
                      </span>
                    </p>
                  )}
                  <p className="mx-auto max-w-md text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    A confirmation email has been sent to{' '}
                    <span className="font-medium text-obsidian-800 dark:text-slate-200">{submittedInquiry.email}</span>{' '}
                    and our team at{' '}
                    <span className="font-medium text-obsidian-800 dark:text-slate-200">
                      {companyInfo?.contact?.email || OFFICIAL_CONTACT.email}
                    </span>{' '}
                    has been notified.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <Button variant="secondary" onClick={resetFormForNewInquiry}>
                      Submit Another Inquiry
                    </Button>
                    {user && (
                      <Link to="/app">
                        <Button variant="primary">Back to Dashboard</Button>
                      </Link>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.form
                  key="inquiry-form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleSubmit}
                  noValidate
                  className="space-y-5"
                >
                {submitAttempted && errorEntries.length > 0 && (
                  <div
                    role="alert"
                    aria-live="polite"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200"
                  >
                    <p className="font-semibold">Please complete the following required fields:</p>
                    <ul className="mt-1 list-disc pl-4 space-y-0.5">
                      {errorEntries.map(([key, msg]) => (
                        <li key={key}>{msg}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="inquiry-company-website">Leave this field blank</label>
                  <input
                    id="inquiry-company-website"
                    name="companyWebsite"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>
                {!authLoading && !user && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-brand-cyan/25 bg-brand-cyan/5 px-4 py-2.5 text-xs text-obsidian-800 dark:border-brand-sky/25 dark:bg-brand-sky/10 dark:text-slate-200">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-brand-cyan dark:text-brand-sky" aria-hidden="true" />
                      <span>Submit directly as a guest — no account or sign-in required.</span>
                    </div>
                    <Link
                      to="/login"
                      className="shrink-0 font-semibold text-brand-azure hover:underline dark:text-brand-sky"
                    >
                      Existing client? Sign in
                    </Link>
                  </div>
                )}
                {!authLoading && user && hasLockedProfileFields && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-surface-border bg-surface-canvas/80 px-4 py-2.5 text-xs text-slate-600 dark:border-white/10 dark:bg-obsidian-950/70 dark:text-slate-300">
                    <div className="flex items-center gap-2">
                      <Lock className="h-3.5 w-3.5 shrink-0 text-brand-cyan" aria-hidden="true" />
                      <span>Account details auto-filled from your profile are locked for verified submission.</span>
                    </div>
                    <Link
                      to="/app/profile"
                      className="shrink-0 font-semibold text-brand-azure hover:underline dark:text-brand-sky"
                    >
                      Edit in Profile →
                    </Link>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    id="inquiry-name"
                    autoComplete="name"
                    label={
                      <span className="inline-flex items-center gap-1.5">
                        Full Name *
                        {lockedFields.name && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
                      </span>
                    }
                    required
                    minLength={2}
                    maxLength={120}
                    readOnly={lockedFields.name}
                    aria-readonly={lockedFields.name}
                    error={fieldError('name')}
                    className={lockedFields.name ? '!bg-surface-muted/70 !text-slate-600 dark:!bg-obsidian-900/70 dark:!text-slate-300 cursor-not-allowed' : ''}
                    value={form.name}
                    onBlur={() => markTouched('name')}
                    onChange={(e) => {
                      if (!lockedFields.name) setForm({ ...form, name: e.target.value });
                    }}
                  />
                  <Input
                    id="inquiry-email"
                    autoComplete="email"
                    label={
                      <span className="inline-flex items-center gap-1.5">
                        Work Email *
                        {lockedFields.email && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
                      </span>
                    }
                    type="email"
                    required
                    maxLength={180}
                    readOnly={lockedFields.email}
                    aria-readonly={lockedFields.email}
                    error={fieldError('email')}
                    className={lockedFields.email ? '!bg-surface-muted/70 !text-slate-600 dark:!bg-obsidian-900/70 dark:!text-slate-300 cursor-not-allowed' : ''}
                    value={form.email}
                    onBlur={() => markTouched('email')}
                    onChange={(e) => {
                      if (!lockedFields.email) setForm({ ...form, email: e.target.value });
                    }}
                  />
                  <PhoneInput
                    id="inquiry-phone"
                    autoComplete="tel"
                    label={
                      <span className="inline-flex items-center gap-1.5">
                        Phone Number *
                        {lockedFields.phone && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
                      </span>
                    }
                    required
                    readOnly={lockedFields.phone}
                    aria-readonly={lockedFields.phone}
                    error={fieldError('phone')}
                    className={lockedFields.phone ? '!bg-surface-muted/70 !text-slate-600 dark:!bg-obsidian-900/70 dark:!text-slate-300 cursor-not-allowed' : ''}
                    value={form.phone}
                    onBlur={() => markTouched('phone')}
                    onChange={(e) => {
                      if (!lockedFields.phone) setForm({ ...form, phone: e.target.value });
                    }}
                  />
                  <Input
                    id="inquiry-company"
                    autoComplete="organization"
                    label={
                      <span className="inline-flex items-center gap-1.5">
                        Organisation / Company
                        {lockedFields.companyName && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
                      </span>
                    }
                    maxLength={180}
                    readOnly={lockedFields.companyName}
                    aria-readonly={lockedFields.companyName}
                    className={lockedFields.companyName ? '!bg-surface-muted/70 !text-slate-600 dark:!bg-obsidian-900/70 dark:!text-slate-300 cursor-not-allowed' : ''}
                    value={form.companyName}
                    onChange={(e) => {
                      if (!lockedFields.companyName) setForm({ ...form, companyName: e.target.value });
                    }}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label="Industry Segment"
                    value={form.segment}
                    onChange={(e) => setForm({ ...form, segment: e.target.value })}
                  >
                    {SEGMENTS.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </Select>
                  <Select
                    label="Estimated Budget"
                    value={form.budgetRange}
                    onChange={(e) => setForm({ ...form, budgetRange: e.target.value })}
                  >
                    {BUDGET_RANGES.map((b) => (
                      <option key={b.value} value={b.value}>{b.label}</option>
                    ))}
                  </Select>
                  <Input
                    label="Expected Timeline"
                    maxLength={120}
                    value={form.expectedTimeline}
                    onChange={(e) => setForm({ ...form, expectedTimeline: e.target.value })}
                  />
                  <Input
                    label={
                      <span className="inline-flex items-center gap-1.5">
                        City / Location
                        {lockedFields.location && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
                      </span>
                    }
                    maxLength={150}
                    readOnly={lockedFields.location}
                    aria-readonly={lockedFields.location}
                    className={lockedFields.location ? '!bg-surface-muted/70 !text-slate-600 dark:!bg-obsidian-900/70 dark:!text-slate-300 cursor-not-allowed' : ''}
                    value={form.location}
                    onChange={(e) => {
                      if (!lockedFields.location) setForm({ ...form, location: e.target.value });
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <ServiceVerticalsDropdown
                    label="Select Required Service Verticals *"
                    services={services}
                    selected={form.services}
                    onToggle={(id) => {
                      markTouched('services');
                      toggleService(id);
                    }}
                    verticals={VERTICALS}
                  />
                  {fieldError('services') && (
                    <p role="alert" className="text-xs text-rose-500">
                      {fieldError('services')}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <Textarea
                    id="inquiry-message"
                    label="Requirement Brief *"
                    required
                    minLength={10}
                    maxLength={2000}
                    rows={4}
                    aria-invalid={Boolean(fieldError('message'))}
                    error={fieldError('message')}
                    value={form.message}
                    onBlur={() => markTouched('message')}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                  />
                  <p className="text-right font-mono text-[11px] text-slate-400">
                    {form.message.length}/2000 characters
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      id="inquiry-consent"
                      type="checkbox"
                      required
                      checked={form.consent}
                      aria-invalid={Boolean(fieldError('consent'))}
                      onBlur={() => markTouched('consent')}
                      onChange={(e) => setForm({ ...form, consent: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-brand-cyan focus:ring-brand-cyan"
                    />
                    <span>
                      I consent to Lakshya Corporate Hub contacting me regarding this business inquiry.
                    </span>
                  </label>
                  {fieldError('consent') && (
                    <p role="alert" className="text-xs text-rose-500">
                      {fieldError('consent')}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  className="w-full"
                >
                  <Send className="h-4 w-4" /> Submit Inquiry
                </Button>
              </motion.form>
              )}
            </AnimatePresence>
          </Card>
        </FadeInUp>
      </div>
    </div>
  );
}
