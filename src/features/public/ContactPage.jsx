import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Mail, MapPin, Phone, Send } from 'lucide-react';
import { publicApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { BUDGET_RANGES, SEGMENTS, VERTICALS } from '../../utils/constants';
import { isValidEmail, sanitizeText, validatePhoneNumber } from '../../utils/security';
import { sortServicesList } from '../../data/serviceCatalogMeta';
import { Button, Card, Input, PhoneInput, Select, Textarea } from '../../components/ui/Primitives';

export function ContactPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const preselectedService = searchParams.get('service');
  const [services, setServices] = useState([]);
  const [companyInfo, setCompanyInfo] = useState(null);
  const [submittedCode, setSubmittedCode] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    companyName: user?.companyName || '',
    segment: 'startup_sme',
    services: preselectedService ? [preselectedService] : [],
    budgetRange: 'undecided',
    expectedTimeline: '',
    location: [user?.city, user?.state].filter(Boolean).join(', '),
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
    setForm((prev) => ({
      ...prev,
      name: prev.name || user.name || '',
      email: prev.email || user.email || '',
      phone: prev.phone || user.phone || '',
      companyName: prev.companyName || user.companyName || '',
      location: prev.location || derivedLoc,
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
    const cleanName = sanitizeText(form.name, 120);
    const cleanEmail = String(form.email || '').trim().toLowerCase();
    const phoneCheck = validatePhoneNumber(form.phone, { required: true });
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

    setSubmitting(true);
    try {
      const res = await publicApi.submitInquiry({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        companyName: sanitizeText(form.companyName, 180) || undefined,
        segment: form.segment || 'other',
        services: validServices,
        budgetRange: form.budgetRange || 'undecided',
        expectedTimeline: sanitizeText(form.expectedTimeline, 120) || undefined,
        location: sanitizeText(form.location, 150) || undefined,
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
        <div className="lg:col-span-2 space-y-6">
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

          <div className="rounded-xl bg-brand-navy p-6 text-white space-y-4 text-sm dark:bg-obsidian-900 dark:border dark:border-white/10">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300">Founder</p>
              <p className="font-semibold mt-0.5">{companyInfo?.founderName || 'Lakshya Sharma'}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300">Operating Region</p>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-slate-200">
                <MapPin className="h-4 w-4 text-sky-300 shrink-0" /> {companyInfo?.operatingRegion || 'Greater Noida / Noida, Uttar Pradesh'}
              </p>
            </div>
            {companyInfo?.contact?.email && (
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300">Email</p>
                <a href={`mailto:${companyInfo.contact.email}`} className="mt-0.5 inline-flex items-center gap-1.5 text-slate-200 hover:text-sky-300">
                  <Mail className="h-3.5 w-3.5 text-sky-300 shrink-0" /> {companyInfo.contact.email}
                </a>
              </div>
            )}
            {companyInfo?.contact?.phone && (
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300">Phone</p>
                <a href={`tel:${companyInfo.contact.phone}`} className="mt-0.5 inline-flex items-center gap-1.5 text-slate-200 hover:text-sky-300">
                  <Phone className="h-3.5 w-3.5 text-sky-300 shrink-0" /> {companyInfo.contact.phone}
                </a>
              </div>
            )}
            <div className="border-t border-white/10 pt-3 text-xs text-slate-300">
              {companyInfo?.profileStatus || 'Profile status: Business planning / pre-launch draft.'}{' '}
              {!companyInfo?.contact?.email && 'Official phone, email, and office address will be updated upon finalisation.'}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3">
          <Card className="p-6 sm:p-8">
            {submittedCode ? (
              <div className="py-10 text-center space-y-4">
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
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Full Name *"
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                  <Input
                    label="Work Email *"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                  <PhoneInput
                    label="Phone Number *"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                  <Input
                    label="Organisation / Company"
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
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
                    value={form.expectedTimeline}
                    onChange={(e) => setForm({ ...form, expectedTimeline: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-obsidian-700 dark:text-slate-300 mb-2">
                    Select Required Service Verticals *
                  </label>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {services.map((srv) => {
                      const active = form.services.includes(srv._id);
                      const vMeta = VERTICALS[srv.vertical];
                      return (
                        <button
                          key={srv._id}
                          type="button"
                          onClick={() => toggleService(srv._id)}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                            active
                              ? 'border-brand-cyan bg-brand-cyan/10 text-obsidian-900 dark:text-white'
                              : 'border-surface-border bg-white text-slate-600 hover:bg-surface-muted dark:border-white/10 dark:bg-obsidian-950 dark:text-slate-300'
                          }`}
                        >
                          <div className="min-w-0">
                            {vMeta && (
                              <span className="block font-mono text-[9px] uppercase tracking-wider text-slate-400">
                                {vMeta.number} • {vMeta.shortLabel}
                              </span>
                            )}
                            <span className="block truncate">{srv.name}</span>
                          </div>
                          {active && <Check className="h-4 w-4 shrink-0 text-brand-cyan" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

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

                <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
                  <Send className="h-4 w-4" /> Submit Inquiry
                </Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
