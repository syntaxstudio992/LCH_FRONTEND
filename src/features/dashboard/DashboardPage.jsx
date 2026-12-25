import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FolderKanban,
  FileText,
  Inbox,
  Receipt,
  Users,
  ArrowUpRight,
  Activity,
  LifeBuoy,
  Layers,
  MessageSquarePlus,
  Compass,
  Bell,
  CheckCircle2,
  Download,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Settings,
  Building2,
  Briefcase,
  Share2,
  Sparkles,
  TrendingUp,
  Eye,
  MousePointerClick,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { extractApiError } from '../../services/api';
import { adminApi, projectsApi, promotionsApi, publicApi, reportsApi, usersApi } from '../../services/endpoints';
import { INTERNAL_ROLES, ROLES, VERTICALS } from '../../utils/constants';
import { formatCurrency, formatDate, formatDateTime, getAvatarUrl } from '../../utils/formatters';
import { sortServicesList } from '../../data/serviceCatalogMeta';
import { Avatar, Button, Card, CodeBadge, PageHeader, Skeleton, StatusBadge } from '../../components/ui/Primitives';
import { AnimatedNumber, EASE_OUT_EXPO, RadialProgressRing, SpotlightCard, StaggerContainer, StaggerItem } from '../../components/motion/MotionPrimitives';

