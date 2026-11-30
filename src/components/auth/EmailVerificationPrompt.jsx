import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, MailCheck, RefreshCw, ShieldAlert } from 'lucide-react';
import { authApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { isValidEmail } from '../../utils/security';
import { Button, Input } from '../ui/Primitives';
import { EASE_OUT_EXPO } from '../motion/MotionPrimitives';

/**
 * Reusable inline email-verification banner + 6-digit OTP verification flow.
 * Aligned with POST /api/v1/auth/resend-verification and POST /api/v1/auth/verify-email.
 */
export function EmailVerificationBanner({
  email,
  title = 'Email verification required',
  description = 'Verify your email address with a 6-digit OTP before submitting a business requirement or query.',
  onVerified,
  className = '',
}) {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const targetEmail = String(email || user?.email || '').trim().toLowerCase();

  const [expanded, setExpanded] = useState(false);
  const [otp, setOtp] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [otpSent, setOtpSent] = useState(false);
  const [maxAttemptsHit, setMaxAttemptsHit] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async () => {
    if (!isValidEmail(targetEmail)) {
      toast.error('Valid email required', 'No valid email address is associated with this account.');
      return;
    }
    if (cooldown > 0 || sending) return;

    setSending(true);
    try {
      const res = await authApi.resendVerification({
        email: targetEmail,
        purpose: 'email_verification',
      });
      setOtpSent(true);
      setExpanded(true);
      setMaxAttemptsHit(false);
      setCooldown(60);
      toast.info(
        'Verification OTP sent',
        res?.message || 'If an eligible account matches that email, a verification OTP has been sent.'
      );
    } catch (err) {
      const code = err?.response?.data?.error?.code;
      if (code === 'VERIFICATION_COOLDOWN') {
        setCooldown(60);
        setExpanded(true);
      }
      toast.error('Could not send OTP', extractApiError(err));
    } finally {
      setSending(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const cleanOtp = String(otp || '').replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(cleanOtp)) {
      toast.error('Invalid OTP', 'Enter the exact 6-digit verification code from your inbox.');
      return;
    }

    setVerifying(true);
    try {
      const res = await authApi.verifyEmail({
        email: targetEmail,
        otp: cleanOtp,
        purpose: 'email_verification',
      });
      const verifiedUser = res?.data?.user;
      if (verifiedUser) {
        setUser((prev) => (prev ? { ...prev, ...verifiedUser, emailVerified: true } : verifiedUser));
      } else if (user) {
        setUser((prev) => (prev ? { ...prev, emailVerified: true } : prev));
      }
      setOtp('');
      setExpanded(false);
      toast.success('Email verified', res?.message || 'Email verified successfully.');
      onVerified?.(verifiedUser);
    } catch (err) {
      const code = err?.response?.data?.error?.code;
      if (code === 'OTP_MAX_ATTEMPTS') {
        setMaxAttemptsHit(true);
      }
      toast.error('Verification failed', extractApiError(err));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      role="alert"
      className={`rounded-xl border border-amber-300/80 bg-amber-50/90 p-4 text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-100 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="font-display text-sm font-bold">{title}</p>
            <p className="text-xs text-amber-900/85 dark:text-amber-200/85 leading-relaxed">
              {description}
            </p>
            {targetEmail && (
              <p className="font-mono text-[11px] text-amber-800 dark:text-amber-300">
                Account email: <span className="font-semibold">{targetEmail}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={sending}
            disabled={cooldown > 0}
            onClick={handleSendOtp}
          >
            <MailCheck className="h-3.5 w-3.5" />
            {cooldown > 0 ? `Resend in ${cooldown}s` : otpSent ? 'Resend OTP' : 'Send Verification OTP'}
          </Button>
          {!expanded && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="rounded-lg border border-amber-400/50 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-white transition dark:border-amber-500/30 dark:bg-obsidian-900/60 dark:text-amber-200"
            >
              I have an OTP
            </button>
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.form
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
            onSubmit={handleVerifyOtp}
            className="overflow-hidden"
          >
            <div className="mt-4 border-t border-amber-300/60 pt-4 dark:border-amber-500/25 space-y-3">
              {maxAttemptsHit && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>Too many incorrect OTP attempts. Request a fresh 6-digit code above.</span>
                </div>
              )}
              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1 max-w-xs">
                  <Input
                    label="6-Digit Verification OTP (5-minute expiry)"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="482910"
                    className="font-mono tracking-[0.35em] text-center"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button type="submit" variant="primary" size="md" loading={verifying}>
                    <CheckCircle2 className="h-4 w-4" /> Verify Email
                  </Button>
                  <button
                    type="button"
                    disabled={cooldown > 0 || sending}
                    onClick={handleSendOtp}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-200/40 disabled:opacity-50 dark:text-amber-200"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${sending ? 'animate-spin' : ''}`} />
                    {cooldown > 0 ? `${cooldown}s` : 'Resend'}
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                Prefer the full verification page?{' '}
                <Link
                  to={`/verify-email?email=${encodeURIComponent(targetEmail)}`}
                  className="font-semibold underline hover:text-amber-950 dark:hover:text-white"
                >
                  Open Verify Email Page →
                </Link>
              </p>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
