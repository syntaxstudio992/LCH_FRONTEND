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
  Share2,
  ShieldAlert,
  Bell,
  LogOut,
  UserCircle,
  Layers,
  Compass,
  Info,
  MessageSquarePlus,
  ExternalLink,
  PanelLeftOpen,
  PanelLeftClose,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { LchLogo } from '../brand/LchLogo';
import { Avatar } from '../ui/Primitives';
import { OfflineBanner } from './OfflineBanner';
import { FullscreenMenu, HamburgerButton } from './FullscreenMenu';
import { SiteFooter } from './SiteFooter';
import { useAuth } from '../../hooks/useAuth';
import { ThemeToggle, useTheme } from '../../hooks/useTheme';
import { CommandPalette } from './CommandPalette';
import { healthApi, notificationsApi, publicApi } from '../../services/endpoints';
import { INTERNAL_ROLES, ROLES, STAFF_ROLES } from '../../utils/constants';
import { getAvatarUrl } from '../../utils/formatters';
import { sortServicesList } from '../../data/serviceCatalogMeta';
import { EASE_OUT_EXPO, PageTransition, ScrollProgressBar } from '../motion/MotionPrimitives';

const ROUTE_TITLES = [
  { prefix: '/app/overview', label: 'Company Overview' },
  { prefix: '/app/explore-services', label: 'Explore Services' },
  { prefix: '/app/about', label: 'About & Operating Model' },
  { prefix: '/app/conversation', label: 'Start a Conversation' },
  { prefix: '/app/projects/', label: 'Project Workspace' },
  { prefix: '/app/projects', label: 'Projects' },
  { prefix: '/app/tickets', label: 'Support Tickets' },
  { prefix: '/app/invoices', label: 'Invoices & Billing' },
  { prefix: '/app/clients', label: 'Organisations' },
  { prefix: '/app/inquiries', label: 'Inquiries CRM' },
  { prefix: '/app/tasks', label: 'Delivery Tasks' },
  { prefix: '/app/services', label: 'Service Catalogue' },
  { prefix: '/app/reports', label: 'Reports & Export' },
  { prefix: '/app/notifications', label: 'Notifications' },
  { prefix: '/app/profile', label: 'Profile & Settings' },
  { prefix: '/app/admin/users', label: 'User Lifecycle' },
  { prefix: '/app/admin/career', label: 'Career Management' },
  { prefix: '/app/admin/social-media', label: 'Social Media' },
  { prefix: '/app/admin/promotions', label: 'Promotional Popups' },
  { prefix: '/app/admin/settings', label: 'Site Settings & CMS' },
  { prefix: '/app/admin/audit-logs', label: 'Audit Logs' },
  { prefix: '/app', label: 'Executive Dashboard' },
];

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [apiReady, setApiReady] = useState(true);
  const [services, setServices] = useState([]);
  const [company, setCompany] = useState(null);
  const [socialChannels, setSocialChannels] = useState([]);
  const [hasPortfolio, setHasPortfolio] = useState(false);
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const avatarSrc = getAvatarUrl(user);
  const pageTitle = ROUTE_TITLES.find((r) => location.pathname.startsWith(r.prefix))?.label || 'Workspace';

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const loadShellOverview = (event) => {
      if (Array.isArray(event?.detail?.channels)) {
        setSocialChannels(event.detail.channels);
      }
      publicApi
        .getOverview(event ? { _v: Date.now() } : undefined)
        .then((res) => {
          const comp = res?.data?.company || null;
          const wc = res?.data?.websiteContent || {};
          setCompany(comp ? { ...comp, socialLinks: wc.socialLinks } : null);
          setSocialChannels(wc.socialChannels || []);
          const portfolioItems = (wc.portfolio || []).filter(
            (p) => !(p.thumbnail && p.thumbnail.sizeBytes != null && Number(p.thumbnail.sizeBytes) < 256)
          );
          setHasPortfolio(portfolioItems.length > 0);
        })
        .catch(() => {});
    };

    healthApi
      .checkV1()
      .then((res) => setApiReady(Boolean(res?.success)))
      .catch(() => setApiReady(false));
    publicApi
      .getServices()
      .then((res) => setServices(sortServicesList(res?.data?.services || [])))
      .catch(() => {});
    loadShellOverview();
    window.addEventListener('lch:social-updated', loadShellOverview);
    return () => window.removeEventListener('lch:social-updated', loadShellOverview);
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
        { to: '/app/projects', label: 'Projects', icon: FolderKanban, show: true },
        { to: '/app/tickets', label: 'Support Tickets', icon: LifeBuoy, show: role === ROLES.DELIVERY_LEAD || isClientOrg },
        { to: '/app/invoices', label: 'Invoices', icon: Receipt, show: isAdmin || isClientOrUser },
        { to: '/app/clients', label: 'My Organisation', icon: Building2, show: isClientOrg },
      ],
    },
    {
      label: 'Services & Company',
      items: [
        { to: '/app/overview', label: 'Overview', icon: Compass, show: true },
        { to: '/app/explore-services', label: 'Services', icon: Layers, show: true },
        { to: '/app/about', label: 'About & Model', icon: Info, show: true },
        { to: '/app/conversation', label: 'Start a Conversation', icon: MessageSquarePlus, accent: true, show: true },
      ],
    },
    {
      label: 'Delivery & Operations',
      items: [
        { to: '/app/inquiries', label: 'Inquiries CRM', icon: Inbox, show: isAdmin || role === ROLES.DELIVERY_LEAD },
        { to: '/app/clients', label: 'Clients', icon: Building2, show: isInternal && role !== ROLES.SPECIALIST },
        { to: '/app/tasks', label: 'Tasks', icon: CheckSquare, show: STAFF_ROLES.includes(role) && !isAdmin },
        { to: '/app/services', label: 'Service Catalogue', icon: Layers, show: isInternal && role !== ROLES.SPECIALIST },
        { to: '/app/reports', label: 'Reports & Export', icon: BarChart3, show: isInternal },
      ],
    },
    {
      label: 'Admin Governance',
      items: [
        { to: '/app/admin/users', label: 'User Lifecycle', icon: Users, show: isAdmin },
        { to: '/app/admin/career', label: 'Career Management', icon: Briefcase, show: isAdmin },
        { to: '/app/admin/social-media', label: 'Social Media', icon: Share2, show: isAdmin },
        { to: '/app/admin/promotions', label: 'Promotions', icon: Sparkles, show: isAdmin },
        { to: '/app/admin/settings', label: 'Site Settings & CMS', icon: Settings, show: isAdmin },
        { to: '/app/admin/audit-logs', label: 'Audit Logs', icon: ShieldAlert, show: isAdmin },
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate(isAdmin ? '/admin/login' : '/login');
  };

  const sidebarNode = (
    <div className="flex h-full flex-col bg-obsidian-900 text-slate-300 w-72">
      {/* Primary Brand Header inside Obsidian Left Sidebar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-4">
        <LchLogo to="/app" variant="dark" size="sm" showTagline={true} />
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
                  <span className="absolute inset-0 rounded-full bg-brand-cyan animate-ping opacity-60" aria-hidden="true" />
                  <span className="relative">{unreadCount > 99 ? '99+' : unreadCount}</span>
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
          const isGovernanceGroup = group.label === 'Admin Governance';
          return (
            <div key={group.label} className={isGovernanceGroup ? 'border-t border-white/10 pt-4' : ''}>
              <div className="px-3 mb-2 flex items-center justify-between">
                <p className={`font-mono text-[10px] font-semibold uppercase tracking-widest ${isGovernanceGroup ? 'text-brand-sky' : 'text-slate-500'}`}>
                  {group.label}
                </p>
                {isGovernanceGroup && (
                  <span className="rounded bg-brand-cyan/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-brand-sky border border-brand-cyan/25">
                    Admin
                  </span>
                )}
              </div>
              <nav className="space-y-1">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? 'text-brand-sky'
                            : item.accent
                              ? 'text-brand-sky hover:bg-brand-cyan/15 border border-brand-cyan/25 bg-brand-cyan/5'
                              : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span
                              layoutId="sidebarActiveNav"
                              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                              className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-cyan/20 to-indigo-500/20 border border-brand-cyan/30 shadow-sm pointer-events-none"
                              aria-hidden="true"
                            />
                          )}
                          <Icon className="relative z-10 h-4 w-4 shrink-0" />
                          <span className="relative z-10 truncate">{item.label}</span>
                        </>
                      )}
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
    <div className="h-dvh flex overflow-hidden bg-surface-canvas dark:bg-obsidian-950 transition-colors duration-300">
      {/* Single Desktop Left Navigation Sidebar (hidden automatically on client service focus views) */}
      <AnimatePresence initial={false}>
        {!hideDesktopSidebar && (
          <motion.aside
            key="desktop-sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 288, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
            className="hidden lg:block shrink-0 overflow-hidden border-r border-obsidian-800"
          >
            <div className="h-full w-72 overflow-y-auto">
              {sidebarNode}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Workspace Canvas — this div scrolls independently */}
      <div className="flex flex-1 flex-col min-w-0 overflow-y-auto">
          <ScrollProgressBar />
          <OfflineBanner />
          {/* Unified Responsive Top Header Bar matching PublicLayout */}
          <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl dark:border-white/10 dark:bg-obsidian-900/95">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3 min-w-0">
                <div className={hideDesktopSidebar ? 'block' : 'lg:hidden'}>
                  <LchLogo to="/app" variant={theme === 'dark' ? 'dark' : 'light'} className="shrink-0" />
                </div>

                {hideDesktopSidebar && (
                  <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-surface-border dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => setSidebarHiddenInFocus(false)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-white px-2.5 py-1.5 text-xs font-semibold text-obsidian-800 hover:border-brand-cyan/40 hover:text-brand-azure dark:border-white/10 dark:bg-obsidian-800 dark:text-slate-200 dark:hover:text-brand-sky transition"
                    >
                      <PanelLeftOpen className="h-3.5 w-3.5 text-brand-cyan" /> Sidebar
                    </button>
                    <Link
                      to="/app"
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-surface-muted hover:text-obsidian-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white transition"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard
                    </Link>
                  </div>
                )}

                {!hideDesktopSidebar && (
                  <div className="hidden lg:flex items-center gap-3 min-w-0">
                    <span className={`font-mono text-[11px] font-medium uppercase tracking-[0.14em] ${isAdmin ? 'rounded-md bg-brand-cyan/10 px-2 py-0.5 text-brand-azure dark:text-brand-sky border border-brand-cyan/20' : 'text-brand-cyan dark:text-brand-sky'}`}>
                      {isAdmin ? 'Admin Console' : 'Workspace'}
                    </span>
                    <span className="text-slate-300 dark:text-white/15">/</span>
                    <span className="truncate font-display text-sm font-semibold text-obsidian-900 dark:text-white">
                      {pageTitle}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <div className="hidden lg:flex items-center gap-2">
                  <CommandPalette />
                  <Link
                    to="/app/profile"
                    className="inline-flex items-center gap-2 rounded-xl border border-surface-border bg-surface-canvas/70 px-2.5 py-1 text-xs font-medium text-obsidian-800 hover:border-brand-cyan/40 transition dark:border-white/10 dark:bg-obsidian-800 dark:text-slate-200"
                    title="Profile & Settings"
                  >
                    <Avatar src={avatarSrc} name={user?.name} size="xs" rounded="rounded-lg" />
                    <span className="max-w-[90px] truncate">{user?.name?.split(' ')[0] || 'Account'}</span>
                  </Link>
                </div>

                <NavLink
                  to="/app/notifications"
                  className="relative flex h-8 w-8 min-[380px]:h-9 min-[380px]:w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-slate-200/80 bg-white/80 text-slate-600 transition-colors hover:border-brand-cyan/50 hover:bg-slate-100 dark:border-white/15 dark:bg-obsidian-800/80 dark:text-slate-300 dark:hover:bg-white/10"
                  aria-label="Notifications"
                  title="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-cyan px-1 font-mono text-[9px] font-bold text-white">
                      <span className="absolute inset-0 rounded-full bg-brand-cyan animate-ping opacity-60" aria-hidden="true" />
                      <span className="relative">{unreadCount > 99 ? '99+' : unreadCount}</span>
                    </span>
                  )}
                </NavLink>

                <ThemeToggle />

                <HamburgerButton open={menuOpen} onClick={() => setMenuOpen((v) => !v)} />
              </div>
            </div>
          </header>

          <FullscreenMenu
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            services={services}
            company={company}
            socialChannels={socialChannels}
            user={user}
            onSignOut={handleLogout}
            hasPortfolio={hasPortfolio}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 xl:px-10 max-w-7xl w-full mx-auto">
            <PageTransition key={location.pathname}>
              <Outlet />
            </PageTransition>
          </main>

          <SiteFooter
            services={services}
            company={company}
            socialChannels={socialChannels}
            user={user}
          />
      </div>
    </div>
  );
}
