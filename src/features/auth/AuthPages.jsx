import { useEffect, useId, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  MailCheck,
  Eye,
  EyeOff,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  AlertTriangle,
  RefreshCw,
  UserPlus,
} from 'lucide-react';
import { LchLogo } from '../../components/brand/LchLogo';
import { Button, Input, PhoneInput } from '../../components/ui/Primitives';
import { EASE_OUT_EXPO } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { ThemeToggle, useTheme } from '../../hooks/useTheme';
import { authApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { ROLES } from '../../utils/constants';
import { isStrongPassword, isValidEmail, sanitizeText, validatePhoneNumber } from '../../utils/security';

const TRUST_POINTS = [
  { num: '01', title: 'Unified Engagement Hub', desc: 'Track proposals, active milestones, and invoices from a single portal.' },
  { num: '02', title: 'Capability-Verified Delivery', desc: 'Every specialist is vetted and evaluated prior to project assignment.' },
  { num: '03', title: 'Transparent Governance', desc: 'Clear scope boundaries, signed document access, and audit-ready records.' },
];

function AuthShell({
  title,
  subtitle,
  badge,
  icon: BadgeIcon,
  maxWidthClass = 'max-w-md',
  compact = false,
  children,
  isAdmin = false,
}) {
  const { theme } = useTheme();
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-surface-canvas dark:bg-obsidian-950">
      <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between overflow-hidden bg-brand-navy bg-architectural-grid p-10 xl:p-12 text-white dark:bg-obsidian-900 dark:border-r dark:border-white/10">
        <div className="pointer-events-none absolute -top-28 -right-24 h-72 w-72 rounded-full bg-brand-cyan/15 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" aria-hidden="true" />

        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <LchLogo to="/" variant="dark" />
          </div>
          <div className="mt-12">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/20 bg-white/5 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-sky-300">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-cyan animate-pulse" />
              {isAdmin ? 'ADMINISTRATION GATEWAY' : 'WORKSPACE PORTAL'}
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold leading-snug tracking-tight">
              One coordinated hub for teams, technology, and growth.
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed max-w-md">
              Lakshya Corporate Hub brings HR &amp; Recruitment, IT &amp; Software, Digital Marketing, and E-Commerce together under structured milestone governance.
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-3 border-t border-white/10 pt-7">
          {TRUST_POINTS.map((pt, idx) => (
            <motion.div
              key={pt.num}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.08 + idx * 0.06, duration: 0.3, ease: EASE_OUT_EXPO }}
              className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-white/[0.04] p-3.5 transition-colors hover:border-brand-cyan/35 hover:bg-white/[0.07]"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-cyan/15 font-mono text-[11px] font-semibold text-sky-300">
                {pt.num}
              </span>
              <div>
                <p className="text-sm font-semibold text-white">{pt.title}</p>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{pt.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-400">
          <span>Lakshya Corporate Hub (LCH)</span>
          <Link to="/" className="inline-flex items-center gap-1.5 font-medium text-sky-300 hover:text-white transition">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
          </Link>
        </div>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-between px-4 py-8 sm:px-8 lg:px-14">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <LchLogo to="/" variant={theme === 'dark' ? 'dark' : 'light'} />
          </div>
          <Link
            to="/"
            className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:border-surface-border hover:bg-white hover:text-obsidian-900 dark:text-slate-400 dark:hover:border-white/10 dark:hover:bg-obsidian-900 dark:hover:text-white transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Overview
          </Link>
          <ThemeToggle />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
          className={`mx-auto w-full ${maxWidthClass} ${compact ? 'py-4 sm:py-5' : 'py-6 sm:py-8'}`}
        >
          <div className={compact ? 'mb-4' : 'mb-6'}>
            {(isAdmin || badge) && (
              <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-brand-cyan/25 bg-brand-cyan/5 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-azure dark:border-brand-cyan/30 dark:bg-brand-cyan/10 dark:text-sky-300">
                {BadgeIcon ? (
                  <BadgeIcon className="h-3.5 w-3.5 text-brand-cyan" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-cyan" />
                )}
                {badge || 'Admin Auth Gateway'}
              </span>
            )}
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-obsidian-900 dark:text-white">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{subtitle}</p>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-surface-border bg-white shadow-elevated dark:border-white/10 dark:bg-obsidian-900">
            <div className="h-[3px] w-full bg-gradient-to-r from-brand-navy via-brand-cyan to-indigo-500" aria-hidden="true" />
            <div className={compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'}>{children}</div>
          </div>
        </motion.div>

        <p className="text-center text-xs text-slate-400">
          © 2026 Lakshya Corporate Hub (LCH). Protected by JWT &amp; httpOnly session rotation.
        </p>
      </div>
    </div>
  );
}

function PasswordInput({ label, value, onChange, placeholder = '', id, ...props }) {
  const [show, setShow] = useState(false);
  const generatedId = useId();
  const inputId = id || props.name || generatedId;
  return (
    <div className="group/field space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-obsidian-700 transition-colors duration-200 group-focus-within/field:text-brand-azure dark:text-slate-300 dark:group-focus-within/field:text-brand-sky"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full rounded-lg border border-surface-border bg-white px-3.5 py-2.5 pr-10 text-sm text-obsidian-900 placeholder:text-slate-400 transition-all duration-200 hover:border-slate-300 focus:outline-none focus:ring-4 focus:ring-brand-cyan/15 focus:border-brand-cyan focus:shadow-sm dark:bg-obsidian-950 dark:text-white dark:border-white/15 dark:hover:border-white/25 dark:placeholder:text-slate-500"
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

function PasswordStrengthMeter({ password = '', confirmPassword }) {
  const checks = [
    { label: '10+ chars', ok: password.length >= 10 },
    { label: 'Uppercase', ok: /[A-Z]/.test(password) },
    { label: 'Lowercase', ok: /[a-z]/.test(password) },
    { label: 'Number', ok: /\d/.test(password) },
    { label: 'Symbol', ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const passedCount = checks.filter((c) => c.ok).length;
  const strengthPct = (passedCount / checks.length) * 100;
  const strengthLabel =
    passedCount === 0
      ? 'Enter password'
      : passedCount <= 2
        ? 'Weak'
        : passedCount <= 4
          ? 'Almost there'
          : 'Strong password';
  const barColor =
    passedCount <= 2
      ? 'bg-rose-500'
      : passedCount <= 4
        ? 'bg-amber-500'
        : 'bg-emerald-500';
  const showConfirmStatus = typeof confirmPassword === 'string' && confirmPassword.length > 0;
  const passwordsMatch = showConfirmStatus && password === confirmPassword;

  return (
    <div className="space-y-2.5 rounded-xl border border-surface-border/80 bg-surface-canvas/70 p-3 dark:border-white/10 dark:bg-obsidian-950/60">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Password Strength
        </span>
        <span
          className={`font-semibold ${
            passedCount === 5
              ? 'text-emerald-600 dark:text-emerald-400'
              : passedCount >= 3
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {strengthLabel}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
        <motion.div
          className={`h-full rounded-full transition-colors duration-200 ${barColor}`}
          initial={{ width: 0 }}
          animate={{ width: `${strengthPct}%` }}
          transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {checks.map((c) => (
          <span
            key={c.label}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-medium border transition-colors ${
              c.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-surface-border bg-white text-slate-500 dark:border-white/10 dark:bg-obsidian-900 dark:text-slate-400'
            }`}
          >
            {c.ok && <Check className="h-2.5 w-2.5" />}
            {c.label}
          </span>
        ))}
      </div>
      {showConfirmStatus && (
        <p
          className={`flex items-center gap-1.5 text-[11px] font-medium ${
            passwordsMatch ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {passwordsMatch ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
          {passwordsMatch ? 'Passwords match' : 'Passwords do not match yet'}
        </p>
      )}
    </div>
  );
}

function OtpDigitInput({ label = '6-Digit Verification OTP *', value = '', onChange }) {
  const inputRefs = useRef([]);
  const groupId = useId();
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  const updateOtpAt = (index, digitChar) => {
    const arr = Array.from({ length: 6 }, (_, i) => value[i] || '');
    arr[index] = digitChar;
    onChange(arr.join('').replace(/\D/g, '').slice(0, 6));
  };

  const handleChange = (index, e) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) {
      updateOtpAt(index, '');
      return;
    }
    if (raw.length > 1) {
      const next = raw.slice(0, 6);
      onChange(next);
      const focusIdx = Math.min(next.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }
    updateOtpAt(index, raw);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        e.preventDefault();
        updateOtpAt(index - 1, '');
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted) {
      e.preventDefault();
      onChange(pasted);
      inputRefs.current[Math.min(pasted.length, 5)]?.focus();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label htmlFor={`${groupId}-0`} className="block text-xs font-medium text-obsidian-700 dark:text-slate-300">
          {label}
        </label>
        <span className="font-mono text-[10px] text-slate-400">
          {value.length}/6 digits
        </span>
      </div>
      <div className="grid grid-cols-6 gap-2 sm:gap-2.5" onPaste={handlePaste}>
        {digits.map((digit, idx) => (
          <input
            key={idx}
            id={`${groupId}-${idx}`}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            maxLength={6}
            aria-label={`OTP digit ${idx + 1} of 6`}
            value={digit}
            onChange={(e) => handleChange(idx, e)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onFocus={(e) => e.target.select()}
            className={`h-12 w-full rounded-xl border text-center font-mono text-lg font-bold transition-all focus:outline-none focus:ring-2 focus:ring-brand-cyan/30 focus:border-brand-cyan ${
              digit
                ? 'border-brand-cyan/60 bg-brand-cyan/5 text-obsidian-900 dark:border-brand-cyan/50 dark:bg-brand-cyan/10 dark:text-white'
                : 'border-surface-border bg-white text-obsidian-900 dark:border-white/15 dark:bg-obsidian-950 dark:text-white'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function VerifyMailHint({ email }) {
  const navigate = useNavigate();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const visible = isValidEmail(cleanEmail);

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          className="overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 rounded-lg border border-brand-cyan/25 bg-brand-cyan/5 px-3 py-2 text-xs dark:border-brand-cyan/30 dark:bg-brand-cyan/10">
            <span className="text-slate-600 dark:text-slate-300 truncate">
              Need to verify this email?
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/verify-email?email=${encodeURIComponent(cleanEmail)}`)}
              className="shrink-0 !h-7 !px-2.5 !text-xs"
            >
              <MailCheck className="h-3.5 w-3.5 text-brand-cyan" /> Verify Mail
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function LoginPage() {
  const { login, user, loading: authLoading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState('');

  if (!authLoading && user) {
    return <Navigate to="/app" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setUnverifiedEmail('');
    try {
      await login(email, password, false);
      toast.success('Welcome back', 'Signed in to Lakshya Corporate Hub.');
      navigate('/app');
    } catch (err) {
      const code = err?.response?.data?.error?.code;
      const msg = extractApiError(err, 'Invalid email or password');
      if (code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(String(email || '').trim().toLowerCase());
      }
      toast.error('Sign in failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      badge="CLIENT & WORKSPACE ACCESS"
      icon={Lock}
      title="Sign in to LCH"
      subtitle="Access your Lakshya Corporate Hub workspace."
    >
      <AnimatePresence initial={false}>
        {unverifiedEmail && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
            className="overflow-hidden mb-4"
          >
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/35 dark:text-amber-100 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300 mt-0.5" />
                <p className="leading-relaxed">
                  Your email <span className="font-semibold">{unverifiedEmail}</span> is not verified yet. Please verify your email address before signing in.
                </p>
              </div>
              <Link
                to={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}
                className="inline-flex items-center gap-1.5 font-semibold text-brand-azure hover:underline dark:text-brand-sky"
              >
                <MailCheck className="h-3.5 w-3.5" /> Verify Email Now <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Input
            label="Work Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <VerifyMailHint email={email} />
        </div>
        <PasswordInput
          label="Password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="flex items-center justify-between text-xs pt-0.5">
          <Link to="/forgot-password" className="font-medium text-brand-cyan hover:underline">
            Forgot password?
          </Link>
          <Link to="/admin/login" className="font-medium text-slate-500 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white transition-colors">
            Admin Console →
          </Link>
        </div>
        <Button type="submit" variant="primary" size="lg" loading={loading} className="group w-full">
          Sign In <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Button>
      </form>

      <div className="mt-6 border-t border-surface-border pt-5 dark:border-white/10 space-y-2.5 text-center text-xs text-slate-500 dark:text-slate-400">
        <p>
          New to LCH?{' '}
          <Link to="/signup" className="font-semibold text-brand-cyan hover:underline">
            Create an account
          </Link>
        </p>
        <p>
          Pending verification?{' '}
          <Link to="/verify-email" className="font-medium text-slate-600 hover:text-brand-cyan hover:underline dark:text-slate-300">
            Verify email with OTP
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export function AdminLoginPage() {
  const { login, user, loading: authLoading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  if (!authLoading && user?.role === ROLES.ADMIN) {
    return <Navigate to="/app" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password, true);
      toast.success('Admin session verified');
      navigate('/app');
    } catch (err) {
      toast.error('Authentication failed', extractApiError(err, 'Invalid email or password'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      isAdmin
      title="Admin Console Sign In"
      subtitle="Restricted governance access for authorized platform administrators."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Admin Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <PasswordInput
          label="Password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
          Authenticate Admin <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
      <div className="mt-5 flex items-center justify-between border-t border-surface-border pt-4 text-xs dark:border-white/10">
        <Link to="/login" className="text-slate-500 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white">
          ← Standard Login
        </Link>
        <Link to="/forgot-password" className="font-medium text-brand-cyan hover:underline">
          Forgot password?
        </Link>
      </div>
    </AuthShell>
  );
}

export function SignupPage() {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showOptional, setShowOptional] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    accountType: 'user',
    country: '',
    state: '',
    city: '',
    address: '',
    referralSource: '',
    password: '',
    confirmPassword: '',
  });

  if (!authLoading && user) {
    return <Navigate to="/app" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanFullName = sanitizeText(form.fullName, 120);
    const cleanEmail = String(form.email || '').trim().toLowerCase();
    const cleanCity = sanitizeText(form.city, 100);
    const cleanState = sanitizeText(form.state, 100);
    const cleanCountry = sanitizeText(form.country, 100);
    const phoneCheck = validatePhoneNumber(form.phone, { required: true });

    if (cleanFullName.length < 2 || !isValidEmail(cleanEmail)) {
      toast.error('Invalid registration fields', 'Verify your name and work email address.');
      return;
    }
    if (cleanCity.length < 2 || cleanState.length < 2 || cleanCountry.length < 2) {
      toast.error('Location required', 'City, state, and country must each be at least 2 characters.');
      return;
    }
    if (!phoneCheck.valid) {
      toast.error('Invalid phone number', phoneCheck.error);
      return;
    }
    const cleanPhone = phoneCheck.normalized;
    if (!isStrongPassword(form.password)) {
      toast.error('Weak password', 'Use 10–128 chars with uppercase, lowercase, number, and symbol.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Password mismatch', 'Confirm password must match.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        fullName: cleanFullName,
        email: cleanEmail,
        phone: cleanPhone,
        accountType: 'user',
        city: cleanCity,
        state: cleanState,
        country: cleanCountry,
        address: sanitizeText(form.address, 350) || undefined,
        referralSource: sanitizeText(form.referralSource, 150) || undefined,
        password: form.password,
        confirmPassword: form.confirmPassword,
      };
      const res = await authApi.signup(payload);
      if (res?.data?.user?.emailVerified) {
        toast.success('Account activated', res?.message || 'Your account is active and you may sign in.');
        navigate('/login');
      } else {
        toast.success('Account created', res?.message || 'Check your email for the 6-digit verification OTP.');
        navigate(`/verify-email?email=${encodeURIComponent(cleanEmail)}`);
      }
    } catch (err) {
      toast.error('Signup failed', extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      badge="NEW USER ACCOUNT"
      icon={UserPlus}
      maxWidthClass="max-w-lg"
      compact
      title="Create your User Account"
      subtitle="Register to submit inquiries, verify updates, and track your requests."
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Full Name *"
            required
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
          <PhoneInput
            label="Phone *"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>

        <Input
          label="Email Address *"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />

        <div className="grid gap-3 sm:grid-cols-3">
          <Input label="City *" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <Input label="State *" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          <Input label="Country *" required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <PasswordInput
            label="Password *"
            required
            minLength={10}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <PasswordInput
            label="Confirm Password *"
            required
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          />
        </div>

        <PasswordStrengthMeter password={form.password} confirmPassword={form.confirmPassword} />

        <div>
          <button
            type="button"
            onClick={() => setShowOptional((v) => !v)}
            className="text-xs font-medium text-brand-cyan hover:underline"
          >
            {showOptional ? '− Hide optional address & referral' : '+ Add address & referral (optional)'}
          </button>
          <AnimatePresence initial={false}>
            {showOptional && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="overflow-hidden"
              >
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Address"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                  <Input
                    label="Referral Source"
                    value={form.referralSource}
                    onChange={(e) => setForm({ ...form, referralSource: e.target.value })}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Button type="submit" variant="primary" size="lg" loading={loading} className="group w-full">
          Create Account <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Button>
      </form>
      <p className="mt-4 border-t border-surface-border pt-3 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-brand-cyan hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const toast = useToast();
  const initialEmail = params.get('email') || user?.email || '';
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(params.get('email') ? 60 : 0);
  const [maxAttemptsHit, setMaxAttemptsHit] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanOtp = String(otp || '').replace(/\D/g, '').slice(0, 6);
    if (!isValidEmail(cleanEmail)) {
      toast.error('Invalid email', 'Enter the email address used during signup.');
      return;
    }
    if (!/^\d{6}$/.test(cleanOtp)) {
      toast.error('Invalid OTP', 'Enter the 6-digit verification code.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.verifyEmail({
        email: cleanEmail,
        otp: cleanOtp,
        purpose: 'email_verification',
      });
      const verifiedUser = res?.data?.user;
      if (user && verifiedUser) {
        setUser((prev) => ({ ...(prev || {}), ...verifiedUser, emailVerified: true }));
      }
      toast.success('Email verified', res?.message || 'Email verified successfully. You may now sign in.');
      navigate(user ? '/app' : '/login');
    } catch (err) {
      const code = err?.response?.data?.error?.code;
      if (code === 'OTP_MAX_ATTEMPTS') {
        setMaxAttemptsHit(true);
      }
      toast.error('Verification failed', extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      toast.error('Email required', 'Enter your account email before requesting a new OTP.');
      return;
    }
    if (cooldown > 0 || resending) return;
    setResending(true);
    try {
      const res = await authApi.resendVerification({
        email: cleanEmail,
        purpose: 'email_verification',
      });
      setMaxAttemptsHit(false);
      setCooldown(60);
      toast.info(
        'OTP Sent',
        res?.message || 'If an eligible account matches that email, a verification OTP has been sent.'
      );
    } catch (err) {
      const code = err?.response?.data?.error?.code;
      if (code === 'VERIFICATION_COOLDOWN') {
        setCooldown(60);
      }
      toast.error('Could not resend', extractApiError(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      badge="ACCOUNT ACTIVATION"
      icon={MailCheck}
      title="Verify your email"
      subtitle="Enter the 6-digit OTP sent to your inbox to activate your account."
    >
      <div className="mb-4 flex items-center justify-between rounded-xl border border-surface-border bg-surface-canvas/70 px-3.5 py-2 text-xs text-slate-600 dark:border-white/10 dark:bg-obsidian-950/60 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-brand-cyan" />
          OTP valid for 5 minutes
        </span>
        {cooldown > 0 && (
          <span className="font-mono text-[11px] font-semibold text-brand-azure dark:text-brand-sky">
            Resend in {cooldown}s
          </span>
        )}
      </div>

      {maxAttemptsHit && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Maximum OTP attempts exceeded. Please request a fresh verification code below.</span>
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-4">
        <Input
          label="Account Email *"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <OtpDigitInput
          label="6-Digit Verification OTP *"
          value={otp}
          onChange={setOtp}
        />
        <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
          <MailCheck className="h-4 w-4" /> Verify Email
        </Button>
      </form>

      <div className="mt-5 border-t border-surface-border pt-4 dark:border-white/10 space-y-2.5">
        {cooldown > 0 && (
          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <motion.div
              className="h-full bg-brand-cyan"
              initial={{ width: '100%' }}
              animate={{ width: `${(cooldown / 60) * 100}%` }}
              transition={{ duration: 0.4, ease: 'linear' }}
            />
          </div>
        )}
        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || resending}
            className="inline-flex items-center gap-1.5 font-semibold text-brand-cyan hover:underline disabled:text-slate-400 disabled:no-underline"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
            {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend verification OTP'}
          </button>
          <Link to={user ? '/app' : '/login'} className="text-slate-500 hover:underline dark:text-slate-400">
            {user ? 'Back to Workspace' : 'Back to Sign In'}
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      toast.error('Invalid email', 'Enter your account work email address.');
      return;
    }
    setLoading(true);
    try {
      await authApi.forgotPassword({ email: cleanEmail });
      setEmail(cleanEmail);
      setSent(true);
      toast.success('Reset link sent', 'Check your inbox if an active account matches that email.');
    } catch (err) {
      toast.error('Request failed', extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      badge="PASSWORD RECOVERY"
      icon={KeyRound}
      title="Reset Password"
      subtitle="We will email you a secure reset link and a 6-digit recovery OTP."
    >
      <div className="mb-5 flex items-center gap-2 text-[11px] font-mono">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold ${sent ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-brand-cyan/10 text-brand-azure dark:text-brand-sky'}`}>
          1. Request Code
        </span>
        <span className="h-px flex-1 bg-surface-border dark:bg-white/10" />
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold ${sent ? 'bg-brand-cyan/10 text-brand-azure dark:text-brand-sky' : 'text-slate-400'}`}>
          2. Verify &amp; Reset
        </span>
      </div>

      <AnimatePresence mode="wait">
        {sent ? (
          <motion.div
            key="forgot-sent"
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
            className="text-center space-y-4 py-3"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/25">
              <KeyRound className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <p className="font-display text-base font-bold text-obsidian-900 dark:text-white">
                Recovery Instructions Dispatched
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                If an active account exists for <strong>{email}</strong>, both a 1-hour reset link and a 6-digit OTP have been sent.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <Link
                to={`/reset-password?email=${encodeURIComponent(email)}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-navy px-4 py-2 text-xs font-semibold text-white hover:bg-obsidian-800 dark:bg-brand-cyan dark:text-obsidian-950 transition"
              >
                Enter 6-Digit OTP <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link to="/login" className="text-xs font-semibold text-slate-500 hover:underline dark:text-slate-300">
                Back to Login
              </Link>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="forgot-form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <Input
              label="Work Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" variant="primary" size="lg" loading={loading} className="group w-full">
              Send Reset Instructions <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Button>
            <div className="flex items-center justify-between border-t border-surface-border pt-4 text-xs dark:border-white/10">
              <Link to="/login" className="text-slate-500 hover:underline dark:text-slate-400">
                ← Back to Login
              </Link>
              <Link to="/reset-password" className="font-semibold text-brand-cyan hover:underline">
                Already have token / OTP?
              </Link>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}

export function AcceptInvitePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAccept = async (e) => {
    e.preventDefault();
    if (!token || token.trim().length < 20) {
      toast.error('Invalid token', 'Enter a valid invitation token (minimum 20 characters).');
      return;
    }
    if (!isStrongPassword(password)) {
      toast.error('Weak password', 'Use 10–128 chars with uppercase, lowercase, number, and symbol.');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Password mismatch', 'Confirm password must match.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.acceptInvite({ token: token.trim(), password });
      toast.success('Invitation accepted', res?.message || 'Your account is now active. Sign in to continue.');
      navigate('/login');
    } catch (err) {
      toast.error('Activation failed', extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      badge="WORKSPACE INVITATION"
      icon={ShieldCheck}
      title="Accept Workspace Invitation"
      subtitle="Set a strong password to activate your invited internal or client portal account."
    >
      <form onSubmit={handleAccept} className="space-y-4">
        <Input
          label="Invitation Token *"
          required
          className="font-mono text-xs"
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
        <PasswordInput
          label="Create Password *"
          required
          minLength={10}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <PasswordInput
          label="Confirm Password *"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        <PasswordStrengthMeter password={password} confirmPassword={confirmPassword} />
        <Button type="submit" variant="primary" size="lg" loading={loading} className="group w-full">
          Activate Account <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Button>
      </form>
      <p className="mt-5 border-t border-surface-border pt-4 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
        Already activated?{' '}
        <Link to="/login" className="font-semibold text-brand-cyan hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const urlToken = params.get('token') || '';
  const urlEmail = params.get('email') || '';
  const [mode, setMode] = useState(urlToken ? 'token' : 'otp');
  const [token, setToken] = useState(urlToken);
  const [email, setEmail] = useState(urlEmail);
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanToken = token.trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanOtp = otp.trim();
    if (mode === 'token') {
      if (cleanToken.length < 20) {
        toast.error('Invalid reset token', 'Reset token must be at least 20 characters.');
        return;
      }
    } else {
      if (!isValidEmail(cleanEmail)) {
        toast.error('Invalid email', 'Enter your account email address.');
        return;
      }
      if (!/^\d{6}$/.test(cleanOtp)) {
        toast.error('Invalid OTP', 'Enter the 6-digit verification code.');
        return;
      }
    }
    if (!isStrongPassword(password)) {
      toast.error('Weak password', 'Use 10–128 chars with uppercase, lowercase, number, and symbol.');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Password mismatch', 'Confirm password must match.');
      return;
    }
    setLoading(true);
    try {
      const payload =
        mode === 'token'
          ? { token: cleanToken, password }
          : { email: cleanEmail, otp: cleanOtp, password };
      const res = await authApi.resetPassword(payload);
      toast.success('Password updated', res?.message || 'Sign in with your new password.');
      navigate('/login');
    } catch (err) {
      toast.error('Password reset failed', extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      badge="SET NEW PASSWORD"
      icon={KeyRound}
      title="Complete Password Reset"
      subtitle="Verify with your emailed 6-digit OTP or secure reset token to set a new password."
    >
      <div className="mb-5 flex items-center gap-2 text-[11px] font-mono">
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
          <Check className="h-3 w-3" /> 1. Requested
        </span>
        <span className="h-px flex-1 bg-surface-border dark:bg-white/10" />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-cyan/10 px-2.5 py-0.5 font-semibold text-brand-azure dark:text-brand-sky">
          2. Verify &amp; Reset
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-surface-border bg-surface-canvas p-1 mb-5 dark:border-white/10 dark:bg-obsidian-950">
        {[
          { key: 'otp', label: '6-Digit Email OTP' },
          { key: 'token', label: 'Reset Link Token' },
        ].map((item) => {
          const active = mode === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setMode(item.key)}
              className={`relative rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'text-brand-navy dark:text-white'
                  : 'text-slate-600 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="resetModeTab"
                  transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                  className="absolute inset-0 rounded-lg bg-white shadow-sm border border-surface-border/80 dark:bg-obsidian-800 dark:border-white/15"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <AnimatePresence mode="wait">
          {mode === 'token' ? (
            <motion.div
              key="mode-token"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            >
              <Input
                label="Reset Token *"
                required
                className="font-mono text-xs"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="mode-otp"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              className="space-y-4"
            >
              <Input
                label="Account Email *"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <OtpDigitInput
                label="6-Digit Recovery OTP *"
                value={otp}
                onChange={setOtp}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid gap-3 sm:grid-cols-2">
          <PasswordInput
            label="New Password *"
            required
            minLength={10}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PasswordInput
            label="Confirm New Password *"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>

        <PasswordStrengthMeter password={password} confirmPassword={confirmPassword} />

        <Button type="submit" variant="primary" size="lg" loading={loading} className="group w-full">
          Reset Password <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Button>
      </form>
      <p className="mt-5 border-t border-surface-border pt-4 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
        Need a new code?{' '}
        <Link to="/forgot-password" className="font-semibold text-brand-cyan hover:underline">
          Request another reset email
        </Link>
      </p>
    </AuthShell>
  );
}
