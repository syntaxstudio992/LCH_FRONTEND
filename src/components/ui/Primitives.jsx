import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, X } from 'lucide-react';
import { formatStatusLabel, getInitials, getStatusStyle } from '../../utils/formatters';
import { isSafeHttpUrl, sanitizePhoneInput, validatePhoneNumber } from '../../utils/security';
import { EASE_OUT_EXPO } from '../motion/MotionPrimitives';

export function Avatar({ src, name = '', size = 'md', rounded = 'rounded-xl', className = '' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const sizes = {
    xs: 'h-7 w-7 text-[10px]',
    sm: 'h-8 w-8 text-[11px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm',
    xl: 'h-16 w-16 text-lg',
  };

  const showImg = src && isSafeHttpUrl(src) && !failed;

  if (showImg) {
    return (
      <img
        src={src}
        alt={name || 'User avatar'}
        onError={() => setFailed(true)}
        className={`shrink-0 object-cover border border-brand-cyan/30 bg-surface-muted dark:bg-obsidian-800 ${rounded} ${sizes[size]} ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-brand-cyan/15 font-display font-bold text-brand-azure dark:text-brand-sky border border-brand-cyan/25 ${rounded} ${sizes[size]} ${className}`}
      aria-label={name || 'Avatar initials'}
    >
      {getInitials(name)}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  const variants = {
    primary:
      'bg-brand-navy text-white hover:bg-obsidian-800 dark:bg-brand-cyan dark:hover:bg-brand-sky focus-visible:ring-brand-cyan shadow-sm',
    obsidian:
      'bg-obsidian-900 text-white hover:bg-obsidian-800 border border-slate-700/60 focus-visible:ring-brand-cyan',
    secondary:
      'bg-white text-obsidian-900 border border-surface-border hover:bg-surface-muted dark:bg-obsidian-800 dark:text-slate-100 dark:border-white/15 dark:hover:bg-obsidian-700 focus-visible:ring-brand-cyan',
    ghost:
      'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-obsidian-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white focus-visible:ring-slate-400',
    danger:
      'bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-500',
  };

  const sizes = {
    sm: 'h-8 px-3.5 text-xs rounded-lg gap-1.5',
    md: 'h-10 px-4 text-sm rounded-lg gap-2',
    lg: 'h-11 px-6 text-sm rounded-lg gap-2',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ children, className = '', hoverable = false, ...props }) {
  return (
    <div
      className={`rounded-xl border border-surface-border bg-surface-card shadow-card dark:border-white/10 dark:bg-obsidian-900 ${
        hoverable
          ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated hover:border-slate-300 dark:hover:border-white/20'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function StatusBadge({ status, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide ${getStatusStyle(
        status
      )} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {formatStatusLabel(status)}
    </span>
  );
}

export function CodeBadge({ code, className = '' }) {
  if (!code) return null;
  return (
    <span
      className={`inline-flex items-center rounded border border-surface-border bg-surface-muted px-2 py-0.5 font-mono text-[11px] font-medium text-obsidian-700 dark:border-white/10 dark:bg-obsidian-800 dark:text-slate-300 ${className}`}
    >
      {code}
    </span>
  );
}

export function Input({ label, error, className = '', id, ...props }) {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-obsidian-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-obsidian-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 focus:ring-brand-cyan/25 focus:border-brand-cyan dark:bg-obsidian-950 dark:text-white dark:border-white/15 dark:placeholder:text-slate-500 ${
          error ? 'border-rose-400' : 'border-surface-border'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-500">{error}</p>}
    </div>
  );
}

export function PhoneInput({
  label = 'Phone Number',
  value = '',
  onChange,
  required = false,
  error,
  placeholder = '9876543210 or +91 9876543210',
  ...props
}) {
  const [touched, setTouched] = useState(false);
  const validation = validatePhoneNumber(value, { required });
  const showValidation = touched || String(value || '').trim().length > 0;
  const computedError = error || (showValidation && !validation.valid ? validation.error : '');

  const handlePhoneChange = (e) => {
    const cleaned = sanitizePhoneInput(e.target.value);
    if (onChange) {
      onChange({
        ...e,
        target: {
          ...e.target,
          name: props.name || e.target?.name,
          value: cleaned,
        },
      });
    }
  };

  return (
    <Input
      label={label}
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      maxLength={20}
      placeholder={placeholder}
      required={required}
      value={value}
      onChange={handlePhoneChange}
      onBlur={(e) => {
        setTouched(true);
        props.onBlur?.(e);
      }}
      error={computedError}
      aria-invalid={Boolean(computedError)}
      {...props}
    />
  );
}

export function Textarea({ label, error, className = '', id, rows = 3, ...props }) {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-obsidian-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        rows={rows}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-obsidian-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 focus:ring-brand-cyan/25 focus:border-brand-cyan dark:bg-obsidian-950 dark:text-white dark:border-white/15 dark:placeholder:text-slate-500 ${
          error ? 'border-rose-400' : 'border-surface-border'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-500">{error}</p>}
    </div>
  );
}

export function Select({ label, error, children, className = '', id, ...props }) {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-obsidian-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <select
        id={inputId}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-obsidian-900 transition focus:outline-none focus:ring-2 focus:ring-brand-cyan/25 focus:border-brand-cyan dark:bg-obsidian-950 dark:text-white dark:border-white/15 ${
          error ? 'border-rose-400' : 'border-surface-border'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-rose-500">{error}</p>}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-slate-200/70 dark:bg-obsidian-800 ${className}`} />;
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-3 p-4">
      <Skeleton className="h-9 w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-surface-border bg-white/60 px-6 py-14 text-center dark:border-white/15 dark:bg-obsidian-900/40">
      {Icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-surface-muted text-slate-600 dark:bg-obsidian-800 dark:text-slate-300">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="font-display text-base font-semibold text-obsidian-900 dark:text-white">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className={`w-full ${maxWidth} rounded-xl border border-surface-border bg-white shadow-elevated overflow-hidden dark:border-white/15 dark:bg-obsidian-900`}
          >
            <div className="flex items-start justify-between border-b border-surface-border px-6 py-4 dark:border-white/10">
              <div>
                <h2 className="font-display text-lg font-semibold text-obsidian-900 dark:text-white">{title}</h2>
                {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-muted hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[80vh] overflow-y-auto p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function PageHeader({ badge, title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-surface-border pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-white/10">
      <div>
        {badge && (
          <span className="mb-1.5 inline-block font-mono text-[11px] font-medium uppercase tracking-wider text-brand-azure dark:text-brand-sky">
            {badge}
          </span>
        )}
        <h1 className="font-display text-2xl font-bold tracking-tight text-obsidian-900 dark:text-white">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