export function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const isAdmin = user?.role === ROLES.ADMIN;
  const isInternal = INTERNAL_ROLES.includes(user?.role);
  const isClient = user?.role === ROLES.CLIENT;
  const isClientOrUser = isClient || user?.role === ROLES.USER;

  const [adminData, setAdminData] = useState(null);
  const [promotions, setPromotions] = useState([]);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [summary, setSummary] = useState(null);
  const [projects, setProjects] = useState([]);
  const [services, setServices] = useState([]);
  const [myInquiries, setMyInquiries] = useState([]);
  const [myInquiriesTotal, setMyInquiriesTotal] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(() => {
    setLoading(true);
    const reqs = [
      isAdmin ? adminApi.dashboard() : reportsApi.mySummary(),
      isAdmin ? promotionsApi.list().catch(() => null) : Promise.resolve(null),
      !isAdmin ? projectsApi.list({ limit: 5 }).catch(() => null) : Promise.resolve(null),
      isClientOrUser ? publicApi.getServices().catch(() => null) : Promise.resolve(null),
      isClientOrUser ? usersApi.getMyInquiries({ limit: 5 }).catch(() => null) : Promise.resolve(null),
    ];

    Promise.all(reqs)
      .then(([firstRes, promoRes, projRes, svcRes, inqRes]) => {
        if (isAdmin) {
          setAdminData(firstRes?.data || null);
          const promoList = promoRes?.data?.promotions ?? promoRes?.data?.campaigns ?? promoRes?.data;
          setPromotions(Array.isArray(promoList) ? promoList : []);
          setLastSyncedAt(new Date());
        } else {
          setSummary(firstRes?.data || null);
        }
        if (projRes) {
          const projList = projRes?.data?.projects ?? projRes?.data;
          setProjects(Array.isArray(projList) ? projList : []);
        }
        if (svcRes) {
          const svcList = svcRes?.data?.services ?? svcRes?.data;
          setServices(sortServicesList(Array.isArray(svcList) ? svcList : []));
        }
        if (inqRes) {
          const inqList = Array.isArray(inqRes?.data?.inquiries) ? inqRes.data.inquiries : [];
          setMyInquiries(inqList);
          setMyInquiriesTotal(typeof inqRes?.meta?.total === 'number' ? inqRes.meta.total : inqList.length);
        }
      })
      .catch((err) => toast.error('Dashboard sync warning', extractApiError(err)))
      .finally(() => setLoading(false));
  }, [isAdmin, isClientOrUser]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const onAdminRefresh = () => loadDashboard();
    window.addEventListener('lch:admin-refresh', onAdminRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onAdminRefresh);
  }, [loadDashboard]);

  const sumByStatus = (arr) => (arr || []).reduce((acc, item) => acc + (item.count || 0), 0);

  const kpis = isAdmin
    ? [
        {
          label: 'Total Users',
          sublabel: 'Platform accounts',
          value: adminData?.users?.total ?? 0,
          icon: Users,
          to: '/app/admin/users',
          accent: 'text-brand-cyan',
          badgeBg: 'bg-brand-cyan/10 border-brand-cyan/20',
        },
        {
          label: 'Total Inquiries',
          sublabel: 'CRM intake pipeline',
          value: sumByStatus(adminData?.inquiries?.byStatus),
          icon: Inbox,
          to: '/app/inquiries',
          accent: 'text-amber-500',
          badgeBg: 'bg-amber-500/10 border-amber-500/20',
        },
        {
          label: 'Active Clients',
          sublabel: 'Client organisations',
          value: adminData?.clients?.total ?? 0,
          icon: Building2,
          to: '/app/clients',
          accent: 'text-emerald-500',
          badgeBg: 'bg-emerald-500/10 border-emerald-500/20',
        },
        {
          label: 'Active Services',
          sublabel: 'Live catalogue lines',
          value: adminData?.services?.byActiveState?.find((s) => s._id === true)?.count ?? 0,
          icon: Layers,
          to: '/app/services',
          accent: 'text-indigo-500 dark:text-indigo-400',
          badgeBg: 'bg-indigo-500/10 border-indigo-500/20',
        },
      ]
    : user?.role === ROLES.SPECIALIST
    ? [
        { label: 'Assigned Projects', value: summary?.assignedProjects ?? projects.length, icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'Open Tasks', value: summary?.openTasks ?? 0, icon: Activity, to: '/app/tasks', accent: 'text-amber-500' },
        { label: 'Unread Alerts', value: summary?.unreadNotifications ?? 0, icon: Bell, to: '/app/notifications', accent: 'text-sky-500' },
        { label: 'My Profile', value: 1, icon: Users, to: '/app/profile', accent: 'text-indigo-400' },
      ]
    : user?.role === ROLES.DELIVERY_LEAD
    ? [
        { label: 'Active Projects', value: summary?.activeProjects ?? projects.length, icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'New Inquiries', value: summary?.newInquiries ?? 0, icon: Inbox, to: '/app/inquiries', accent: 'text-amber-500' },
        { label: 'Team Tasks', value: summary?.openTasks ?? 0, icon: Activity, to: '/app/tasks', accent: 'text-emerald-500' },
        { label: 'Open Tickets', value: summary?.openTickets ?? 0, icon: LifeBuoy, to: '/app/tickets', accent: 'text-sky-500' },
      ]
    : user?.role === ROLES.RECRUITER
    ? [
        { label: 'Active Projects', value: summary?.activeProjects ?? projects.length, icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'Open Tasks', value: summary?.openTasks ?? 0, icon: Activity, to: '/app/tasks', accent: 'text-emerald-500' },
        { label: 'Client Roster', value: summary?.activeProjects ?? projects.length, icon: Users, to: '/app/clients', accent: 'text-amber-500' },
        { label: 'Unread Alerts', value: summary?.unreadNotifications ?? 0, icon: Bell, to: '/app/notifications', accent: 'text-sky-500' },
      ]
    : user?.role === ROLES.USER
    ? [
        { label: 'My Inquiries', value: myInquiries.length, icon: Inbox, to: '/app/conversation', accent: 'text-amber-500' },
        { label: 'Active Projects', value: summary?.activeProjects ?? projects.length, icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'Unpaid Invoices', value: summary?.unpaidInvoices ?? 0, icon: Receipt, to: '/app/invoices', accent: 'text-indigo-400' },
        { label: 'Unread Alerts', value: summary?.unreadNotifications ?? 0, icon: Bell, to: '/app/notifications', accent: 'text-sky-500' },
      ]
    : [
        { label: 'Active Projects', value: summary?.activeProjects ?? projects.length, icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'My Inquiries', value: myInquiries.length, icon: Inbox, to: '/app/conversation', accent: 'text-amber-500' },
        { label: 'Open Tickets', value: summary?.openTickets ?? 0, icon: LifeBuoy, to: '/app/tickets', accent: 'text-sky-500' },
        { label: 'Unpaid Invoices', value: summary?.unpaidInvoices ?? 0, icon: Receipt, to: '/app/invoices', accent: 'text-indigo-400' },
      ];

  const adminPromoStats = isAdmin
    ? (() => {
        const active = promotions.filter((p) => p.lifecycleStatus === 'active');
        const scheduled = promotions.filter((p) => p.lifecycleStatus === 'scheduled');
        const impressions = promotions.reduce((acc, p) => acc + (p.metrics?.impressions || 0), 0);
        const clicks = promotions.reduce((acc, p) => acc + (p.metrics?.clicks || 0), 0);
        const ctr = impressions > 0 ? Math.round((clicks / impressions) * 1000) / 10 : 0;
        return {
          total: promotions.length,
          activeCount: active.length,
          scheduledCount: scheduled.length,
          impressions,
          clicks,
          ctr,
          topActive: active[0] || scheduled[0] || null,
        };
      })()
    : null;

  return (
    <div>
      {isAdmin ? (
        <section className="relative mb-6 overflow-hidden rounded-2xl border border-brand-navy/20 bg-gradient-to-br from-brand-navy via-obsidian-900 to-obsidian-950 p-6 sm:p-7 text-white shadow-elevated dark:border-white/10">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-brand-cyan/15 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-indigo-500/10 blur-3xl" aria-hidden="true" />
          <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Admin Command Center
                </span>
                <span className="font-mono text-[11px] text-slate-300/80">
                  {adminPromoStats?.activeCount || 0} active promo{adminPromoStats?.activeCount === 1 ? '' : 's'}
                </span>
                {lastSyncedAt && (
                  <span className="font-mono text-[11px] text-slate-400">
                    • Synced {lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Welcome back, {user?.name?.split(' ')[0] || 'Admin'}
              </h1>
              <p className="max-w-2xl text-xs sm:text-sm text-slate-300 leading-relaxed">
                Unified governance across users, client accounts, CRM inquiries, festival promotions, and audit logs.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={loadDashboard}
                disabled={loading}
                className="!border-white/20 !bg-white/10 !text-white hover:!bg-white/20"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
              <Link to="/app/admin/promotions">
                <Button
                  variant="secondary"
                  size="sm"
                  className="!border-amber-400/40 !bg-amber-400/15 !text-amber-200 hover:!bg-amber-400/25"
                >
                  <Sparkles className="h-4 w-4" /> Promotions
                </Button>
              </Link>
              <Link to="/app/admin/settings">
                <Button
                  variant="secondary"
                  size="sm"
                  className="!border-white/20 !bg-white/10 !text-white hover:!bg-white/20"
                >
                  <Settings className="h-4 w-4" /> CMS &amp; Settings
                </Button>
              </Link>
              <Link to="/app/admin/users">
                <Button variant="primary" size="sm" className="!bg-brand-cyan !text-obsidian-950 hover:!bg-brand-sky">
                  <Users className="h-4 w-4" /> Manage Users
                </Button>
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <PageHeader
          badge={`SIGNED IN AS ${(user?.role || 'user').replace(/_/g, ' ').toUpperCase()}`}
          title={`Welcome back, ${user?.name?.split(' ')[0] || 'Partner'}`}
          description="Real-time overview of milestones, projects, and engagement activity across Lakshya Corporate Hub."
          actions={
            isClientOrUser ? (
              <div className="flex flex-wrap items-center gap-2">
                <Link to="/app/explore-services">
                  <Button variant="secondary" size="sm">
                    <Layers className="h-4 w-4" /> Explore Services
                  </Button>
                </Link>
                <Link to="/app/conversation">
                  <Button variant="primary" size="sm">
                    <MessageSquarePlus className="h-4 w-4" /> Start a Conversation
                  </Button>
                </Link>
              </div>
            ) : (
              <Button variant="secondary" size="sm" onClick={loadDashboard} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
            )
          }
        />
      )}

      {loading ? (
        <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : (
        <StaggerContainer className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <StaggerItem key={kpi.label}>
                <Link to={kpi.to} className="block group">
                  <SpotlightCard className="p-5 transition-all duration-200 group-hover:-translate-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{kpi.label}</span>
                        {kpi.sublabel && (
                          <p className="font-mono text-[10px] text-slate-400 mt-0.5">{kpi.sublabel}</p>
                        )}
                      </div>
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${kpi.badgeBg || 'border-surface-border bg-surface-canvas dark:border-white/10 dark:bg-obsidian-800'}`}>
                        <Icon className={`h-4 w-4 ${kpi.accent}`} />
                      </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                      <span className="font-display text-2xl sm:text-3xl font-bold text-obsidian-900 dark:text-white tabular-nums">
                        <AnimatedNumber value={kpi.value} prefix={kpi.isMoney ? '₹' : ''} />
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 group-hover:text-brand-azure dark:group-hover:text-brand-sky transition">
                        Open <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </SpotlightCard>
                </Link>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      )}

      {isAdmin && (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <Card className="p-5 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand-cyan" />
                <h2 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">
                  Administration &amp; Operations Command Grid
                </h2>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Governance</span>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2.5">
              {[
                { label: 'Promotional Popups', desc: 'Festival offers & banners', to: '/app/admin/promotions', icon: Sparkles },
                { label: 'User Lifecycle', desc: 'Roles & 360° profiles', to: '/app/admin/users', icon: Users },
                { label: 'Career Management', desc: 'Openings & applications', to: '/app/admin/career', icon: Briefcase },
                { label: 'Social Media', desc: 'Channels & links', to: '/app/admin/social-media', icon: Share2 },
                { label: 'Site Settings & CMS', desc: 'Copy, SEO & branding', to: '/app/admin/settings', icon: Settings },
                { label: 'Audit Logs', desc: 'Compliance trail', to: '/app/admin/audit-logs', icon: ShieldAlert },
                { label: 'Inquiries CRM', desc: 'Leads & intake queue', to: '/app/inquiries', icon: Inbox },
                { label: 'Organisations', desc: 'Client roster', to: '/app/clients', icon: Building2 },
                { label: 'Service Catalogue', desc: 'Vertical offerings', to: '/app/services', icon: Layers },
              ].map((item) => {
                const QIcon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group flex items-start gap-2.5 rounded-xl border border-surface-border bg-surface-canvas/60 p-3 transition hover:border-brand-cyan/40 hover:bg-white hover:shadow-sm dark:border-white/10 dark:bg-obsidian-950/60 dark:hover:bg-obsidian-800/70"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-cyan/10 text-brand-cyan transition-transform duration-200 group-hover:scale-105">
                      <QIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-obsidian-900 dark:text-white group-hover:text-brand-azure dark:group-hover:text-brand-sky truncate">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>

          <div className="space-y-6">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  <h2 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">
                    Promotional Campaigns
                  </h2>
                </div>
                <Link to="/app/admin/promotions" className="text-[11px] font-semibold text-brand-azure dark:text-brand-sky hover:underline">
                  Manage →
                </Link>
              </div>
              {loading ? (
                <Skeleton className="h-24 w-full" />
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-surface-border bg-surface-canvas/70 p-2.5 dark:border-white/10 dark:bg-obsidian-950/60">
                      <p className="inline-flex items-center gap-1 text-[10px] font-mono uppercase text-slate-400">
                        <Eye className="h-3 w-3 text-brand-cyan" /> Views
                      </p>
                      <p className="mt-1 font-display text-base font-bold text-obsidian-900 dark:text-white tabular-nums">
                        {adminPromoStats?.impressions ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-surface-border bg-surface-canvas/70 p-2.5 dark:border-white/10 dark:bg-obsidian-950/60">
                      <p className="inline-flex items-center gap-1 text-[10px] font-mono uppercase text-slate-400">
                        <MousePointerClick className="h-3 w-3 text-emerald-500" /> Clicks
                      </p>
                      <p className="mt-1 font-display text-base font-bold text-obsidian-900 dark:text-white tabular-nums">
                        {adminPromoStats?.clicks ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-surface-border bg-surface-canvas/70 p-2.5 dark:border-white/10 dark:bg-obsidian-950/60">
                      <p className="inline-flex items-center gap-1 text-[10px] font-mono uppercase text-slate-400">
                        <TrendingUp className="h-3 w-3 text-amber-500" /> CTR
                      </p>
                      <p className="mt-1 font-display text-base font-bold text-obsidian-900 dark:text-white tabular-nums">
                        {adminPromoStats?.ctr ?? 0}%
                      </p>
                    </div>
                  </div>
                  {adminPromoStats?.topActive ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs">
                      <span className="font-semibold text-obsidian-900 dark:text-white truncate">
                        {adminPromoStats.topActive.title}
                      </span>
                      <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-600 dark:text-emerald-300">
                        {adminPromoStats.topActive.lifecycleStatus}
                      </span>
                    </div>
                  ) : (
                    <p className="text-center text-xs text-slate-400 py-1">
                      No active festival campaign right now.
                    </p>
                  )}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-brand-cyan" />
                  <h2 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">
                    Platform Catalogue &amp; User Mix
                  </h2>
                </div>
                <Link to="/app/services" className="text-[11px] font-semibold text-brand-azure dark:text-brand-sky hover:underline">
                  Catalogue →
                </Link>
              </div>
              {loading ? (
                <Skeleton className="h-24 w-full" />
              ) : (
                <div className="flex items-center gap-4">
                  {(() => {
                    const activeSvc = adminData?.services?.byActiveState?.find((s) => s._id === true)?.count ?? 0;
                    const inactiveSvc = adminData?.services?.byActiveState?.find((s) => s._id === false)?.count ?? 0;
                    const totalSvc = activeSvc + inactiveSvc;
                    const pct = totalSvc > 0 ? Math.round((activeSvc / totalSvc) * 100) : 0;
                    const roles = adminData?.users?.byRole || [];
                    return (
                      <>
                        <div className="shrink-0">
                          <RadialProgressRing percent={pct} size={68} strokeWidth={6} label={`${pct}%`} />
                          <p className="mt-1 text-center font-mono text-[10px] text-slate-400">Services Live</p>
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                            Users by Role
                          </p>
                          {roles.length === 0 ? (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {adminData?.users?.total ?? 0} total platform accounts
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {roles.slice(0, 5).map((r) => (
                                <span
                                  key={r._id || 'unknown'}
                                  className="inline-flex items-center gap-1 rounded-md border border-surface-border bg-surface-canvas px-2 py-0.5 text-[11px] font-medium text-obsidian-800 dark:border-white/10 dark:bg-obsidian-800 dark:text-slate-200"
                                >
                                  <span className="capitalize">{String(r._id || 'user').replace('_', ' ')}</span>
                                  <span className="font-mono font-bold text-brand-cyan">{r.count}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <Inbox className="h-4 w-4 text-amber-500" />
                  <h2 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">
                    Inquiry Status Breakdown
                  </h2>
                </div>
                <Link to="/app/inquiries" className="text-[11px] font-semibold text-brand-azure dark:text-brand-sky hover:underline">
                  CRM →
                </Link>
              </div>
              {loading ? (
                <Skeleton className="h-28 w-full" />
              ) : !(adminData?.inquiries?.byStatus?.length) ? (
                <p className="py-6 text-center text-xs text-slate-400">No inquiry status distribution available yet.</p>
              ) : (
                <div className="space-y-3">
                  {(() => {
                    const list = adminData.inquiries.byStatus;
                    const total = Math.max(1, sumByStatus(list));
                    return list.map((row) => {
                      const pct = Math.round(((row.count || 0) / total) * 100);
                      return (
                        <div key={row._id || 'unknown'} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <StatusBadge status={row._id || 'new'} />
                            <span className="font-mono text-[11px] font-semibold text-obsidian-900 dark:text-white tabular-nums">
                              {row.count || 0} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted dark:bg-obsidian-800">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.65, ease: EASE_OUT_EXPO }}
                              className="h-full rounded-full bg-brand-cyan"
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">
              {isAdmin
                ? 'Recent Registrations'
                : user?.role === ROLES.USER && projects.length === 0
                  ? 'My Submitted Inquiries'
                  : 'Active Engagements'}
            </h2>
            <Link
              to={
                isAdmin
                  ? '/app/admin/users'
                  : user?.role === ROLES.USER && projects.length === 0
                    ? '/app/conversation'
                    : '/app/projects'
              }
              className="text-xs font-semibold text-brand-azure dark:text-brand-sky hover:underline"
            >
              View all
            </Link>
          </div>
          {loading ? (
            <Skeleton className="h-44 w-full" />
          ) : isAdmin ? (
            (adminData?.recentRegistrations || []).length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400">No recent user registrations recorded.</p>
              </div>
            ) : (
              <div className="divide-y divide-surface-border dark:divide-white/10">
                {adminData.recentRegistrations.map((reg) => (
                  <Link
                    key={reg._id}
                    to="/app/admin/users"
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-3.5 hover:bg-surface-canvas/70 dark:hover:bg-white/5 -mx-2 px-2 rounded-xl transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={getAvatarUrl(reg)} name={reg.name} size="sm" />
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold text-obsidian-900 dark:text-white truncate">{reg.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {reg.email} • {formatDate(reg.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 pl-11 sm:pl-0">
                      <CodeBadge code={reg.role?.replace('_', ' ')} />
                      <StatusBadge status={reg.accountStatus} />
                    </div>
                  </Link>
                ))}
              </div>
            )
          ) : user?.role === ROLES.USER && projects.length === 0 ? (
            myInquiries.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-slate-500 dark:text-slate-400">You have not submitted any service inquiries yet.</p>
                <Link to="/app/conversation" className="inline-block">
                  <Button variant="primary" size="sm">
                    <MessageSquarePlus className="h-3.5 w-3.5" /> Start a New Inquiry
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-surface-border dark:divide-white/10">
                {myInquiries.map((inq) => (
                  <div key={inq._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <CodeBadge code={inq.code} />
                        <span className="text-xs text-slate-400">{formatDate(inq.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-obsidian-900 dark:text-white truncate">{inq.message}</p>
                    </div>
                    <StatusBadge status={inq.status} />
                  </div>
                ))}
              </div>
            )
          ) : projects.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">No active projects yet.</p>
              {isClientOrUser && (
                <Link to="/app/conversation" className="inline-block">
                  <Button variant="secondary" size="sm">
                    <MessageSquarePlus className="h-3.5 w-3.5" /> Start a New Inquiry
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y divide-surface-border dark:divide-white/10">
              {projects.map((p) => (
                <Link
                  key={p._id}
                  to={`/app/projects/${p._id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 hover:bg-surface-canvas/70 dark:hover:bg-white/5 -mx-2 px-2 rounded-xl transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <CodeBadge code={p.code} />
                      <StatusBadge status={p.health} />
                    </div>
                    <p className="mt-1 font-display text-sm font-bold text-obsidian-900 dark:text-white truncate">{p.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{p.clientId?.companyName || 'Client Organisation'}</p>
                  </div>
                  <StatusBadge status={p.status} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-brand-cyan" />
              <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">
                {isAdmin ? 'Recent Audit Activity' : 'Workspace Summary'}
              </h2>
            </div>
            {isAdmin && (
              <Link to="/app/admin/audit-logs" className="text-xs font-semibold text-brand-azure dark:text-brand-sky hover:underline">
                Full log →
              </Link>
            )}
          </div>

          {isAdmin ? (
            (adminData?.recentActivities || []).length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4">No recent audit events logged.</p>
            ) : (
              <div className="space-y-3.5">
                {adminData.recentActivities.map((act) => (
                  <div key={act._id} className="relative border-l-2 border-brand-cyan/40 pl-3.5 py-0.5">
                    <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-brand-cyan" />
                    <p className="text-xs font-semibold text-obsidian-900 dark:text-slate-100 leading-snug">
                      {act.summary || `${act.action}${act.actor?.name ? ` • ${act.actor.name}` : ''}`}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-400">
                      {act.entityType && (
                        <span className="rounded bg-surface-muted px-1.5 py-0.5 text-slate-600 dark:bg-obsidian-800 dark:text-slate-300">
                          {act.entityType}
                        </span>
                      )}
                      <span>{formatDateTime(act.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-surface-border dark:border-white/10">
                <span className="text-slate-500 dark:text-slate-400">Unread Alerts</span>
                <Link to="/app/notifications" className="font-semibold tabular-nums text-obsidian-900 dark:text-white hover:text-brand-cyan">
                  {summary?.unreadNotifications ?? 0}
                </Link>
              </div>
              {isClientOrUser && (
                <>
                  <div className="flex items-center justify-between py-2 border-b border-surface-border dark:border-white/10">
                    <span className="text-slate-500 dark:text-slate-400">My Inquiries</span>
                    <Link to="/app/conversation" className="font-semibold tabular-nums text-obsidian-900 dark:text-white hover:text-brand-cyan">
                      {myInquiriesTotal ?? myInquiries.length}
                    </Link>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-surface-border dark:border-white/10">
                    <span className="text-slate-500 dark:text-slate-400">Unpaid Invoices</span>
                    <Link to="/app/invoices" className="font-semibold tabular-nums text-obsidian-900 dark:text-white hover:text-brand-cyan">
                      {summary?.unpaidInvoices ?? 0}
                    </Link>
                  </div>
                </>
              )}
              <div className="pt-2 space-y-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Workspace Pages</p>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/app/overview"
                    className="flex items-center gap-1.5 rounded-lg border border-surface-border px-3 py-2 text-xs font-medium text-obsidian-800 hover:bg-surface-muted dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                  >
                    <Compass className="h-3.5 w-3.5 text-brand-cyan" /> Overview
                  </Link>
                  <Link
                    to="/app/about"
                    className="flex items-center gap-1.5 rounded-lg border border-surface-border px-3 py-2 text-xs font-medium text-obsidian-800 hover:bg-surface-muted dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                  >
                    <Users className="h-3.5 w-3.5 text-brand-cyan" /> About LCH
                  </Link>
                  <Link
                    to="/app/explore-services"
                    className="flex items-center gap-1.5 rounded-lg border border-surface-border px-3 py-2 text-xs font-medium text-obsidian-800 hover:bg-surface-muted dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                  >
                    <Layers className="h-3.5 w-3.5 text-brand-cyan" /> Services
                  </Link>
                  <Link
                    to="/app/conversation"
                    className="flex items-center gap-1.5 rounded-lg border border-brand-cyan/30 bg-brand-cyan/10 px-3 py-2 text-xs font-semibold text-brand-azure hover:bg-brand-cyan/20 dark:text-brand-sky"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" /> Start Convo
                  </Link>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      {isClientOrUser && services.length > 0 && (
        <Card className="mt-6 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-cyan dark:text-brand-sky">
                SERVICE SELECTION
              </span>
              <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">
                Select a Service Vertical to Start a Conversation
              </h2>
            </div>
            <Link to="/app/explore-services" className="text-xs font-semibold text-brand-azure dark:text-brand-sky hover:underline">
              View full service catalogue →
            </Link>
          </div>
          <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((svc) => {
              const meta = VERTICALS[svc.vertical] || VERTICALS.it;
              return (
                <StaggerItem key={svc._id} className="h-full">
                  <div
                    className={`flex h-full flex-col justify-between rounded-xl border border-surface-border bg-surface-canvas/60 p-4 border-l-4 ${meta.borderAccent} transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-cyan/40 hover:bg-white hover:shadow-card dark:border-white/10 dark:bg-obsidian-950/60 dark:hover:bg-obsidian-900/70`}
                  >
                    <Link to={`/app/explore-services/${svc.slug}`} className="group block">
                      <span className="font-mono text-[10px] font-semibold uppercase text-slate-400">
                        {meta.number} • {meta.label}
                      </span>
                      <h3 className="mt-1.5 font-display text-sm font-bold text-obsidian-900 group-hover:text-brand-azure dark:text-white dark:group-hover:text-brand-sky transition">
                        {svc.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {svc.shortDescription}
                      </p>
                    </Link>
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-surface-border pt-3 dark:border-white/10">
                      <Link
                        to={`/app/explore-services/${svc.slug}`}
                        className="text-xs font-medium text-slate-600 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white"
                      >
                        Scope
                      </Link>
                      <Link
                        to={`/app/conversation?service=${svc._id}`}
                        className="group inline-flex items-center gap-1 rounded-lg bg-brand-navy px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-obsidian-800 dark:bg-brand-cyan dark:text-obsidian-950 transition"
                      >
                        Select <ArrowUpRight className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                    </div>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </Card>
      )}
    </div>
  );
}
