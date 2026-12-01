import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Briefcase,
  Check,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Lock,
  Mail,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { careerApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { formatDateTime } from '../../utils/formatters';
import { isSafeHttpUrl, sanitizeText } from '../../utils/security';
import { EASE_OUT_EXPO } from '../../components/motion/MotionPrimitives';
import {
  Button,
  Card,
  Drawer,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge,
  TableSkeleton,
} from '../../components/ui/Primitives';

const APPLICATION_STATUSES = ['Pending', 'Reviewed', 'Shortlisted', 'Rejected', 'Selected'];

const PREDEFINED_DOMAIN_NAMES = new Set([
  'full stack developer',
  'backend developer',
  'frontend developer',
  'freelancer',
  'other',
]);

function isPredefinedDomain(domain) {
  if (domain?.isPredefined === true || domain?.isProtected === true) return true;
  return PREDEFINED_DOMAIN_NAMES.has(String(domain?.name || '').trim().toLowerCase());
}

function handleCareerApiError(toast, err) {
  const code = err?.response?.data?.error?.code;
  const backendMsg = err?.response?.data?.error?.message;
  const status = err?.response?.status;

  if (code === 'PREDEFINED_DOMAIN_PROTECTED') {
    toast.error(
      'Protected career domain',
      backendMsg || 'Predefined career domains cannot be deleted; set openingCount to 0 instead.'
    );
    return;
  }
  if (code === 'CAREER_DOMAIN_NOT_FOUND') {
    toast.error(
      'Career domain not found',
      backendMsg || 'This career domain could not be found or may have already been removed.'
    );
    return;
  }
  if (!err?.response || status === 404 || status >= 500) {
    toast.error('Not available at this moment.');
    return;
  }
  toast.error('Career action failed', extractApiError(err, 'Not available at this moment.'));
}

export function AdminCareerPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('openings');

  // Opening Management State
  const [domains, setDomains] = useState([]);
  const [domainsLoading, setDomainsLoading] = useState(true);
  const [domainFilter, setDomainFilter] = useState('all');
  const [countDrafts, setCountDrafts] = useState({});
  const [savingDomainId, setSavingDomainId] = useState(null);
  const [deletingDomainId, setDeletingDomainId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [customName, setCustomName] = useState('');
  const [customCount, setCustomCount] = useState('1');
  const [addingCustom, setAddingCustom] = useState(false);

  // Application Management State
  const [applications, setApplications] = useState([]);
  const [appsLoading, setAppsLoading] = useState(true);
  const [appsMeta, setAppsMeta] = useState({ total: 0, page: 1, totalPages: 1, hasNext: false, hasPrev: false });
  const [filters, setFilters] = useState({ search: '', domain: '', status: '', page: 1 });
  const [detailApp, setDetailApp] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const syncDrafts = (list) => {
    const next = {};
    list.forEach((d) => {
      next[d._id] = String(Math.max(0, Number(d.openingCount) || 0));
    });
    setCountDrafts(next);
  };

  const loadDomains = useCallback(async () => {
    setDomainsLoading(true);
    try {
      const res = await careerApi.listDomains();
      const list = res?.data?.domains ?? res?.data;
      const normalized = Array.isArray(list) ? list : [];
      setDomains(normalized);
      syncDrafts(normalized);
    } catch (err) {
      setDomains([]);
      handleCareerApiError(toast, err);
    } finally {
      setDomainsLoading(false);
    }
  }, [toast]);

  const loadApplications = useCallback(async () => {
    setAppsLoading(true);
    try {
      const params = {
        page: filters.page,
        limit: 20,
        ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
        ...(filters.domain ? { domain: filters.domain } : {}),
        ...(filters.status ? { status: filters.status } : {}),
      };
      const res = await careerApi.listApplications(params);
      const list = res?.data?.applications ?? res?.data;
      setApplications(Array.isArray(list) ? list : []);
      if (res?.meta) {
        setAppsMeta(res.meta);
      } else {
        const count = Array.isArray(list) ? list.length : 0;
        setAppsMeta({ total: count, page: filters.page, totalPages: 1, hasNext: false, hasPrev: false });
      }
    } catch (err) {
      setApplications([]);
      handleCareerApiError(toast, err);
    } finally {
      setAppsLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    loadDomains();
  }, [loadDomains]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  useEffect(() => {
    const onRefresh = () => {
      loadDomains();
      loadApplications();
    };
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, [loadDomains, loadApplications]);

  const otherDomain = useMemo(
    () => domains.find((d) => String(d.name || '').trim().toLowerCase() === 'other'),
    [domains]
  );

  const totalOpenings = useMemo(
    () => domains.reduce((sum, d) => sum + Math.max(0, Number(d.openingCount) || 0), 0),
    [domains]
  );

  const customDomainsCount = useMemo(
    () => domains.filter((d) => !isPredefinedDomain(d)).length,
    [domains]
  );

  const openDomainsCount = useMemo(
    () => domains.filter((d) => Number(d.openingCount) > 0).length,
    [domains]
  );

  const filteredDomains = useMemo(() => {
    if (domainFilter === 'open') return domains.filter((d) => Number(d.openingCount) > 0);
    if (domainFilter === 'closed') return domains.filter((d) => (Number(d.openingCount) || 0) <= 0);
    if (domainFilter === 'custom') return domains.filter((d) => !isPredefinedDomain(d));
    return domains;
  }, [domains, domainFilter]);

  const updateDraft = (id, nextVal) => {
    const sanitized = String(nextVal).replace(/[^\d]/g, '');
    setCountDrafts((prev) => ({ ...prev, [id]: sanitized }));
  };

  const stepDraft = (id, delta) => {
    const current = Math.max(0, parseInt(countDrafts[id] || '0', 10) || 0);
    const next = Math.max(0, current + delta);
    setCountDrafts((prev) => ({ ...prev, [id]: String(next) }));
  };

  const resetDraft = (domain) => {
    setCountDrafts((prev) => ({
      ...prev,
      [domain._id]: String(Math.max(0, Number(domain.openingCount) || 0)),
    }));
  };

  const handleSaveCount = async (domain) => {
    const raw = countDrafts[domain._id];
    const parsed = Number(raw);
    if (raw === '' || !Number.isInteger(parsed) || parsed < 0) {
      toast.error('Invalid opening count', 'Opening count must be a non-negative whole number (0, 1, 2...).');
      return;
    }

    setSavingDomainId(domain._id);
    try {
      const res = await careerApi.updateDomain(domain._id, { openingCount: parsed });
      const updated = res?.data?.domain;
      if (updated) {
        setDomains((prev) => prev.map((d) => (d._id === updated._id ? updated : d)));
        setCountDrafts((prev) => ({ ...prev, [updated._id]: String(updated.openingCount) }));
      } else {
        await loadDomains();
      }
      toast.success('Opening count updated', res?.message || `${domain.name} set to ${parsed}.`);
    } catch (err) {
      handleCareerApiError(toast, err);
    } finally {
      setSavingDomainId(null);
    }
  };

  const handlePauseInstead = async (domain) => {
    if (!domain?._id || savingDomainId || deletingDomainId) return;
    setSavingDomainId(domain._id);
    try {
      const res = await careerApi.updateDomain(domain._id, { openingCount: 0 });
      const updated = res?.data?.domain;
      if (updated) {
        setDomains((prev) => prev.map((d) => (d._id === updated._id ? updated : d)));
        setCountDrafts((prev) => ({ ...prev, [updated._id]: String(updated.openingCount) }));
      } else {
        await loadDomains();
      }
      setDeleteTarget(null);
      toast.success('Domain paused', `${domain.name} opening count set to 0.`);
    } catch (err) {
      handleCareerApiError(toast, err);
    } finally {
      setSavingDomainId(null);
    }
  };

  const handleDeleteDomain = async () => {
    if (!deleteTarget?._id || deletingDomainId) return;
    if (isPredefinedDomain(deleteTarget)) {
      toast.error(
        'Protected career domain',
        'Predefined career domains cannot be deleted; set openingCount to 0 instead.'
      );
      setDeleteTarget(null);
      return;
    }

    const targetId = deleteTarget._id;
    const targetName = deleteTarget.name;
    setDeletingDomainId(targetId);
    try {
      const res = await careerApi.deleteDomain(targetId);
      const removedId = res?.data?.deletedDomainId || targetId;
      const removedName = res?.data?.name || targetName;

      setDomains((prev) => prev.filter((d) => d._id !== removedId));
      setCountDrafts((prev) => {
        const next = { ...prev };
        delete next[removedId];
        return next;
      });
      if (filters.domain === targetName || filters.domain === removedName) {
        setFilters((prev) => ({ ...prev, domain: '', page: 1 }));
      }
      setDeleteTarget(null);
      toast.success('Career domain deleted', res?.message || `${removedName} has been removed.`);
    } catch (err) {
      const code = err?.response?.data?.error?.code;
      handleCareerApiError(toast, err);
      if (code === 'CAREER_DOMAIN_NOT_FOUND') {
        setDeleteTarget(null);
        await loadDomains();
      } else if (code === 'PREDEFINED_DOMAIN_PROTECTED') {
        setDeleteTarget(null);
      }
    } finally {
      setDeletingDomainId(null);
    }
  };

  const handleAddCustomDomain = async (e) => {
    e.preventDefault();
    if (!otherDomain?._id || addingCustom) return;

    const cleanName = sanitizeText(customName, 100);
    const parsedCount = Number(customCount);
    if (cleanName.length < 2) {
      toast.error('Domain name required', 'Enter at least 2 characters for the custom job domain.');
      return;
    }
    if (customCount === '' || !Number.isInteger(parsedCount) || parsedCount < 0) {
      toast.error('Invalid opening count', 'Opening count must be 0 or greater.');
      return;
    }

    setAddingCustom(true);
    try {
      const res = await careerApi.updateDomain(otherDomain._id, {
        openingCount: parsedCount,
        customDomain: cleanName,
      });
      toast.success('Custom domain added', res?.message || `${cleanName} added with ${parsedCount} openings.`);
      setCustomName('');
      setCustomCount('1');
      await loadDomains();
    } catch (err) {
      handleCareerApiError(toast, err);
    } finally {
      setAddingCustom(false);
    }
  };

  const openApplicationDetail = async (app) => {
    setDetailApp(app);
    setDetailLoading(true);
    try {
      const res = await careerApi.getApplication(app._id);
      const fresh = res?.data?.application;
      if (fresh) setDetailApp(fresh);
    } catch (err) {
      handleCareerApiError(toast, err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusChange = async (applicationId, nextStatus) => {
    if (!applicationId || !nextStatus || updatingStatus) return;
    setUpdatingStatus(true);
    try {
      const res = await careerApi.updateApplicationStatus(applicationId, nextStatus);
      const updated = res?.data?.application;
      setApplications((prev) =>
        prev.map((a) => (a._id === applicationId ? { ...a, status: updated?.status || nextStatus, updatedAt: updated?.updatedAt || a.updatedAt } : a))
      );
      setDetailApp((prev) =>
        prev && prev._id === applicationId
          ? { ...prev, status: updated?.status || nextStatus, updatedAt: updated?.updatedAt || prev.updatedAt }
          : prev
      );
      toast.success('Status updated', res?.message || `Application marked ${nextStatus}.`);
    } catch (err) {
      handleCareerApiError(toast, err);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const resetFilters = () => {
    setFilters({ search: '', domain: '', status: '', page: 1 });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="ADMIN · TALENT & OPENINGS"
        title="Career Management"
        description="Manage live job domain opening counts and review submitted candidate applications."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              loadDomains();
              loadApplications();
            }}
            disabled={domainsLoading || appsLoading}
          >
            <RefreshCw className={`h-4 w-4 ${domainsLoading || appsLoading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        }
      />

      {/* KPI Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Configured Job Domains</p>
            <span className="font-mono text-[10px] font-medium text-slate-400 dark:text-slate-500">
              {Math.max(0, domains.length - customDomainsCount)} core · {customDomainsCount} custom
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-obsidian-900 dark:text-white tabular-nums">
            {domains.length}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Live Openings</p>
            <span className="font-mono text-[10px] font-medium text-emerald-600/80 dark:text-emerald-400/80">
              Across {openDomainsCount} active {openDomainsCount === 1 ? 'domain' : 'domains'}
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {totalOpenings}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Submitted Applications</p>
          <p className="mt-2 font-display text-2xl font-bold text-brand-azure dark:text-brand-sky tabular-nums">
            {appsMeta.total ?? applications.length}
          </p>
        </Card>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-surface-border pb-3 dark:border-white/10">
        {[
          { key: 'openings', label: `Opening Management (${domains.length})`, icon: Briefcase },
          { key: 'applications', label: `Applications (${appsMeta.total ?? applications.length})`, icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`relative inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'text-brand-azure dark:text-brand-sky'
                  : 'text-slate-600 hover:bg-surface-muted dark:text-slate-300 dark:hover:bg-white/5'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              {active && (
                <motion.span
                  layoutId="adminCareerTab"
                  transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                  className="absolute inset-x-1 -bottom-[13px] h-0.5 rounded-full bg-brand-cyan"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'openings' ? (
          <motion.div
            key="career-openings-tab"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className="space-y-6"
          >
            {!domainsLoading && domains.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-surface-border bg-surface-canvas p-1 dark:border-white/10 dark:bg-obsidian-950">
                  {[
                    { key: 'all', label: 'All Domains', count: domains.length },
                    { key: 'open', label: 'Open', count: openDomainsCount },
                    { key: 'closed', label: 'No Openings', count: Math.max(0, domains.length - openDomainsCount) },
                    { key: 'custom', label: 'Custom', count: customDomainsCount },
                  ].map((pill) => {
                    const selected = domainFilter === pill.key;
                    return (
                      <button
                        key={pill.key}
                        type="button"
                        onClick={() => setDomainFilter(pill.key)}
                        className={`relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? 'text-obsidian-900 dark:text-white'
                            : 'text-slate-500 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        {selected && (
                          <motion.span
                            layoutId="adminDomainFilterPill"
                            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                            className="absolute inset-0 rounded-lg bg-white shadow-xs dark:bg-obsidian-800"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          <span>{pill.label}</span>
                          <span className="font-mono text-[10px] text-slate-400 dark:text-slate-400">
                            {pill.count}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <Lock className="h-3 w-3 text-slate-400" />
                  Core domains cannot be deleted — set opening count to 0 to pause hiring.
                </p>
              </div>
            )}

            {domainsLoading ? (
              <div className="grid gap-4 md:grid-cols-2">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-32 w-full" />
                ))}
              </div>
            ) : domains.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="Not available at this moment."
                description="No job domains were returned from the Career API."
              />
            ) : filteredDomains.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No matching job domains"
                description="Try switching the domain filter pill above or add a custom domain below."
                action={
                  <Button size="sm" variant="secondary" onClick={() => setDomainFilter('all')}>
                    Show All Domains
                  </Button>
                }
              />
            ) : (
              <motion.div layout className="grid gap-4 md:grid-cols-2">
                <AnimatePresence mode="popLayout">
                  {filteredDomains.map((domain) => {
                    const currentCount = Math.max(0, Number(domain.openingCount) || 0);
                    const draftValue = countDrafts[domain._id] ?? String(currentCount);
                    const parsedDraft = draftValue === '' ? null : Number(draftValue);
                    const isDirty = parsedDraft === null || parsedDraft !== currentCount;
                    const isSaving = savingDomainId === domain._id;
                    const isDeleting = deletingDomainId === domain._id;
                    const isProtected = isPredefinedDomain(domain);

                    return (
                      <motion.div
                        key={domain._id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                      >
                        <Card
                          className={`relative h-full p-5 flex flex-col justify-between gap-4 transition-colors ${
                            currentCount > 0
                              ? 'border-emerald-500/25 dark:border-emerald-500/20'
                              : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-display text-base font-bold text-obsidian-900 dark:text-white truncate">
                                  {domain.name}
                                </h3>
                                {isProtected ? (
                                  <span
                                    title="Core predefined domain — protected from deletion"
                                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400"
                                  >
                                    <Lock className="h-2.5 w-2.5" /> Core
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-brand-cyan/30 bg-brand-cyan/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand-azure dark:text-brand-sky">
                                    <Sparkles className="h-2.5 w-2.5" /> Custom
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {domain.availabilityStatus ||
                                  (currentCount > 0
                                    ? `${currentCount} ${currentCount === 1 ? 'opening' : 'openings'} available`
                                    : 'Currently having no openings')}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <span
                                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                                  currentCount > 0
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                                    : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-400'
                                }`}
                              >
                                {currentCount > 0 ? `${currentCount} Open` : '0 Open'}
                              </span>

                              {!isProtected && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(domain)}
                                  disabled={isDeleting || isSaving}
                                  title={`Delete custom domain ${domain.name}`}
                                  aria-label={`Delete custom domain ${domain.name}`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-3.5 dark:border-white/10">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => stepDraft(domain._id, -1)}
                                disabled={isSaving || isDeleting || Number(draftValue) <= 0}
                                aria-label={`Decrease opening count for ${domain.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-border bg-white text-obsidian-800 hover:bg-surface-muted disabled:opacity-40 dark:border-white/15 dark:bg-obsidian-950 dark:text-slate-200"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <input
                                type="number"
                                min={0}
                                step={1}
                                aria-label={`Opening count for ${domain.name}`}
                                value={draftValue}
                                onChange={(e) => updateDraft(domain._id, e.target.value)}
                                className="h-8 w-20 rounded-lg border border-surface-border bg-white px-2 text-center font-mono text-sm font-semibold text-obsidian-900 focus:outline-none focus:ring-2 focus:ring-brand-cyan/25 focus:border-brand-cyan dark:border-white/15 dark:bg-obsidian-950 dark:text-white"
                              />
                              <button
                                type="button"
                                onClick={() => stepDraft(domain._id, 1)}
                                disabled={isSaving || isDeleting}
                                aria-label={`Increase opening count for ${domain.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-border bg-white text-obsidian-800 hover:bg-surface-muted disabled:opacity-40 dark:border-white/15 dark:bg-obsidian-950 dark:text-slate-200"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                              {isDirty && (
                                <button
                                  type="button"
                                  onClick={() => resetDraft(domain)}
                                  disabled={isSaving || isDeleting}
                                  title="Reset unsaved count"
                                  aria-label={`Reset unsaved opening count for ${domain.name}`}
                                  className="ml-0.5 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-surface-muted hover:text-obsidian-900 dark:hover:bg-white/10 dark:hover:text-white"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>

                            <Button
                              size="sm"
                              variant={isDirty ? 'primary' : 'secondary'}
                              loading={isSaving}
                              disabled={!isDirty || isSaving || isDeleting}
                              onClick={() => handleSaveCount(domain)}
                            >
                              <Check className="h-3.5 w-3.5" /> Save Count
                            </Button>
                          </div>
                        </Card>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>
            )}

            {otherDomain && (
              <Card className="p-5">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">
                      Add Custom Domain (via Other)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Create a new custom career domain (e.g. UI/UX Designer, DevOps Engineer) with an initial opening count. Custom domains can be removed anytime.
                    </p>
                  </div>
                </div>
                <form onSubmit={handleAddCustomDomain} className="grid gap-3 sm:grid-cols-12 sm:items-end">
                  <div className="sm:col-span-6">
                    <Input
                      label="Custom Domain Name *"
                      required
                      minLength={2}
                      maxLength={100}
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Input
                      label="Opening Count *"
                      type="number"
                      min={0}
                      step={1}
                      required
                      value={customCount}
                      onChange={(e) => setCustomCount(e.target.value.replace(/[^\d]/g, ''))}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Button type="submit" variant="primary" size="md" loading={addingCustom} className="w-full">
                      <Plus className="h-4 w-4" /> Add Domain
                    </Button>
                  </div>
                </form>
              </Card>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="career-applications-tab"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className="space-y-4"
          >
            {/* Search & Filters */}
            <Card className="p-4">
              <div className="grid gap-3 md:grid-cols-12 md:items-end">
                <div className="md:col-span-5">
                  <label className="mb-1.5 block text-xs font-medium text-obsidian-700 dark:text-slate-300">
                    Search Applicant
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      aria-label="Search by name, email, or phone"
                      value={filters.search}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))
                      }
                      className="w-full rounded-lg border border-surface-border bg-white py-2.5 pl-9 pr-3.5 text-sm text-obsidian-900 focus:outline-none focus:ring-4 focus:ring-brand-cyan/15 focus:border-brand-cyan dark:border-white/15 dark:bg-obsidian-950 dark:text-white"
                    />
                  </div>
                </div>

                <div className="md:col-span-3">
                  <Select
                    label="Filter by Domain"
                    value={filters.domain}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, domain: e.target.value, page: 1 }))
                    }
                  >
                    <option value="">All Domains</option>
                    {domains.map((d) => (
                      <option key={d._id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="md:col-span-2">
                  <Select
                    label="Status"
                    value={filters.status}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))
                    }
                  >
                    <option value="">All Statuses</option>
                    {APPLICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="md:col-span-2 flex gap-2">
                  <Button
                    variant="secondary"
                    size="md"
                    className="w-full"
                    onClick={resetFilters}
                    disabled={!filters.search && !filters.domain && !filters.status}
                  >
                    <Filter className="h-3.5 w-3.5" /> Clear
                  </Button>
                </div>
              </div>
            </Card>

            {/* Applications Table */}
            {appsLoading ? (
              <Card>
                <TableSkeleton />
              </Card>
            ) : applications.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No applications found"
                description="Submitted career applications matching your search and filters will appear here."
              />
            ) : (
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-surface-border bg-surface-canvas text-xs font-semibold uppercase text-slate-500 dark:border-white/10 dark:bg-obsidian-950">
                      <tr>
                        <th className="px-5 py-3.5">Applicant</th>
                        <th className="px-5 py-3.5">Phone</th>
                        <th className="px-5 py-3.5">Job Domain</th>
                        <th className="px-5 py-3.5">Submitted</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-border dark:divide-white/10">
                      {applications.map((app) => (
                        <tr
                          key={app._id}
                          className="hover:bg-surface-canvas/60 dark:hover:bg-white/5 transition-colors"
                        >
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-obsidian-900 dark:text-white">{app.fullName}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{app.email}</p>
                          </td>
                          <td className="px-5 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                            {app.phone}
                          </td>
                          <td className="px-5 py-3.5 text-xs font-medium text-obsidian-800 dark:text-slate-200">
                            {app.domainName || app.domainId?.name || '—'}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                            {formatDateTime(app.createdAt)}
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={app.status} />
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <Button size="sm" variant="secondary" onClick={() => openApplicationDetail(app)}>
                              <Eye className="h-3.5 w-3.5" /> Inspect
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {(appsMeta.hasPrev || appsMeta.hasNext) && (
                  <div className="flex items-center justify-between border-t border-surface-border px-5 py-3 text-xs text-slate-500 dark:border-white/10">
                    <span>
                      Page {appsMeta.page} of {appsMeta.totalPages} ({appsMeta.total} total)
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!appsMeta.hasPrev}
                        onClick={() => setFilters((p) => ({ ...p, page: Math.max(1, p.page - 1) }))}
                      >
                        Previous
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!appsMeta.hasNext}
                        onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Application Detail & Status Update Drawer */}
      <Drawer
        open={Boolean(detailApp)}
        onClose={() => setDetailApp(null)}
        title={detailApp?.fullName || 'Application Details'}
        subtitle={detailApp ? `${detailApp.domainName || detailApp.domainId?.name || 'Career Domain'} • ${detailApp.email}` : undefined}
        width="max-w-xl"
      >
        {detailApp && (
          <div className="space-y-5 text-sm">
            {detailLoading && <Skeleton className="h-6 w-40" />}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-border bg-surface-canvas/70 p-4 dark:border-white/10 dark:bg-obsidian-950/60">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Current Status
                </p>
                <div className="mt-1.5">
                  <StatusBadge status={detailApp.status} />
                </div>
              </div>
              <div className="text-right text-xs text-slate-500 dark:text-slate-400">
                <p>Applied: {formatDateTime(detailApp.createdAt)}</p>
                <p>Updated: {formatDateTime(detailApp.updatedAt)}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-surface-border p-3.5 dark:border-white/10">
                <p className="font-mono text-[10px] uppercase text-slate-400">Email</p>
                <a
                  href={`mailto:${detailApp.email}`}
                  className="mt-1 inline-flex items-center gap-1.5 font-medium text-brand-azure hover:underline dark:text-brand-sky break-all"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  {detailApp.email}
                </a>
              </div>
              <div className="rounded-xl border border-surface-border p-3.5 dark:border-white/10">
                <p className="font-mono text-[10px] uppercase text-slate-400">Phone</p>
                <a
                  href={`tel:${detailApp.phone}`}
                  className="mt-1 inline-flex items-center gap-1.5 font-mono font-medium text-obsidian-900 hover:text-brand-cyan dark:text-white"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0 text-brand-cyan" />
                  {detailApp.phone}
                </a>
              </div>
            </div>

            <div className="rounded-xl border border-surface-border p-4 dark:border-white/10 space-y-2">
              <p className="font-mono text-[10px] uppercase text-slate-400">Resume / Portfolio Link</p>
              {detailApp.resumeUrl && isSafeHttpUrl(detailApp.resumeUrl) ? (
                <a
                  href={detailApp.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-azure hover:underline dark:text-brand-sky break-all"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span>{detailApp.resumeUrl}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              ) : (
                <p className="text-xs text-slate-500">No resume URL provided.</p>
              )}
            </div>

            <div className="rounded-xl border border-surface-border p-4 dark:border-white/10 space-y-2">
              <p className="font-mono text-[10px] uppercase text-slate-400">Candidate Message / Introduction</p>
              <p className="text-xs sm:text-sm text-obsidian-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {detailApp.message || 'No introduction message provided.'}
              </p>
            </div>

            <div className="border-t border-surface-border pt-4 dark:border-white/10 space-y-3">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Update Application Status
              </p>
              <div className="flex flex-wrap gap-2">
                {APPLICATION_STATUSES.map((st) => {
                  const isCurrent = detailApp.status === st;
                  return (
                    <Button
                      key={st}
                      size="sm"
                      variant={isCurrent ? 'primary' : 'secondary'}
                      disabled={updatingStatus || isCurrent}
                      onClick={() => handleStatusChange(detailApp._id, st)}
                    >
                      {st}
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Delete Custom Domain Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deletingDomainId && !savingDomainId && setDeleteTarget(null)}
        title="Delete Custom Domain"
        subtitle="Remove a custom job category created by an administrator."
        maxWidth="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Remove <span className="underline decoration-rose-400/60 underline-offset-2">{deleteTarget.name}</span> permanently?
                </p>
                <p className="text-rose-700/90 dark:text-rose-200/80 leading-relaxed">
                  {Number(deleteTarget.openingCount) > 0
                    ? `This custom domain currently lists ${deleteTarget.openingCount} active ${
                        Number(deleteTarget.openingCount) === 1 ? 'opening' : 'openings'
                      }. Deleting it immediately removes the role card from the public Career page.`
                    : 'This custom domain will be permanently removed from the Career page and domain selector.'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-surface-border bg-surface-canvas/70 p-3.5 text-xs dark:border-white/10 dark:bg-obsidian-950/60">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">Domain Name</span>
                <span className="font-semibold text-obsidian-900 dark:text-white">{deleteTarget.name}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">Domain Type</span>
                <span className="font-mono text-[11px] font-semibold text-brand-azure dark:text-brand-sky">
                  Custom Domain
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">Current Openings</span>
                <span className="font-mono font-semibold text-obsidian-900 dark:text-white tabular-nums">
                  {Math.max(0, Number(deleteTarget.openingCount) || 0)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={Boolean(deletingDomainId) || Boolean(savingDomainId)}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </Button>
              {Number(deleteTarget.openingCount) > 0 && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  loading={savingDomainId === deleteTarget._id}
                  disabled={Boolean(deletingDomainId)}
                  onClick={() => handlePauseInstead(deleteTarget)}
                >
                  Pause Instead (Set 0)
                </Button>
              )}
              <Button
                type="button"
                variant="danger"
                size="sm"
                loading={deletingDomainId === deleteTarget._id}
                disabled={Boolean(savingDomainId)}
                onClick={handleDeleteDomain}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Domain
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
