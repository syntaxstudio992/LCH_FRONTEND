import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { extractApiError } from '../../services/api';
import { adminApi, projectsApi, publicApi, reportsApi } from '../../services/endpoints';
import { ROLES, VERTICALS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';
import { Button, Card, CodeBadge, PageHeader, Skeleton, StatusBadge } from '../../components/ui/Primitives';
import { AnimatedNumber, SpotlightCard, StaggerContainer, StaggerItem } from '../../components/motion/MotionPrimitives';

export function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === ROLES.ADMIN;
  const isClientOrUser = user?.role === ROLES.CLIENT || user?.role === ROLES.USER;
  const [adminData, setAdminData] = useState(null);
  const [summary, setSummary] = useState(null);
  const [projects, setProjects] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const reqs = isAdmin
      ? [adminApi.dashboard(), projectsApi.list({ limit: 5 })]
      : [reportsApi.mySummary(), projectsApi.list({ limit: 5 })];

    if (isClientOrUser) {
      reqs.push(publicApi.getServices().catch(() => null));
    }

    Promise.all(reqs)
      .then(([firstRes, projRes, svcRes]) => {
        if (!active) return;
        if (isAdmin) {
          setAdminData(firstRes?.data || null);
        } else {
          setSummary(firstRes?.data || null);
        }
        setProjects(projRes?.data?.projects || projRes?.data || []);
        if (svcRes) {
          setServices(svcRes?.data?.services || svcRes?.data || []);
        }
      })
      .catch((err) => {
        if (active) toast.error('Dashboard sync warning', extractApiError(err));
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [isAdmin, isClientOrUser]);

  const sumByStatus = (arr) => (arr || []).reduce((acc, item) => acc + (item.count || 0), 0);

  const kpis = isAdmin
    ? [
        { label: 'Active Projects', value: sumByStatus(adminData?.projects?.byStatus), icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'Total Inquiries', value: sumByStatus(adminData?.inquiries?.byStatus), icon: Inbox, to: '/app/inquiries', accent: 'text-amber-500' },
        { label: 'Active Clients', value: adminData?.clients?.total ?? 0, icon: Users, to: '/app/clients', accent: 'text-emerald-500' },
        { label: 'Total Collected', value: adminData?.billing?.totalCollected ?? 0, icon: Receipt, to: '/app/invoices', accent: 'text-indigo-400', isMoney: true },
      ]
    : user?.role === ROLES.SPECIALIST
    ? [
        { label: 'Assigned Projects', value: summary?.assignedProjects ?? projects.length, icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'Open Tasks', value: summary?.openTasks ?? 0, icon: Activity, to: '/app/tasks', accent: 'text-amber-500' },
        { label: 'Unread Alerts', value: summary?.unreadNotifications ?? 0, icon: Bell, to: '/app/notifications', accent: 'text-sky-500' },
        { label: 'Active Workspace', value: projects.length, icon: Users, to: '/app/profile', accent: 'text-indigo-400' },
      ]
    : [ROLES.DELIVERY_LEAD, ROLES.RECRUITER].includes(user?.role)
    ? [
        { label: 'Active Projects', value: summary?.activeProjects ?? projects.length, icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'New Inquiries', value: summary?.newInquiries ?? 0, icon: Inbox, to: '/app/inquiries', accent: 'text-amber-500' },
        { label: 'Open Requisitions', value: summary?.openJobs ?? 0, icon: Users, to: '/app/recruitment', accent: 'text-emerald-500' },
        { label: 'Open Tickets', value: summary?.openTickets ?? 0, icon: LifeBuoy, to: '/app/tickets', accent: 'text-sky-500' },
      ]
    : user?.role === ROLES.USER
    ? [
        { label: 'Active Projects', value: summary?.activeProjects ?? projects.length, icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'Unread Alerts', value: summary?.unreadNotifications ?? 0, icon: Bell, to: '/app/notifications', accent: 'text-sky-500' },
        { label: 'Service Verticals', value: services.length, icon: Layers, to: '/services', accent: 'text-emerald-500' },
        { label: 'My Profile', value: 1, icon: Users, to: '/app/profile', accent: 'text-indigo-400' },
      ]
    : [
        { label: 'Active Projects', value: summary?.activeProjects ?? projects.length, icon: FolderKanban, to: '/app/projects', accent: 'text-brand-cyan' },
        { label: 'Pending Proposals', value: summary?.pendingProposals ?? 0, icon: FileText, to: '/app/proposals', accent: 'text-amber-500' },
        { label: 'Open Tickets', value: summary?.openTickets ?? 0, icon: LifeBuoy, to: '/app/tickets', accent: 'text-sky-500' },
        { label: 'Unpaid Invoices', value: summary?.unpaidInvoices ?? 0, icon: Receipt, to: '/app/invoices', accent: 'text-indigo-400' },
      ];

  return (
    <div>
      <PageHeader
        badge={`SIGNED IN AS ${user?.role?.replace('_', ' ').toUpperCase()}`}
        title={`Welcome back, ${user?.name?.split(' ')[0] || 'Partner'}`}
        description="Real-time overview of engagements, milestones, and commercial activity across Lakshya Corporate Hub."
        actions={
          isClientOrUser && (
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/services">
                <Button variant="secondary" size="sm">
                  <Layers className="h-4 w-4" /> Explore Services
                </Button>
              </Link>
              <Link to="/contact">
                <Button variant="primary" size="sm">
                  <MessageSquarePlus className="h-4 w-4" /> Start a Conversation
                </Button>
              </Link>
            </div>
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
                <Link to={kpi.to}>
                  <SpotlightCard className="p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{kpi.label}</span>
                      <Icon className={`h-4 w-4 ${kpi.accent}`} />
                    </div>
                    <div className="mt-3 flex items-end justify-between">
                      <span className="font-display text-2xl font-bold text-obsidian-900 dark:text-white tabular-nums">
                        <AnimatedNumber value={kpi.value} prefix={kpi.isMoney ? '₹' : ''} />
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-slate-300 dark:text-slate-500" />
                    </div>
                  </SpotlightCard>
                </Link>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">Active Engagements</h2>
            <Link to="/app/projects" className="text-xs font-semibold text-brand-azure dark:text-brand-sky hover:underline">
              View all
            </Link>
          </div>
          {loading ? (
            <Skeleton className="h-44 w-full" />
          ) : projects.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">No active projects yet.</p>
              {isClientOrUser && (
                <Link to="/contact" className="inline-block">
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
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-brand-cyan" />
            <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">
              {isAdmin ? 'Recent Audit Activity' : 'Workspace Summary'}
            </h2>
          </div>

          {isAdmin ? (
            (adminData?.recentActivities || []).length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4">No recent audit events logged.</p>
            ) : (
              <div className="space-y-4">
                {adminData.recentActivities.map((act) => (
                  <div key={act._id} className="border-l-2 border-brand-cyan/40 pl-3">
                    <p className="text-xs font-semibold text-obsidian-900 dark:text-slate-100">{act.summary}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                      {act.entityType} • {formatDateTime(act.createdAt)}
                    </p>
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
              {user?.role === ROLES.CLIENT && (
                <>
                  <div className="flex items-center justify-between py-2 border-b border-surface-border dark:border-white/10">
                    <span className="text-slate-500 dark:text-slate-400">Pending Proposals</span>
                    <Link to="/app/proposals" className="font-semibold tabular-nums text-obsidian-900 dark:text-white hover:text-brand-cyan">
                      {summary?.pendingProposals ?? 0}
                    </Link>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-surface-border dark:border-white/10">
                    <span className="text-slate-500 dark:text-slate-400">Shortlisted Candidates</span>
                    <Link to="/app/recruitment" className="font-semibold tabular-nums text-obsidian-900 dark:text-white hover:text-brand-cyan">
                      {summary?.shortlistedCandidates ?? 0}
                    </Link>
                  </div>
                </>
              )}
              <div className="pt-2 space-y-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Quick Navigation</p>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/"
                    className="flex items-center gap-1.5 rounded-lg border border-surface-border px-3 py-2 text-xs font-medium text-obsidian-800 hover:bg-surface-muted dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                  >
                    <Compass className="h-3.5 w-3.5 text-brand-cyan" /> Overview
                  </Link>
                  <Link
                    to="/about"
                    className="flex items-center gap-1.5 rounded-lg border border-surface-border px-3 py-2 text-xs font-medium text-obsidian-800 hover:bg-surface-muted dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                  >
                    <Users className="h-3.5 w-3.5 text-brand-cyan" /> About LCH
                  </Link>
                  <Link
                    to="/services"
                    className="flex items-center gap-1.5 rounded-lg border border-surface-border px-3 py-2 text-xs font-medium text-obsidian-800 hover:bg-surface-muted dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                  >
                    <Layers className="h-3.5 w-3.5 text-brand-cyan" /> Services
                  </Link>
                  <Link
                    to="/contact"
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
            <Link to="/services" className="text-xs font-semibold text-brand-azure dark:text-brand-sky hover:underline">
              View full service catalogue →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((svc) => {
              const meta = VERTICALS[svc.vertical] || VERTICALS.it;
              return (
                <div
                  key={svc._id}
                  className={`flex flex-col justify-between rounded-xl border border-surface-border bg-surface-canvas/60 p-4 border-l-4 ${meta.borderAccent} dark:border-white/10 dark:bg-obsidian-950/60`}
                >
                  <div>
                    <span className="font-mono text-[10px] font-semibold uppercase text-slate-400">
                      {meta.number} • {meta.label}
                    </span>
                    <h3 className="mt-1.5 font-display text-sm font-bold text-obsidian-900 dark:text-white">
                      {svc.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {svc.shortDescription}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-surface-border pt-3 dark:border-white/10">
                    <Link
                      to={`/services/${svc.slug}`}
                      className="text-xs font-medium text-slate-600 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white"
                    >
                      Scope
                    </Link>
                    <Link
                      to={`/contact?service=${svc._id}`}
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
