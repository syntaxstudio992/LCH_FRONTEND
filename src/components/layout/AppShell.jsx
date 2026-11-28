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
  ExternalLink,
  PanelLeftOpen,
  PanelLeftClose,
  RefreshCw,
} from 'lucide-react';
import { LchLogo } from '../brand/LchLogo';
import { Avatar } from '../ui/Primitives';
import { OfflineBanner } from './OfflineBanner';
import { useAuth } from '../../hooks/useAuth';
import { ThemeToggle, useTheme } from '../../hooks/useTheme';
import { CommandPalette } from './CommandPalette';
import { healthApi, notificationsApi } from '../../services/endpoints';
import { INTERNAL_ROLES, ROLES, STAFF_ROLES } from '../../utils/constants';
import { getAvatarUrl } from '../../utils/formatters';
import { EASE_OUT_EXPO, PageTransition } from '../motion/MotionPrimitives';

const ROUTE_TITLES = [
  { prefix: '/app/overview', label: 'Company Overview' },
  { prefix: '/app/explore-services', label: 'Explore Services' },
  { prefix: '/app/about', label: 'About & Operating Model' },
  { prefix: '/app/conversation', label: 'Start a Conversation' },
  { prefix: '/app/proposals', label: 'Proposals & Scope' },
  { prefix: '/app/projects/', label: 'Project Workspace' },
  { prefix: '/app/projects', label: 'Projects' },
  { prefix: '/app/tickets', label: 'Support Tickets' },
  { prefix: '/app/invoices', label: 'Invoices & Billing' },
  { prefix: '/app/clients', label: 'Organisations' },
  { prefix: '/app/inquiries', label: 'Inquiries CRM' },
  { prefix: '/app/tasks', label: 'Delivery Tasks' },
  { prefix: '/app/specialists', label: 'Specialists Registry' },
  { prefix: '/app/recruitment', label: 'Recruitment ATS' },
  { prefix: '/app/services', label: 'Service Catalogue' },
  { prefix: '/app/reports', label: 'Reports & Export' },
  { prefix: '/app/notifications', label: 'Notifications' },
  { prefix: '/app/profile', label: 'Profile & Settings' },
  { prefix: '/app/admin/users', label: 'User Lifecycle' },
  { prefix: '/app/admin/settings', label: 'Site Settings & CMS' },
  { prefix: '/app/admin/audit-logs', label: 'Audit Logs' },
  { prefix: '/app', label: 'Executive Dashboard' },
];

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [apiReady, setApiReady] = useState(true);
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const avatarSrc = getAvatarUrl(user);
  const pageTitle = ROUTE_TITLES.find((r) => location.pathname.startsWith(r.prefix))?.label || 'Workspace';

  useEffect(() => {
    healthApi
      .checkV1()
      .then((res) => setApiReady(Boolean(res?.success)))
      .catch(() => setApiReady(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    const fetchUnread = () => {
      notificationsApi
        .list({ unreadOnly: true, limit: 1 })
        .then((res) => setUnreadCount(Number(res?.data?.unreadCount ?? res?.data?.total ?? 0)))
        .catch(() => {});
    };
    fetchUnread();
    window.addEventListener('lch:notifications-updated', fetchUnread);
    return () => window.removeEventListener('lch:notifications-updated', fetchUnread);
  }, [user, location.pathname]);

  const role = String(user?.role || ROLES.CLIENT).toLowerCase();
  const isAdmin = role === ROLES.ADMIN;
  const isInternal = INTERNAL_ROLES.includes(role);
  const isClientOrg = role === ROLES.CLIENT;
  const isClientOrUser = role === ROLES.CLIENT || role === ROLES.USER;

  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/app';
  const isServiceFocusRoute = isClientOrUser && normalizedPath !== '/app';

  const routeKey = `${location.pathname}${location.search}`;
  const [sidebarHiddenState, setSidebarHiddenState] = useState({ key: routeKey, hidden: isServiceFocusRoute });

  const sidebarHiddenInFocus =
    sidebarHiddenState.key === routeKey ? sidebarHiddenState.hidden : isServiceFocusRoute;

  const setSidebarHiddenInFocus = (hidden) => {
    setSidebarHiddenState({ key: routeKey, hidden });
  };

  useEffect(() => {
    setSidebarHiddenState({ key: routeKey, hidden: isServiceFocusRoute });
  }, [routeKey, isServiceFocusRoute]);

  const hideDesktopSidebar = isServiceFocusRoute && sidebarHiddenInFocus;

  const navGroups = [
    {
      label: 'Core Workspace',
      items: [
        { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true, show: true },
        { to: '/app/proposals', label: 'Proposals', icon: FileText, show: !isAdmin && (isInternal || isClientOrg) },
        { to: '/app/projects', label: 'Projects', icon: FolderKanban, show: !isAdmin },
        { to: '/app/tickets', label: 'Support Tickets', icon: LifeBuoy, show: !isAdmin && (role === ROLES.DELIVERY_LEAD || isClientOrg) },
        { to: '/app/invoices', label: 'Invoices', icon: Receipt, show: !isAdmin && isClientOrg },
        { to: '/app/clients', label: 'My Organisation', icon: Building2, show: isClientOrg },
      ],
    },
    {
      label: 'Services & Company',
      items: [
        { to: '/app/overview', label: 'Overview', icon: Compass, show: !isAdmin },
        { to: '/app/explore-services', label: 'Services', icon: Layers, show: !isAdmin },
        { to: '/app/about', label: 'About & Model', icon: Info, show: !isAdmin },
        { to: '/app/conversation', label: 'Start a Conversation', icon: MessageSquarePlus, accent: true, show: !isAdmin },
      ],
    },
    {
      label: 'Delivery & Operations',
      items: [
        { to: '/app/inquiries', label: 'Inquiries CRM', icon: Inbox, show: isAdmin || role === ROLES.DELIVERY_LEAD },
        { to: '/app/clients', label: 'Clients', icon: Building2, show: isInternal && role !== ROLES.SPECIALIST },
        { to: '/app/tasks', label: 'Tasks', icon: CheckSquare, show: STAFF_ROLES.includes(role) },
        { to: '/app/specialists', label: 'Specialists', icon: Users, show: isAdmin || role === ROLES.DELIVERY_LEAD },
        { to: '/app/recruitment', label: 'Recruitment ATS', icon: Briefcase, show: isAdmin },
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
    navigate(isAdmin ? '/admin/login' : '/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-obsidian-900 text-slate-300">
      {/* Primary Brand Header inside Obsidian Left Sidebar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-4">
        <LchLogo to="/app" variant="dark" size="sm" showTagline={true} />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
        {isServiceFocusRoute && (
          <button
            type="button"
            onClick={() => setSidebarHiddenInFocus(true)}
            className="hidden lg:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition"
            aria-label="Hide sidebar"
            title="Hide Navigation Sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Unified Left-Sidebar Utility Strip: Portal Status, Theme, Notifications & Quick Jump */}
      <div className="border-b border-white/10 px-3.5 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[10px] font-medium text-slate-300">
            <span className={`h-2 w-2 shrink-0 rounded-full ${apiReady ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            <span className="truncate">{isAdmin ? 'Admin Console' : 'Client & Delivery Hub'}</span>
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('lch:admin-refresh'))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white transition"
                aria-label="Refresh Admin Panel"
                title="Refresh Active View"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            )}
            <ThemeToggle className="!h-8 !w-8 !border-white/15 !bg-white/5 !text-slate-200 hover:!bg-white/10 hover:!text-white" />
            <NavLink
              to="/app/notifications"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `relative flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                  isActive
                    ? 'border-brand-cyan/50 bg-brand-cyan/15 text-brand-sky'
                    : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white'
                }`
              }
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell className="h-3.5 w-3.5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-cyan px-1 font-mono text-[9px] font-bold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </NavLink>
          </div>
        </div>

        <CommandPalette variant="sidebar" />
      </div>

      {/* Single Left Navigation Tree */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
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
                            ? 'bg-gradient-to-r from-brand-cyan/20 to-indigo-500/20 text-brand-sky border border-brand-cyan/30 shadow-sm'
                            : item.accent
                              ? 'text-brand-sky hover:bg-brand-cyan/15 border border-brand-cyan/25 bg-brand-cyan/5'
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

      {/* Left Sidebar Account & Session Controls */}
      <div className="border-t border-white/10 p-3 space-y-2">
        <NavLink
          to="/app/profile"
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl p-2 transition ${
              isActive ? 'bg-white/10' : 'hover:bg-white/5'
            }`
          }
        >
          <Avatar src={avatarSrc} name={user?.name} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user?.name || 'User'}</p>
            <p className="truncate font-mono text-[10px] uppercase text-slate-400">{role.replace('_', ' ')}</p>
          </div>
          <UserCircle className="h-4 w-4 text-slate-400 shrink-0" />
        </NavLink>

        <div className="grid grid-cols-2 gap-1.5">
          <Link
            to="/"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Public Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-rose-300 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas dark:bg-obsidian-950 transition-colors duration-300">
      <OfflineBanner />
      <div className="flex flex-1 min-h-0">
        {/* Single Desktop Left Navigation Sidebar (hidden automatically on client service focus views) */}
        {!hideDesktopSidebar && (
          <aside className="hidden lg:block w-72 shrink-0 border-r border-obsidian-800">
            <div className="sticky top-0 h-screen">
              <SidebarContent />
            </div>
          </aside>
        )}

        {/* Mobile Slide-Over Sidebar Drawer */}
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
                className="relative w-72 max-w-[85vw]"
              >
                <SidebarContent />
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main Workspace Canvas (Mobile-only compact drawer trigger bar, ZERO desktop top navbar) */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="lg:hidden sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-surface-border bg-white/95 px-4 backdrop-blur-xl dark:border-white/10 dark:bg-obsidian-900/95">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <LchLogo
                to="/app"
                variant={theme === 'dark' ? 'dark' : 'light'}
                compact={true}
                showTagline={false}
              />
              <span className="truncate text-xs font-semibold text-obsidian-900 dark:text-white">
                {pageTitle}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <ThemeToggle className="!h-8 !w-8" />
              <NavLink
                to="/app/notifications"
                className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-surface-border text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:bg-obsidian-800 dark:text-slate-300"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-cyan px-1 font-mono text-[9px] font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </NavLink>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 xl:px-10 max-w-7xl w-full mx-auto">
            {hideDesktopSidebar && (
              <div className="hidden lg:flex items-center justify-between gap-3 mb-5 pb-3 border-b border-surface-border dark:border-white/10">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSidebarHiddenInFocus(false)}
                    className="inline-flex items-center gap-2 rounded-xl border border-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-obsidian-800 shadow-sm hover:border-brand-cyan/40 hover:text-brand-azure dark:border-white/10 dark:bg-obsidian-900 dark:text-slate-200 dark:hover:text-brand-sky transition"
                  >
                    <PanelLeftOpen className="h-3.5 w-3.5 text-brand-cyan" /> Show Menu
                  </button>
                  <Link
                    to="/app"
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-surface-muted hover:text-obsidian-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white transition"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" /> Back to Dashboard
                  </Link>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  {pageTitle}
                </span>
              </div>
            )}
            <PageTransition key={location.pathname}>
              <Outlet />
            </PageTransition>
          </main>
        </div>
      </div>
    </div>
  );
}
