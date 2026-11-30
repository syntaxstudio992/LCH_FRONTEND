import { useEffect, useState } from 'react';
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
  AlertTriangle,
  RefreshCw,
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

function AuthShell({ title, subtitle, children, isAdmin = false }) {
  const { theme } = useTheme();
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-surface-canvas dark:bg-obsidian-950">
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-brand-navy bg-architectural-grid p-10 xl:p-12 text-white dark:bg-obsidian-900 dark:border-r dark:border-white/10">
        <div>
          <div className="flex items-center justify-between">
            <LchLogo to="/" variant="dark" />
          </div>
          <div className="mt-14">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-sky-300">
              {isAdmin ? 'ADMINISTRATION GATEWAY' : 'WORKSPACE PORTAL'}
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold leading-snug tracking-tight">
              One coordinated hub for teams, technology, and growth.
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed max-w-md">
              Lakshya Corporate Hub brings HR & Recruitment, IT & Software, Digital Marketing, and E-Commerce together under structured milestone governance.
            </p>
          </div>
        </div>

        <div className="space-y-5 border-t border-white/10 pt-8">
          {TRUST_POINTS.map((pt) => (
            <div key={pt.num} className="flex items-start gap-3.5">
              <span className="font-mono text-xs font-semibold text-sky-300 mt-0.5">{pt.num}</span>
              <div>
                <p className="text-sm font-semibold text-white">{pt.title}</p>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{pt.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-400">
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
            className="hidden lg:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Overview
          </Link>
          <ThemeToggle />
        </div>

        <div className="mx-auto w-full max-w-md py-8">
          <div className="mb-7">
            {isAdmin && (
              <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-surface-muted px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-navy dark:border-white/10 dark:bg-obsidian-800 dark:text-sky-300">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-cyan" /> Admin Auth Gateway
              </span>
            )}
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-obsidian-900 dark:text-white">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>

          <div className="rounded-xl border border-surface-border bg-white p-6 sm:p-8 shadow-card dark:border-white/10 dark:bg-obsidian-900">
            {children}
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          © 2026 Lakshya Corporate Hub (LCH). Protected by JWT & httpOnly session rotation.
        </p>
      </div>
    </div>
  );
}

function PasswordInput({ label, value, onChange, placeholder = '', ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-medium text-obsidian-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full rounded-lg border border-surface-border bg-white px-3.5 py-2.5 pr-10 text-sm text-obsidian-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 focus:ring-brand-cyan/25 focus:border-brand-cyan dark:bg-obsidian-950 dark:text-white dark:border-white/15 dark:placeholder:text-slate-500"
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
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
      title="Sign in to LCH"
      subtitle="Access your Lakshya Corporate Hub workspace."
    >
      {unverifiedEmail && (
        <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/35 dark:text-amber-100 space-y-2">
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
      )}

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
          <Link to="/admin/login" className="font-medium text-slate-500 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white">
            Admin Console →
          </Link>
        </div>
        <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
          Sign In <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <div className="mt-6 space-y-2 text-center text-xs text-slate-500 dark:text-slate-400">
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

  const pwChecks = [
    { label: '10+ chars', ok: form.password.length >= 10 },
    { label: 'Uppercase', ok: /[A-Z]/.test(form.password) },
    { label: 'Lowercase', ok: /[a-z]/.test(form.password) },
    { label: 'Number', ok: /\d/.test(form.password) },
    { label: 'Symbol', ok: /[^A-Za-z0-9]/.test(form.password) },
  ];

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
      title="Create your User Account"
      subtitle="Register as a user to submit inquiries, verify updates, and track your requests."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-brand-cyan/25 bg-brand-cyan/5 px-3 py-2 text-xs text-obsidian-800 dark:border-brand-cyan/30 dark:bg-brand-cyan/10 dark:text-slate-200">
          <span className="font-medium">Account Type</span>
          <span className="rounded bg-brand-cyan/15 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-brand-navy dark:text-brand-sky">
            User
          </span>
        </div>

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

        <div className="flex flex-wrap gap-1.5">
          {pwChecks.map((c) => (
            <span
              key={c.label}
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-medium border ${
                c.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-surface-border bg-surface-muted text-slate-500 dark:border-white/10 dark:bg-obsidian-950 dark:text-slate-400'
              }`}
            >
              {c.ok && <Check className="h-2.5 w-2.5" />}
              {c.label}
            </span>
          ))}
        </div>

        <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
          Create Account <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
      <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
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
    <AuthShell title="Verify your email" subtitle="Enter the 6-digit OTP sent to your inbox (5-minute expiry).">
      {maxAttemptsHit && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Maximum OTP attempts exceeded. Please request a fresh verification code below.</span>
        </div>
      )}
      <form onSubmit={handleVerify} className="space-y-4">
        <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input
          label="6-Digit OTP"
          required
          inputMode="numeric"
          maxLength={6}
          placeholder="482910"
          className="font-mono tracking-[0.35em] text-center text-lg"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
        />
        <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
          <MailCheck className="h-4 w-4" /> Verify Email
        </Button>
      </form>
      <div className="mt-4 flex items-center justify-between text-xs">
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
    <AuthShell title="Reset Password" subtitle="We will email you a secure password reset link.">
      {sent ? (
        <div className="text-center space-y-4 py-4">
          <KeyRound className="mx-auto h-10 w-10 text-brand-cyan" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            If an active account exists for <strong>{email}</strong>, both a reset link and a 6-digit OTP have been dispatched.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to={`/reset-password?email=${encodeURIComponent(email)}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-navy px-4 py-2 text-xs font-semibold text-white hover:bg-obsidian-800 dark:bg-brand-cyan dark:text-obsidian-950"
            >
              Enter 6-Digit OTP <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/login" className="text-xs font-semibold text-slate-500 hover:underline dark:text-slate-300">
              Back to Login
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Work Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
            Send Reset Instructions
          </Button>
          <div className="flex items-center justify-between text-xs pt-1">
            <Link to="/login" className="text-slate-500 hover:underline dark:text-slate-400">
              ← Back to Login
            </Link>
            <Link to="/reset-password" className="font-semibold text-brand-cyan hover:underline">
              Already have token / OTP?
            </Link>
          </div>
        </form>
      )}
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
        <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
          Activate Account <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
      <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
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
      title="Complete Password Reset"
      subtitle="Verify with your emailed 6-digit OTP or secure reset token to set a new password."
    >
      <div className="grid grid-cols-2 gap-2 mb-4">
        {[
          { key: 'otp', label: '6-Digit Email OTP' },
          { key: 'token', label: 'Reset Link Token' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setMode(item.key)}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              mode === item.key
                ? 'border-brand-cyan bg-brand-cyan/10 text-brand-navy dark:text-white'
                : 'border-surface-border bg-white text-slate-600 dark:border-white/10 dark:bg-obsidian-950 dark:text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'token' ? (
          <Input
            label="Reset Token *"
            required
            className="font-mono text-xs"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
        ) : (
          <>
            <Input
              label="Account Email *"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="6-Digit OTP *"
              required
              maxLength={6}
              className="font-mono tracking-[0.35em] text-center text-lg"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
          </>
        )}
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
        <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
          Reset Password <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
      <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
        Need a new code?{' '}
        <Link to="/forgot-password" className="font-semibold text-brand-cyan hover:underline">
          Request another reset email
        </Link>
      </p>
    </AuthShell>
  );
}
