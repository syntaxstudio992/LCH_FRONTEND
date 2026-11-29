import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { extractApiError } from '../../services/api';
import { adminApi, projectsApi, proposalsApi, publicApi, reportsApi, usersApi } from '../../services/endpoints';
import { INTERNAL_ROLES, ROLES, VERTICALS } from '../../utils/constants';
import { formatCurrency, formatDate, formatDateTime, getAvatarUrl } from '../../utils/formatters';
import { sortServicesList } from '../../data/serviceCatalogMeta';
import { Avatar, Button, Card, CodeBadge, PageHeader, Skeleton, StatusBadge } from '../../components/ui/Primitives';
import { AnimatedNumber, SpotlightCard, StaggerContainer, StaggerItem } from '../../components/motion/MotionPrimitives';

export function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const isAdmin = user?.role === ROLES.ADMIN;
  const isInternal = INTERNAL_ROLES.includes(user?.role);
  const isClient = user?.role === ROLES.CLIENT;
  const isClientOrUser = isClient || user?.role === ROLES.USER;
  const canSeeProposals = !isAdmin && (isInternal || isClient);

  const [adminData, setAdminData] = useState(null);
  const [summary, setSummary] = useState(null);
  const [projects, setProjects] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [services, setServices] = useState([]);
  const [myInquiries, setMyInquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(() => {
    setLoading(true);
    const reqs = [
      isAdmin ? adminApi.dashboard() : reportsApi.mySummary(),
      !isAdmin ? projectsApi.list({ limit: 5 }).catch(() => null) : Promise.resolve(null),
      canSeeProposals ? proposalsApi.list({ limit: 5 }).catch(() => null) : Promise.resolve(null),
      isClientOrUser ? publicApi.getServices().catch(() => null) : Promise.resolve(null),
      isClientOrUser ? usersApi.getMyInquiries({ limit: 5 }).catch(() => null) : Promise.resolve(null),
    ];

    Promise.all(reqs)
      .then(([firstRes, projRes, propRes, svcRes, inqRes]) => {
        if (isAdmin) {
          setAdminData(firstRes?.data || null);
        } else {
          setSummary(firstRes?.data || null);
        }
        if (projRes) {
          const projList = projRes?.data?.projects ?? projRes?.data;
          setProjects(Array.isArray(projList) ? projList : []);
        }
        if (propRes) {
          const propList = propRes?.data?.proposals ?? propRes?.data;
          setProposals(Array.isArray(propList) ? propList : []);
        }
        if (svcRes) {
          const svcList = svcRes?.data?.services ?? svcRes?.data;
          setServices(sortServicesList(Array.isArray(svcList) ? svcList : []));
        }
        if (inqRes) {
          setMyInquiries(Array.isArray(inqRes?.data?.inquiries) ? inqRes.data.inquiries : []);
        }
      })
      .catch((err) => toast.error('Dashboard sync warning', extractApiError(err)))
      .finally(() => setLoading(false));
  }, [isAdmin, isClientOrUser, canSeeProposals]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const onAdminRefresh = () => loadDashboard();
    window.addEventListener('lch:admin-refresh', onAdminRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onAdminRefresh);
  }, [loadDashboard]);

  const handleQuickApproveProposal = async (prpId) => {
    try {
      const res = await proposalsApi.respond(prpId, { decision: 'approve' });
      toast.success('Proposal Approved', 'Your Project workspace has been created.');
      const newProjId = res?.data?.project?._id;
      if (newProjId) {
        navigate(`/app/projects/${newProjId}`);
      } else {
        loadDashboard();
      }
    } catch (err) {
      toast.error('Approval failed', extractApiError(err));
    }
  };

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
        { label: 'Pending Proposals', value: proposals.filter((p) => p.status === 'sent').length, icon: FileText, to: '/app/proposals', accent: 'text-emerald-500' },
        { label: 'Open Tickets', value: summary?.openTickets ?? 0, icon: LifeBuoy, to: '/app/tickets', accent: 'text-sky-500' },
      ]
    : user?.role === ROLES.RECRUITER
    ? [
        { label: 'Active Projects', value: summary?.activeProjects ?? projects.length, icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'Pending Proposals', value: proposals.filter((p) => p.status === 'sent').length, icon: FileText, to: '/app/proposals', accent: 'text-emerald-500' },
        { label: 'Client Roster', value: summary?.activeProjects ?? projects.length, icon: Users, to: '/app/clients', accent: 'text-amber-500' },
        { label: 'Unread Alerts', value: summary?.unreadNotifications ?? 0, icon: Bell, to: '/app/notifications', accent: 'text-sky-500' },
      ]
    : user?.role === ROLES.USER
    ? [
        { label: 'My Inquiries', value: myInquiries.length, icon: Inbox, to: '/app/conversation', accent: 'text-amber-500' },
        { label: 'Active Projects', value: summary?.activeProjects ?? projects.length, icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'Service Verticals', value: services.length, icon: Layers, to: '/app/explore-services', accent: 'text-emerald-500' },
        { label: 'Unread Alerts', value: summary?.unreadNotifications ?? 0, icon: Bell, to: '/app/notifications', accent: 'text-sky-500' },
      ]
    : [
        { label: 'Active Projects', value: summary?.activeProjects ?? projects.length, icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'Pending Proposals', value: proposals.length ? proposals.filter((p) => p.status === 'sent').length : (summary?.pendingProposals ?? 0), icon: FileText, to: '/app/proposals', accent: 'text-amber-500' },
        { label: 'Open Tickets', value: summary?.openTickets ?? 0, icon: LifeBuoy, to: '/app/tickets', accent: 'text-sky-500' },
        { label: 'Unpaid Invoices', value: summary?.unpaidInvoices ?? 0, icon: Receipt, to: '/app/invoices', accent: 'text-indigo-400' },
      ];

  return (
    <div>
      <PageHeader
        badge={`SIGNED IN AS ${(user?.role || 'user').replace(/_/g, ' ').toUpperCase()}`}
        title={`Welcome back, ${user?.name?.split(' ')[0] || 'Partner'}`}
        description={
          isAdmin
            ? 'Live administrative overview of users, client accounts, inquiries, and governance logs across Lakshya Corporate Hub.'
            : 'Real-time overview of proposals, milestones, and engagement activity across Lakshya Corporate Hub.'
        }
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
          ) : isAdmin ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={loadDashboard} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
              <Link to="/app/admin/settings">
                <Button variant="secondary" size="sm">
                  <Settings className="h-4 w-4" /> CMS &amp; Settings
                </Button>
              </Link>
              <Link to="/app/admin/users">
                <Button variant="primary" size="sm">
                  <Users className="h-4 w-4" /> Manage Users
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

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : (
        <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand-cyan" />
                <h2 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">
                  Administration &amp; Operations Quick Access
                </h2>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Governance</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { label: 'User Lifecycle', desc: 'Roles & 360° profiles', to: '/app/admin/users', icon: Users },
                { label: 'Site Settings & CMS', desc: 'Copy, SEO & partners', to: '/app/admin/settings', icon: Settings },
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
                    className="group flex items-start gap-2.5 rounded-xl border border-surface-border bg-surface-canvas/60 p-3 transition hover:border-brand-cyan/40 hover:bg-white dark:border-white/10 dark:bg-obsidian-950/60 dark:hover:bg-obsidian-800/70"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-cyan/10 text-brand-cyan">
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
                          <div
                            className="h-full rounded-full bg-brand-cyan transition-all duration-500"
                            style={{ width: `${pct}%` }}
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
      )}

      {canSeeProposals && proposals.length > 0 && (
        <Card className="mt-6 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-brand-cyan" />
              <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">
                {isClient ? 'Proposals Shared With Your Organisation' : 'Recent Proposals'}
              </h2>
            </div>
            <Link to="/app/proposals" className="text-xs font-semibold text-brand-azure dark:text-brand-sky hover:underline">
              Manage all →
            </Link>
          </div>
          <div className="divide-y divide-surface-border dark:divide-white/10">
            {proposals.map((prp) => (
              <div key={prp._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <CodeBadge code={prp.code} />
                    <span className="font-mono text-[10px] text-slate-400">v{prp.version || 1}</span>
                    <StatusBadge status={prp.status} />
                  </div>
                  <p className="mt-1 font-display text-sm font-bold text-obsidian-900 dark:text-white truncate">{prp.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatCurrency(prp.commercials?.amount, prp.commercials?.currency)} • {prp.timelineDays || 30} days
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      proposalsApi
                        .downloadPdf(prp._id, prp.code)
                        .catch((err) => toast.error('Download failed', extractApiError(err)))
                    }
                  >
                    <Download className="h-3.5 w-3.5" /> PDF
                  </Button>
                  <Link to="/app/proposals">
                    <Button size="sm" variant="secondary">Inspect</Button>
                  </Link>
                  {isClient && prp.status === 'sent' && (
                    <Button size="sm" variant="primary" onClick={() => handleQuickApproveProposal(prp._id)}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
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
              {isClient && (
                <div className="flex items-center justify-between py-2 border-b border-surface-border dark:border-white/10">
                  <span className="text-slate-500 dark:text-slate-400">Pending Proposals</span>
                  <Link to="/app/proposals" className="font-semibold tabular-nums text-obsidian-900 dark:text-white hover:text-brand-cyan">
                    {summary?.pendingProposals ?? proposals.filter((p) => p.status === 'sent').length}
                  </Link>
                </div>
              )}
              {isClientOrUser && (
                <div className="flex items-center justify-between py-2 border-b border-surface-border dark:border-white/10">
                  <span className="text-slate-500 dark:text-slate-400">My Inquiries</span>
                  <Link to="/app/conversation" className="font-semibold tabular-nums text-obsidian-900 dark:text-white hover:text-brand-cyan">
                    {myInquiries.length}
                  </Link>
                </div>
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((svc) => {
              const meta = VERTICALS[svc.vertical] || VERTICALS.it;
              return (
                <div
                  key={svc._id}
                  className={`flex flex-col justify-between rounded-xl border border-surface-border bg-surface-canvas/60 p-4 border-l-4 ${meta.borderAccent} transition hover:border-brand-cyan/40 hover:bg-white dark:border-white/10 dark:bg-obsidian-950/60 dark:hover:bg-obsidian-900/70`}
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
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-navy px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-obsidian-800 dark:bg-brand-cyan dark:text-obsidian-950"
                    >
                      Select <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
