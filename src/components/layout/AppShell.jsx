import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Inbox,
  Building2,
  FileText,
  FolderKanban,
  CheckSquare,
  Users,
  Briefcase,
  LifeBuoy,
  Receipt,
  BarChart3,
  Settings,
  ShieldAlert,
  Bell,
  LogOut,
  Menu,
  X,
  UserCircle,
  Layers,
  Compass,
  Info,
  MessageSquarePlus,
} from 'lucide-react';
import { LchLogo } from '../brand/LchLogo';
import { OfflineBanner } from './OfflineBanner';
import { useAuth } from '../../hooks/useAuth';
import { ThemeToggle } from '../../hooks/useTheme';
import { CommandPalette } from './CommandPalette';
import { healthApi, notificationsApi } from '../../services/endpoints';
import { INTERNAL_ROLES, ROLES } from '../../utils/constants';
import { getInitials } from '../../utils/formatters';
import { EASE_OUT_EXPO, PageTransition } from '../motion/MotionPrimitives';

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [apiReady, setApiReady] = useState(true);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    healthApi
      .checkV1()
      .then((res) => setApiReady(Boolean(res?.success)))
      .catch(() => setApiReady(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    notificationsApi
      .list({ unreadOnly: true, limit: 1 })
      .then((res) => setUnreadCount(Number(res?.data?.unreadCount ?? res?.data?.total ?? 0)))
      .catch(() => {});
  }, [user, location.pathname]);

  const role = user?.role || ROLES.CLIENT;
  const isAdmin = role === ROLES.ADMIN;
  const isInternal = INTERNAL_ROLES.includes(role);
  const isClientOrg = role === ROLES.CLIENT;
  const isClientOrUser = role === ROLES.CLIENT || role === ROLES.USER;

  const navGroups = [
    {
      label: 'Core Workspace',
      items: [
        { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true, show: true },
        { to: '/app/proposals', label: 'Proposals', icon: FileText, show: isInternal || isClientOrg },
        { to: '/app/projects', label: 'Projects', icon: FolderKanban, show: true },
        { to: '/app/tickets', label: 'Support Tickets', icon: LifeBuoy, show: isAdmin || role === ROLES.DELIVERY_LEAD || isClientOrg },
        { to: '/app/invoices', label: 'Invoices', icon: Receipt, show: isAdmin || isClientOrg },
        { to: '/app/clients', label: 'My Organisation', icon: Building2, show: isClientOrg },
      ],
    },
    {
      label: 'Services & Company',
      items: [
        { to: '/', label: 'Overview', icon: Compass, end: true, show: true },
        { to: '/services', label: 'Services', icon: Layers, show: true },
        { to: '/about', label: 'About & Model', icon: Info, show: true },
        { to: '/contact', label: 'Start a Conversation', icon: MessageSquarePlus, show: true },
      ],
    },
    {
      label: 'Delivery & Operations',
      items: [
        { to: '/app/inquiries', label: 'Inquiries CRM', icon: Inbox, show: isAdmin || role === ROLES.DELIVERY_LEAD },
        { to: '/app/clients', label: 'Clients', icon: Building2, show: isInternal && role !== ROLES.SPECIALIST },
        { to: '/app/tasks', label: 'Tasks', icon: CheckSquare, show: isInternal },
        { to: '/app/specialists', label: 'Specialists', icon: Users, show: isAdmin || role === ROLES.DELIVERY_LEAD },
        { to: '/app/recruitment', label: 'Recruitment ATS', icon: Briefcase, show: isAdmin || role === ROLES.RECRUITER || isClientOrg },
        { to: '/app/services', label: 'Service Catalogue', icon: Layers, show: isInternal && role !== ROLES.SPECIALIST },
        { to: '/app/reports', label: 'Reports & Export', icon: BarChart3, show: isInternal },
      ],
    },
    {
      label: 'Admin Governance',
      items: [
        { to: '/app/admin/users', label: 'User Lifecycle', icon: Users, show: isAdmin },
        { to: '/app/admin/settings', label: 'Site Settings & CMS', icon: Settings, show: isAdmin },
        { to: '/app/admin/audit-logs', label: 'Audit Logs', icon: ShieldAlert, show: isAdmin },
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-obsidian-900 text-slate-300">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <LchLogo to="/" variant="dark" showTagline={false} />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter((i) => i.show);
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              <p className="px-3 mb-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {group.label}
              </p>
              <nav className="space-y-1">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                          isActive
                            ? 'bg-gradient-to-r from-brand-cyan/20 to-indigo-500/20 text-brand-sky border border-brand-cyan/30 shadow-glow-sm'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          );
        })}
      </div>

      <div className="border-t border-white/10 p-3 space-y-2">
        <NavLink
          to="/app/profile"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-3 rounded-xl p-2 hover:bg-white/5 transition"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-cyan/30 to-indigo-500/30 font-display text-xs font-bold text-brand-sky">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.name || 'User'}</p>
            <p className="truncate font-mono text-[10px] uppercase text-slate-400">{role.replace('_', ' ')}</p>
          </div>
          <UserCircle className="h-4 w-4 text-slate-400" />
        </NavLink>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:bg-rose-500/10 hover:text-rose-300 transition"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas dark:bg-obsidian-950 transition-colors duration-300">
      <OfflineBanner />
      <div className="flex flex-1 min-h-0">
        <aside className="hidden lg:block w-64 shrink-0 border-r border-obsidian-800">
          <div className="sticky top-0 h-screen">
            <SidebarContent />
          </div>
        </aside>

        <AnimatePresence>
          {sidebarOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-obsidian-950/60 backdrop-blur-sm"
                onClick={() => setSidebarOpen(false)}
              />
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                className="relative w-72 max-w-full"
              >
                <SidebarContent />
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <div className="flex flex-1 flex-col min-w-0">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-surface-border bg-white/85 px-4 sm:px-6 backdrop-blur-xl dark:border-white/10 dark:bg-obsidian-900/85">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="hidden sm:inline-flex items-center gap-2 rounded-full border border-surface-border bg-surface-canvas px-3 py-1 font-mono text-[11px] font-medium text-slate-600 dark:border-white/10 dark:bg-obsidian-800 dark:text-slate-300">
                <span className={`h-2 w-2 rounded-full ${apiReady ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                LCH Executive Workspace
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {isClientOrUser && (
                <Link
                  to="/contact"
                  className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-brand-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-obsidian-800 dark:bg-brand-cyan dark:text-obsidian-950 transition"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" /> Start a Conversation
                </Link>
              )}
              <CommandPalette />
              <ThemeToggle />
              <NavLink
                to="/app/notifications"
                className="relative rounded-xl border border-surface-border p-2 text-slate-600 hover:bg-slate-50 hover:text-obsidian-900 transition dark:border-white/15 dark:bg-obsidian-800/80 dark:text-slate-300 dark:hover:text-white"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-cyan px-1 font-mono text-[10px] font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </NavLink>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            <PageTransition key={location.pathname}>
              <Outlet />
            </PageTransition>
          </main>
        </div>
      </div>
    </div>
  );
}
