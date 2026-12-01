import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Instagram, Linkedin, Lock, Mail, Phone, Send } from 'lucide-react';
import { publicApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { BUDGET_RANGES, SEGMENTS, VERTICALS } from '../../utils/constants';
import { isValidEmail, sanitizeText, validatePhoneNumber } from '../../utils/security';
import { sortServicesList } from '../../data/serviceCatalogMeta';
import { OFFICIAL_CONTACT } from '../../data/companyInfo';
import { Button, Card, Input, PhoneInput, Select, ServiceVerticalsDropdown, Textarea } from '../../components/ui/Primitives';
import { EmailVerificationBanner } from '../../components/auth/EmailVerificationPrompt';
import { EASE_OUT_EXPO, FadeInUp } from '../../components/motion/MotionPrimitives';

export function ContactPage() {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const preselectedService = searchParams.get('service');
  const [services, setServices] = useState([]);
  const [companyInfo, setCompanyInfo] = useState(null);
  const [submittedCode, setSubmittedCode] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const userCompany = user?.companyName || user?.client?.companyName || '';
  const userLocation = [user?.city, user?.state].filter(Boolean).join(', ');
  const isEmailUnverified = Boolean(user && user.emailVerified === false);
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
    message: '',
    consent: true,
  });

  useEffect(() => {
    Promise.all([
      publicApi.getServices().catch(() => null),
      publicApi.getOverview().catch(() => null),
    ]).then(([svcRes, ovRes]) => {
      if (ovRes?.data?.company) setCompanyInfo(ovRes.data.company);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (authLoading) {
      toast.info('Verifying session', 'Please wait a moment while we check your sign-in status.');
      return;
    }
    if (!user) {
      toast.error('Please sign in first', 'You need to sign in or create an account before submitting this form.');
      return;
    }
    if (isEmailUnverified) {
      toast.error('Email verification required', 'Please verify your email address before submitting an inquiry.');
      return;
    }
    const cleanName = sanitizeText(lockedFields.name ? user.name : form.name, 120);
    const cleanEmail = String((lockedFields.email ? user.email : form.email) || '').trim().toLowerCase();
    const phoneCheck = validatePhoneNumber(lockedFields.phone ? user.phone : form.phone, { required: true });
    const cleanCompany = sanitizeText(lockedFields.companyName ? userCompany : form.companyName, 180);
    const cleanMessage = sanitizeText(form.message, 2000);

    if (cleanName.length < 2) {
      toast.error('Invalid name', 'Please enter your full name (2–120 characters).');
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      toast.error('Invalid email', 'Please provide a valid work email address.');
      return;
    }
    if (!phoneCheck.valid) {
      toast.error('Invalid phone number', phoneCheck.error);
      return;
    }
    const cleanPhone = phoneCheck.normalized;
    const validServices = form.services
      .map((id) => {
        const matched = services.find((s) => s._id === id || s.slug === id);
        return matched ? matched._id : id;
      })
      .filter((id) => /^[0-9a-fA-F]{24}$/.test(String(id || '')));

    if (validServices.length === 0) {
      toast.error('Select at least one service', 'Please choose one or more LCH service verticals.');
      return;
    }
    if (cleanMessage.length < 10) {
      toast.error('Brief too short', 'Please provide at least 10 characters describing your requirement.');
      return;
    }
    if (!form.consent) {
      toast.error('Consent required', 'Please confirm consent so LCH can contact you regarding this inquiry.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await publicApi.submitInquiry({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        companyName: cleanCompany || undefined,
        segment: form.segment || 'other',
        services: validServices,
        budgetRange: form.budgetRange || 'undecided',
        expectedTimeline: sanitizeText(form.expectedTimeline, 120) || undefined,
        location: sanitizeText(lockedFields.location ? userLocation : form.location, 150) || undefined,
        message: cleanMessage,
        consent: Boolean(form.consent),
        source: 'website',
      });
      setSubmittedCode(res.data?.inquiry?.code || res.data?.code || 'RECEIVED');
      toast.success('Inquiry submitted', 'Our team will review your brief and respond shortly.');
    } catch (err) {
      toast.error('Submission failed', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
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
            <div className="border-t border-white/10 pt-3 flex items-center gap-3">
              <a
                href={OFFICIAL_CONTACT.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:text-sky-300"
              >
                <Linkedin className="h-3.5 w-3.5" /> LinkedIn
              </a>
              <a
                href={OFFICIAL_CONTACT.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:text-sky-300"
              >
                <Instagram className="h-3.5 w-3.5" /> Instagram
              </a>
            </div>
          </div>
        </FadeInUp>

        <FadeInUp delay={0.08} className="lg:col-span-3">
          <Card className="p-6 sm:p-8">
            <AnimatePresence mode="wait">
              {submittedCode ? (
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
                  {submittedCode !== 'RECEIVED' && (
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Reference ID: <span className="font-mono font-semibold text-obsidian-900 dark:text-white">{submittedCode}</span>
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <Button variant="secondary" onClick={() => setSubmittedCode(null)}>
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
                {!authLoading && !user && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-300/70 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
                    <div className="flex items-start sm:items-center gap-2.5">
                      <Lock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5 sm:mt-0" aria-hidden="true" />
                      <span>Please sign in first to submit an inquiry.</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to="/login"
                        className="rounded-lg bg-brand-navy px-3 py-1.5 font-semibold text-white hover:bg-obsidian-800 dark:bg-brand-cyan dark:text-obsidian-950 transition"
                      >
                        Sign In
                      </Link>
                      <Link
                        to="/signup"
                        className="rounded-lg border border-amber-400/60 px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100/70 dark:border-amber-400/30 dark:text-amber-200 dark:hover:bg-amber-900/40 transition"
                      >
                        Sign Up
                      </Link>
                    </div>
                  </div>
                )}
                {!authLoading && user && isEmailUnverified && (
                  <EmailVerificationBanner email={user?.email} />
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
                    label={
                      <span className="inline-flex items-center gap-1.5">
                        Full Name *
                        {lockedFields.name && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
                      </span>
                    }
                    required
                    minLength={2}
                    readOnly={lockedFields.name}
                    aria-readonly={lockedFields.name}
                    className={lockedFields.name ? '!bg-surface-muted/70 !text-slate-600 dark:!bg-obsidian-900/70 dark:!text-slate-300 cursor-not-allowed' : ''}
                    value={form.name}
                    onChange={(e) => {
                      if (!lockedFields.name) setForm({ ...form, name: e.target.value });
                    }}
                  />
                  <Input
                    label={
                      <span className="inline-flex items-center gap-1.5">
                        Work Email *
                        {lockedFields.email && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
                      </span>
                    }
                    type="email"
                    required
                    readOnly={lockedFields.email}
                    aria-readonly={lockedFields.email}
                    className={lockedFields.email ? '!bg-surface-muted/70 !text-slate-600 dark:!bg-obsidian-900/70 dark:!text-slate-300 cursor-not-allowed' : ''}
                    value={form.email}
                    onChange={(e) => {
                      if (!lockedFields.email) setForm({ ...form, email: e.target.value });
                    }}
                  />
                  <PhoneInput
                    label={
                      <span className="inline-flex items-center gap-1.5">
                        Phone Number *
                        {lockedFields.phone && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
                      </span>
                    }
                    required
                    readOnly={lockedFields.phone}
                    aria-readonly={lockedFields.phone}
                    className={lockedFields.phone ? '!bg-surface-muted/70 !text-slate-600 dark:!bg-obsidian-900/70 dark:!text-slate-300 cursor-not-allowed' : ''}
                    value={form.phone}
                    onChange={(e) => {
                      if (!lockedFields.phone) setForm({ ...form, phone: e.target.value });
                    }}
                  />
                  <Input
                    label={
                      <span className="inline-flex items-center gap-1.5">
                        Organisation / Company
                        {lockedFields.companyName && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
                      </span>
                    }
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

                <ServiceVerticalsDropdown
                  label="Select Required Service Verticals *"
                  services={services}
                  selected={form.services}
                  onToggle={toggleService}
                  verticals={VERTICALS}
                />

                <Textarea
                  label="Requirement Brief *"
                  required
                  minLength={10}
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                />

                <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={form.consent}
                    onChange={(e) => setForm({ ...form, consent: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-brand-cyan focus:ring-brand-cyan"
                  />
                  <span>
                    I consent to Lakshya Corporate Hub contacting me regarding this business inquiry.
                  </span>
                </label>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  disabled={isEmailUnverified}
                  className="w-full"
                >
                  <Send className="h-4 w-4" /> {isEmailUnverified ? 'Verify Email to Submit Inquiry' : 'Submit Inquiry'}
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
