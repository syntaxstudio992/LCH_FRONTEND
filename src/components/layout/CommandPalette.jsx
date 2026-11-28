import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  LayoutDashboard,
  FileText,
  FolderKanban,
  Receipt,
  Layers,
  MessageSquarePlus,
  SunMoon,
  ArrowRight,
  Compass,
  Info,
  UserCircle,
  Bell,
} from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { INTERNAL_ROLES, ROLES } from '../../utils/constants';
import { EASE_OUT_EXPO } from '../motion/MotionPrimitives';

export function CommandPalette({ variant = 'default', className = '' }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { toggleTheme, theme } = useTheme();
  const { user } = useAuth();
  const isPortal = Boolean(user);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isAdmin = user?.role === ROLES.ADMIN;
  const canSeeProposals = user && !isAdmin && (INTERNAL_ROLES.includes(user.role) || user.role === ROLES.CLIENT);
  const canSeeInvoices = user && !isAdmin && user.role === ROLES.CLIENT;

  const actions = [
    ...(!isAdmin
      ? [
          { label: 'Overview', group: isPortal ? 'Workspace' : 'Public', icon: Compass, run: () => navigate(isPortal ? '/app/overview' : '/') },
          { label: 'Explore Service Verticals', group: isPortal ? 'Workspace' : 'Public', icon: Layers, run: () => navigate(isPortal ? '/app/explore-services' : '/services') },
          { label: 'About LCH & Operating Model', group: isPortal ? 'Workspace' : 'Public', icon: Info, run: () => navigate(isPortal ? '/app/about' : '/about') },
          { label: 'Start a Conversation (Inquiry)', group: isPortal ? 'Workspace' : 'Public', icon: MessageSquarePlus, run: () => navigate(isPortal ? '/app/conversation' : '/contact') },
        ]
      : []),
    ...(user
      ? [
          { label: 'Open Executive Dashboard', group: 'Workspace', icon: LayoutDashboard, run: () => navigate('/app') },
          ...(isAdmin
            ? [
                { label: 'Inquiries CRM', group: 'Operations', icon: Compass, run: () => navigate('/app/inquiries') },
                { label: 'Client Organisations', group: 'Operations', icon: Layers, run: () => navigate('/app/clients') },
                { label: 'User Lifecycle & Invites', group: 'Admin', icon: UserCircle, run: () => navigate('/app/admin/users') },
                { label: 'Site Settings & CMS', group: 'Admin', icon: Info, run: () => navigate('/app/admin/settings') },
                { label: 'Audit Logs', group: 'Admin', icon: Bell, run: () => navigate('/app/admin/audit-logs') },
              ]
            : []),
          ...(canSeeProposals
            ? [{ label: 'View Proposals & Approvals', group: 'Workspace', icon: FileText, run: () => navigate('/app/proposals') }]
            : []),
          ...(!isAdmin
            ? [{ label: 'Active Projects & Milestones', group: 'Workspace', icon: FolderKanban, run: () => navigate('/app/projects') }]
            : []),
          ...(canSeeInvoices
            ? [{ label: 'Invoices & Billing', group: 'Workspace', icon: Receipt, run: () => navigate('/app/invoices') }]
            : []),
          { label: 'Profile, Avatar & Security', group: 'Account', icon: UserCircle, run: () => navigate('/app/profile') },
          { label: 'Notifications Inbox', group: 'Account', icon: Bell, run: () => navigate('/app/notifications') },
        ]
      : [{ label: 'Sign In to Client / Staff Portal', group: 'Account', icon: LayoutDashboard, run: () => navigate('/login') }]),
    {
      label: `Switch to ${theme === 'dark' ? 'Alabaster Light' : 'Obsidian Studio'} Mode`,
      group: 'Preferences',
      icon: SunMoon,
      run: () => toggleTheme(),
    },
  ];

  const filtered = actions.filter((a) => a.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          variant === 'sidebar'
            ? `flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300 transition hover:border-brand-cyan/40 hover:bg-white/10 hover:text-white ${className}`
            : `hidden sm:inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500 transition hover:border-brand-cyan/40 hover:text-obsidian-900 dark:border-white/10 dark:bg-obsidian-800/80 dark:text-slate-400 dark:hover:text-white ${className}`
        }
      >
        <span className="inline-flex items-center gap-1.5">
          <Search className="h-3.5 w-3.5 shrink-0 text-brand-sky" />
          <span className={variant === 'sidebar' ? '' : 'hidden xl:inline'}>Quick Jump</span>
        </span>
        <kbd
          className={
            variant === 'sidebar'
              ? 'rounded bg-obsidian-950/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-400 border border-white/10'
              : 'rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-400 shadow-sm dark:bg-obsidian-900'
          }
        >
          ⌘K
        </kbd>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-obsidian-950/70 pt-20 p-4 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -10 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-2xl border border-surface-border bg-white shadow-elevated dark:border-white/15 dark:bg-obsidian-900"
            >
              <div className="flex items-center gap-3 border-b border-surface-border px-4 py-3 dark:border-white/10">
                <Search className="h-4 w-4 text-brand-cyan" />
                <input
                  autoFocus
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Jump to services, projects, proposals, or toggle theme..."
                  className="w-full bg-transparent text-sm text-obsidian-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
                />
              </div>
              <div className="max-h-72 overflow-y-auto p-2 space-y-1">
                {filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        item.run();
                        setOpen(false);
                        setQuery('');
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-obsidian-800 hover:bg-brand-cyan/10 hover:text-brand-azure dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-brand-sky transition"
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-brand-cyan" />
                        <span className="font-medium">{item.label}</span>
                      </span>
                      <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-slate-400">
                        {item.group} <ArrowRight className="h-3 w-3" />
                      </span>
                    </button>
                  );
                })}
                {filtered.length === 0 && (
                  <p className="py-6 text-center text-xs text-slate-400">No matching commands.</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
