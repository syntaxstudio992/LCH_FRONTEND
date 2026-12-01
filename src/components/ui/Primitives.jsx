import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Loader2, X } from 'lucide-react';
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
      <input
        id={inputId}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-obsidian-900 placeholder:text-slate-400 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-brand-cyan/15 focus:border-brand-cyan focus:shadow-sm dark:bg-obsidian-950 dark:text-white dark:border-white/15 dark:placeholder:text-slate-500 ${
          error ? 'border-rose-400' : 'border-surface-border hover:border-slate-300 dark:hover:border-white/25'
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
  placeholder = '',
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
      <textarea
        id={inputId}
        rows={rows}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-obsidian-900 placeholder:text-slate-400 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-brand-cyan/15 focus:border-brand-cyan focus:shadow-sm dark:bg-obsidian-950 dark:text-white dark:border-white/15 dark:placeholder:text-slate-500 ${
          error ? 'border-rose-400' : 'border-surface-border hover:border-slate-300 dark:hover:border-white/25'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-500">{error}</p>}
    </div>
  );
}

export function Select({ label, error, children, className = '', id, ...props }) {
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
      <select
        id={inputId}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-obsidian-900 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-brand-cyan/15 focus:border-brand-cyan focus:shadow-sm dark:bg-obsidian-950 dark:text-white dark:border-white/15 ${
          error ? 'border-rose-400' : 'border-surface-border hover:border-slate-300 dark:hover:border-white/25'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-rose-500">{error}</p>}
    </div>
  );
}

/**
 * Accessible multi-select dropdown for choosing service verticals in inquiry forms.
 */
export function ServiceVerticalsDropdown({
  label = 'Select Service Verticals *',
  services = [],
  selected = [],
  onToggle,
  verticals = {},
  placeholder = 'Select service verticals...',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const labelId = useId();
  const listboxId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const selectedItems = services.filter((s) => selected.includes(s._id));
  const summaryText =
    selectedItems.length === 0
      ? placeholder
      : selectedItems.length === 1
      ? selectedItems[0].name
      : `${selectedItems.length} service verticals selected`;

  return (
    <div ref={rootRef} className={`relative space-y-1.5 ${className}`}>
      {label && (
        <label id={labelId} className="block text-xs font-medium text-obsidian-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <button
        type="button"
        aria-labelledby={label ? labelId : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3.5 py-2.5 text-left text-sm transition focus:outline-none focus:ring-2 focus:ring-brand-cyan/25 focus:border-brand-cyan dark:bg-obsidian-950 dark:border-white/15 ${
          open ? 'border-brand-cyan ring-2 ring-brand-cyan/25' : 'border-surface-border'
        }`}
      >
        <span className={`truncate ${selectedItems.length === 0 ? 'text-slate-400 dark:text-slate-500' : 'text-obsidian-900 dark:text-white font-medium'}`}>
          {summaryText}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${open ? 'rotate-180 text-brand-cyan' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={listboxId}
            role="listbox"
            aria-multiselectable="true"
            aria-labelledby={label ? labelId : undefined}
            initial={{ opacity: 0, y: -4, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.985 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="absolute left-0 right-0 z-30 mt-1 max-h-60 origin-top overflow-y-auto rounded-xl border border-surface-border bg-white p-1.5 shadow-elevated dark:border-white/15 dark:bg-obsidian-900"
          >
            {services.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-400">No service verticals available.</p>
            ) : (
              services.map((srv) => {
                const active = selected.includes(srv._id);
                const vMeta = verticals[srv.vertical];
                return (
                  <button
                    key={srv._id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => onToggle?.(srv._id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition ${
                      active
                        ? 'bg-brand-cyan/10 text-obsidian-900 font-semibold dark:text-white'
                        : 'text-slate-700 hover:bg-surface-muted dark:text-slate-200 dark:hover:bg-white/5'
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
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        active
                          ? 'border-brand-cyan bg-brand-cyan text-white'
                          : 'border-slate-300 dark:border-white/20'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {selectedItems.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          <AnimatePresence initial={false}>
            {selectedItems.map((srv) => (
              <motion.span
                layout
                key={srv._id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                className="inline-flex items-center gap-1 rounded-md border border-brand-cyan/30 bg-brand-cyan/10 px-2 py-0.5 text-[11px] font-medium text-obsidian-900 dark:text-slate-100"
              >
                <span>{srv.name}</span>
                <button
                  type="button"
                  onClick={() => onToggle?.(srv._id)}
                  aria-label={`Remove ${srv.name}`}
                  className="rounded p-0.5 text-slate-500 hover:text-rose-500 dark:text-slate-300"
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`lch-shimmer rounded-xl bg-slate-200/75 dark:bg-obsidian-800 ${className}`} />;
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
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
      className="flex flex-col items-center justify-center rounded-xl border border-dashed border-surface-border bg-white/60 px-6 py-14 text-center dark:border-white/15 dark:bg-obsidian-900/40"
    >
      {Icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-surface-muted text-slate-600 dark:bg-obsidian-800 dark:text-slate-300">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="font-display text-base font-semibold text-obsidian-900 dark:text-white">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  const headingId = useId();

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
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose?.();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian-950/55 p-4 backdrop-blur-sm overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby={headingId}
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
                <h2 id={headingId} className="font-display text-lg font-semibold text-obsidian-900 dark:text-white">{title}</h2>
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
            <div className="max-h-[80vh] overflow-y-auto p-6 overscroll-contain">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Drawer({ open, onClose, title, subtitle, children, width = 'max-w-2xl' }) {
  const headingId = useId();

  useEffect(() => {
    if (!open) return undefined;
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
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose?.();
          }}
          className="fixed inset-0 z-50 flex justify-end bg-obsidian-950/55 backdrop-blur-sm overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby={headingId}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
            className={`flex h-full w-full ${width} flex-col border-l border-surface-border bg-white shadow-elevated dark:border-white/15 dark:bg-obsidian-900 overscroll-contain`}
          >
            <div className="flex items-start justify-between gap-3 border-b border-surface-border px-6 py-4 dark:border-white/10">
              <div className="min-w-0">
                <h2 id={headingId} className="font-display text-lg font-semibold text-obsidian-900 dark:text-white truncate">
                  {title}
                </h2>
                {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-surface-muted hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                aria-label="Close panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 overscroll-contain">{children}</div>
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
