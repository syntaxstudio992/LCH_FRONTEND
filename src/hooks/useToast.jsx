import { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ title, description, variant = 'info', duration = 4500 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, description, variant, duration }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  const toast = {
    success: (title, description) => addToast({ title, description, variant: 'success' }),
    error: (title, description) => addToast({ title, description, variant: 'error' }),
    info: (title, description) => addToast({ title, description, variant: 'info' }),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0 pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((t) => {
            const barColor =
              t.variant === 'success'
                ? 'bg-emerald-500'
                : t.variant === 'error'
                ? 'bg-rose-500'
                : 'bg-brand-cyan';
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                className="pointer-events-auto relative overflow-hidden flex items-start gap-3 rounded-xl border border-surface-border bg-white p-4 shadow-elevated dark:border-white/15 dark:bg-obsidian-900"
              >
                {t.variant === 'success' && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500 mt-0.5" />}
                {t.variant === 'error' && <AlertCircle className="h-5 w-5 shrink-0 text-rose-500 mt-0.5" />}
                {t.variant === 'info' && <Info className="h-5 w-5 shrink-0 text-brand-cyan mt-0.5" />}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-obsidian-900 dark:text-white">{t.title}</p>
                  {t.description && <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{t.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(t.id)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-white"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
                {t.duration > 0 && (
                  <motion.div
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: t.duration / 1000, ease: 'linear' }}
                    className={`absolute inset-x-0 bottom-0 h-[2px] origin-left ${barColor} opacity-80`}
                    aria-hidden="true"
                  />
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
