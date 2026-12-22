import { useEffect, useState } from 'react';
import {
  Inbox,
  Building2,
  UserPlus,
  ArrowRightLeft,
  Download,
  Eye,
  Archive,
  Filter,
  Plus,
  Upload,
  Trash2,
  Search,
  Send,
  RefreshCw,
  X,
} from 'lucide-react';
import { adminApi, clientsApi, inquiriesApi, publicApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { BUDGET_RANGES, ROLES, SEGMENTS } from '../../utils/constants';
import { formatDate, formatDateTime, getAvatarUrl } from '../../utils/formatters';
import { isRenderableMedia, isSafeHttpUrl, sanitizeText, validatePhoneNumber, validateUploadFile } from '../../utils/security';
import { FadeInUp, StaggerContainer, StaggerItem } from '../../components/motion/MotionPrimitives';
import {
  Avatar,
  Button,
  Card,
  CodeBadge,
  Drawer,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  PhoneInput,
  Select,
  StatusBadge,
  TableSkeleton,
  Textarea,
} from '../../components/ui/Primitives';

const INQUIRY_STATUSES = ['new', 'contacted', 'discovery', 'proposal_sent', 'won', 'lost', 'on_hold'];
const INQUIRY_SOURCES = [
  { value: 'website', label: 'Website' },
  { value: 'referral', label: 'Referral' },
  { value: 'social', label: 'Social' },
  { value: 'direct', label: 'Direct' },
  { value: 'other', label: 'Other' },
];

const getBudgetLabel = (val) => BUDGET_RANGES.find((b) => b.value === val)?.label || val || '—';
const getSegmentLabel = (val) => SEGMENTS.find((s) => s.value === val)?.label || val?.replace(/_/g, ' ') || '—';

export function InquiriesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0, hasNext: false, hasPrev: false });
  const [page, setPage] = useState(1);
  const [servicesList, setServicesList] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [budgetFilter, setBudgetFilter] = useState('');
  const [assignedFilter, setAssignedFilter] = useState('');
  const [convertedFilter, setConvertedFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [includeArchived, setIncludeArchived] = useState('false');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [exporting, setExporting] = useState(false);
  const [creating, setCreating] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [addingNote, setAddingNote] = useState(false);
  const [deletingNoteId, setDeletingNoteId] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [convertTarget, setConvertTarget] = useState(null);
  const [convertForm, setConvertForm] = useState({ companyName: '', segment: 'other', gstin: '', website: '' });
  const [converting, setConverting] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [lostReason, setLostReason] = useState('');
  const [followUpAt, setFollowUpAt] = useState('');
  const [editBudgetRange, setEditBudgetRange] = useState('undecided');
  const [editTimeline, setEditTimeline] = useState('');
  const [editAssignedTo, setEditAssignedTo] = useState('');
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    companyName: '',
    segment: 'other',
    services: [],
    budgetRange: 'undecided',
    expectedTimeline: '',
    location: '',
    source: 'referral',
    message: '',
  });
  const isAdmin = user?.role === ROLES.ADMIN;

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const buildFilterParams = (nextPage = page) => {
    const params = { page: nextPage, limit: 20 };
    if (statusFilter) params.status = statusFilter;
    if (segmentFilter) params.segment = segmentFilter;
    if (sourceFilter) params.source = sourceFilter;
    if (budgetFilter) params.budgetRange = budgetFilter;
    if (assignedFilter) params.assignedTo = assignedFilter;
    if (convertedFilter) params.converted = convertedFilter;
    if (fromDate) params.fromDate = fromDate;
    if (toDate) params.toDate = toDate;
    if (includeArchived === 'true' || includeArchived === 'only') params.includeArchived = includeArchived;
    if (debouncedSearch) params.search = debouncedSearch;
    return params;
  };

  const load = (nextPage = page) => {
    setLoading(true);
    inquiriesApi
      .list(buildFilterParams(nextPage))
      .then((res) => {
        const list = res.data?.inquiries ?? res.data;
        setItems(Array.isArray(list) ? list : []);
        if (res.meta) setMeta(res.meta);
      })
      .catch((err) => toast.error('Failed to load inquiries', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(page);
  }, [
    page,
    statusFilter,
    segmentFilter,
    sourceFilter,
    budgetFilter,
    assignedFilter,
    convertedFilter,
    fromDate,
    toDate,
    includeArchived,
    debouncedSearch,
  ]);

  useEffect(() => {
    publicApi
      .getServices()
      .then((res) => setServicesList(Array.isArray(res.data?.services) ? res.data.services : []))
      .catch(() => {});
    if (isAdmin) {
      adminApi
        .listUsers({ limit: 100 })
        .then((res) => {
          const all = Array.isArray(res.data?.users) ? res.data.users : [];
          setStaffList(all.filter((u) => ['admin', 'delivery_lead', 'recruiter'].includes(u.role)));
        })
        .catch(() => {});
    }
  }, [isAdmin]);

  useEffect(() => {
    const onRefresh = () => load(page);
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, [
    page,
    statusFilter,
    segmentFilter,
    sourceFilter,
    budgetFilter,
    assignedFilter,
    convertedFilter,
    fromDate,
    toDate,
    includeArchived,
    debouncedSearch,
  ]);

  const syncEditFields = (inq) => {
    if (!inq) return;
    setEditStatus(inq.status || 'new');
    setLostReason(inq.lostReason || '');
    setFollowUpAt(inq.followUpAt ? String(inq.followUpAt).slice(0, 10) : '');
    setEditBudgetRange(inq.budgetRange || 'undecided');
    setEditTimeline(inq.expectedTimeline || '');
    setEditAssignedTo(inq.assignedTo?._id || inq.assignedTo || '');
  };

  const openDetail = async (id) => {
    const preview = items.find((item) => item._id === id);
    if (preview) {
      setDetail(preview);
      syncEditFields(preview);
    }
    try {
      const res = await inquiriesApi.get(id);
      const inq = res.data?.inquiry || res.data;
      if (inq) {
        setDetail(inq);
        syncEditFields(inq);
      }
    } catch (err) {
      if (!preview) {
        toast.error('Unable to load inquiry', extractApiError(err));
      }
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (creating) return;
    const cleanName = sanitizeText(createForm.name.trim(), 120);
    if (cleanName.length < 2) {
      toast.error('Invalid name', 'Contact name must be at least 2 characters.');
      return;
    }
    const phoneCheck = validatePhoneNumber(createForm.phone, { required: true });
    if (!phoneCheck.valid) {
      toast.error('Invalid phone number', phoneCheck.error);
      return;
    }
    if (!createForm.services.length) {
      toast.error('Select service', 'Choose at least one service vertical.');
      return;
    }
    if (createForm.message.trim().length < 5) {
      toast.error('Brief too short', 'Please provide at least 5 characters for the brief.');
      return;
    }
    setCreating(true);
    try {
      await inquiriesApi.create({
        name: cleanName,
        email: createForm.email.trim(),
        phone: phoneCheck.normalized,
        companyName: createForm.companyName.trim() || undefined,
        segment: createForm.segment,
        services: createForm.services,
        budgetRange: createForm.budgetRange,
        expectedTimeline: createForm.expectedTimeline.trim() || undefined,
        location: createForm.location.trim() || undefined,
        source: createForm.source,
        message: createForm.message.trim(),
      });
      toast.success('Internal lead created');
      setCreateOpen(false);
      setCreateForm({
        name: '',
        email: '',
        phone: '',
        companyName: '',
        segment: 'other',
        services: [],
        budgetRange: 'undecided',
        expectedTimeline: '',
        location: '',
        source: 'referral',
        message: '',
      });
      setPage(1);
      load(1);
    } catch (err) {
      toast.error('Lead creation failed', extractApiError(err));
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (updatingStatus) return;
    if (editStatus === 'lost' && !lostReason.trim()) {
      toast.error('Lost reason required', 'Provide a brief reason when marking an inquiry lost.');
      return;
    }
    let followUpIso = null;
    if (followUpAt) {
      const ts = Date.parse(followUpAt);
      if (Number.isNaN(ts)) {
        toast.error('Invalid follow-up date', 'Select a valid date.');
        return;
      }
      followUpIso = new Date(ts).toISOString();
    }
    setUpdatingStatus(true);
    try {
      const res = await inquiriesApi.update(detail._id, {
        status: editStatus,
        lostReason: editStatus === 'lost' ? lostReason.trim() : undefined,
        followUpAt: followUpIso,
        budgetRange: editBudgetRange || undefined,
        expectedTimeline: editTimeline.trim() || undefined,
        assignedTo: editAssignedTo || null,
      });
      setDetail((prev) => ({ ...(prev || {}), ...(res.data?.inquiry || {}) }));
      toast.success('Inquiry updated');
      load(page);
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (addingNote || !noteText.trim()) return;
    setAddingNote(true);
    try {
      const res = await inquiriesApi.addNote(detail._id, noteText.trim());
      setDetail((prev) => ({ ...(prev || {}), ...(res.data?.inquiry || {}) }));
      setNoteText('');
      toast.success('Internal note appended');
    } catch (err) {
      toast.error('Note failed', extractApiError(err));
    } finally {
      setAddingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    if (!detail?._id || !noteId || deletingNoteId === noteId) return;
    setDeletingNoteId(noteId);
    try {
      const res = await inquiriesApi.deleteNote(detail._id, noteId);
      setDetail((prev) => ({ ...(prev || {}), ...(res.data?.inquiry || {}) }));
      toast.success('Internal note removed');
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    } finally {
      setDeletingNoteId(null);
    }
  };

  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const { page: _p, limit: _l, ...exportFilters } = buildFilterParams(1);
      await inquiriesApi.exportCsv(exportFilters);
      toast.success('CSV exported', 'Filtered inquiries downloaded.');
    } catch (err) {
      toast.error('Export failed', extractApiError(err));
    } finally {
      setExporting(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('');
    setSegmentFilter('');
    setSourceFilter('');
    setBudgetFilter('');
    setAssignedFilter('');
    setConvertedFilter('');
    setFromDate('');
    setToDate('');
    setIncludeArchived('false');
    setPage(1);
  };

  const openConvertModal = (inq) => {
    if (!inq) return;
    setConvertTarget(inq);
    setConvertForm({
      companyName: inq.companyName || inq.name || '',
      segment: inq.segment || 'other',
      gstin: '',
      website: '',
    });
  };

  const handleConvertSubmit = async (e) => {
    e.preventDefault();
    if (!convertTarget) return;
    const cleanCompany = sanitizeText(convertForm.companyName, 180);
    if (cleanCompany.length < 2) {
      toast.error('Company name required', 'Enter at least 2 characters for the client organisation.');
      return;
    }
    const cleanWebsite = String(convertForm.website || '').trim();
    if (cleanWebsite && !isSafeHttpUrl(cleanWebsite)) {
      toast.error('Invalid website URL', 'Use a valid https:// or http:// URL.');
      return;
    }
    const cleanGstin = sanitizeText(convertForm.gstin, 20);
    setConverting(true);
    try {
      const res = await inquiriesApi.convert(convertTarget._id, {
        companyName: cleanCompany,
        segment: convertForm.segment || 'other',
        ...(cleanGstin ? { gstin: cleanGstin } : {}),
        ...(cleanWebsite ? { website: cleanWebsite } : {}),
      });
      toast.success('Converted to Client', 'A new Client organisation record has been created.');
      const convertedId = convertTarget._id;
      setConvertTarget(null);
      if (detail?._id === convertedId) {
        const updatedInq = res?.data?.inquiry;
        const createdClient = res?.data?.client;
        if (updatedInq || createdClient) {
          setDetail((prev) => ({
            ...(prev || {}),
            ...(updatedInq || {}),
            clientId: createdClient || updatedInq?.clientId || prev?.clientId,
          }));
        }
        openDetail(convertedId);
      }
      load(page);
    } catch (err) {
      toast.error('Conversion failed', extractApiError(err));
    } finally {
      setConverting(false);
    }
  };

  const handleArchiveConfirm = async () => {
    if (!archiveTarget?._id || archiving) return;
    setArchiving(true);
    try {
      await inquiriesApi.archive(archiveTarget._id);
      toast.success('Inquiry archived');
      if (detail?._id === archiveTarget._id) {
        setDetail(null);
      }
      setArchiveTarget(null);
      load(page);
    } catch (err) {
      toast.error('Archive failed', extractApiError(err));
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div>
      <PageHeader
        badge="LEAD PIPELINE"
        title="Inquiries CRM"
        description="Track inbound website & referral leads, internal notes, and convert qualified briefs into client accounts."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleExportCsv} loading={exporting}>
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            {isAdmin && (
              <Button variant="secondary" size="sm" onClick={() => load(page)} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
            )}
            {isAdmin && (
              <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" /> New Lead
              </Button>
            )}
          </div>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {['', ...INQUIRY_STATUSES].map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st || 'all'}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition ${
                active
                  ? 'border-brand-cyan bg-brand-cyan/15 text-obsidian-950 font-semibold dark:border-brand-sky dark:bg-brand-sky/20 dark:text-white'
                  : 'border-surface-border bg-white text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-obsidian-900 dark:text-slate-300'
              }`}
            >
              {st ? st.replace('_', ' ') : 'All Statuses'}
            </button>
          );
        })}
      </div>

      <search className="sticky top-16 z-20 mb-5 block space-y-3 rounded-xl border border-surface-border bg-white/95 p-3 shadow-card backdrop-blur-md dark:border-white/10 dark:bg-obsidian-900/95">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              maxLength={100}
              aria-label="Search inquiries by name, email, phone, company, or code"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setDebouncedSearch(search.trim());
                  setPage(1);
                }
              }}
              placeholder="Search name, phone, company, email, code..."
              className="w-full rounded-lg border border-surface-border bg-white pl-9 pr-3 py-2 text-sm dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
            />
          </div>
          <select
            aria-label="Filter by segment"
            value={segmentFilter}
            onChange={(e) => {
              setSegmentFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-surface-border bg-white px-3 py-2 text-xs font-medium dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
          >
            <option value="">All Segments</option>
            {SEGMENTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <select
            aria-label="Filter by source"
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-surface-border bg-white px-3 py-2 text-xs font-medium dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
          >
            <option value="">All Sources</option>
            {INQUIRY_SOURCES.map((src) => (
              <option key={src.value} value={src.value}>{src.label}</option>
            ))}
          </select>
          <Button
            size="sm"
            variant={showAdvancedFilters ? 'primary' : 'secondary'}
            onClick={() => setShowAdvancedFilters((v) => !v)}
          >
            <Filter className="h-3.5 w-3.5" /> Filters
          </Button>
          {(search || statusFilter || segmentFilter || sourceFilter || budgetFilter || assignedFilter || convertedFilter || fromDate || toDate || includeArchived !== 'false') && (
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              <X className="h-3.5 w-3.5" /> Clear
            </Button>
          )}
        </div>

        {showAdvancedFilters && (
          <div className="grid gap-2.5 border-t border-surface-border pt-3 sm:grid-cols-2 lg:grid-cols-5 dark:border-white/10">
            <select
              aria-label="Filter by budget range"
              value={budgetFilter}
              onChange={(e) => {
                setBudgetFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-xs font-medium dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
            >
              <option value="">All Budgets</option>
              {BUDGET_RANGES.map((b) => (
                <option key={b.value} value={b.value}>{b.label}</option>
              ))}
            </select>

            <select
              aria-label="Filter by assignee"
              value={assignedFilter}
              onChange={(e) => {
                setAssignedFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-xs font-medium dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
            >
              <option value="">All Assignees</option>
              <option value="unassigned">Unassigned Only</option>
              {staffList.map((stf) => (
                <option key={stf._id} value={stf._id}>{stf.name}</option>
              ))}
            </select>

            <select
              aria-label="Filter by conversion status"
              value={convertedFilter}
              onChange={(e) => {
                setConvertedFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-xs font-medium dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
            >
              <option value="">All Lead Types</option>
              <option value="false">Pending Conversion</option>
              <option value="true">Converted to Client</option>
            </select>

            <select
              aria-label="Archive visibility"
              value={includeArchived}
              onChange={(e) => {
                setIncludeArchived(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-surface-border bg-white px-3 py-2 text-xs font-medium dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
            >
              <option value="false">Active Inquiries Only</option>
              <option value="true">Include Archived</option>
              <option value="only">Archived Only</option>
            </select>

            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="date"
                aria-label="Received from date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-surface-border bg-white px-2 py-1.5 text-xs dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
              />
              <input
                type="date"
                aria-label="Received to date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-surface-border bg-white px-2 py-1.5 text-xs dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
              />
            </div>
          </div>
        )}
      </search>

      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : items.length === 0 ? (
        <EmptyState icon={Inbox} title="No inquiries found" description="Inbound inquiries or matching filters will appear here." />
      ) : (
        <FadeInUp>
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border bg-surface-canvas text-xs font-semibold uppercase text-slate-500 dark:border-white/10 dark:bg-obsidian-950">
                <tr>
                  <th className="px-3.5 py-3">Lead &amp; Contact</th>
                  <th className="px-3 py-3">Segment &amp; Source</th>
                  <th className="px-3 py-3">Budget &amp; Timeline</th>
                  <th className="px-3 py-3">Services</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Received</th>
                  <th className="px-3.5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border dark:divide-white/10">
                {items.map((inq) => (
                  <tr key={inq._id} className="hover:bg-surface-canvas/60 dark:hover:bg-white/5">
                    <td className="px-3.5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {inq.code && <CodeBadge code={inq.code} />}
                        <p className="font-semibold text-obsidian-900 dark:text-white">{inq.companyName || inq.name}</p>
                        {inq.isArchived && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-obsidian-800 dark:text-slate-300">
                            Archived
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {inq.name} • {inq.email}{inq.phone ? ` • ${inq.phone}` : ''}
                      </p>
                      {inq.location && (
                        <p className="text-[11px] text-slate-400 mt-0.5">{inq.location}</p>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                      <p className="font-medium">{getSegmentLabel(inq.segment)}</p>
                      <p className="font-mono text-[10px] uppercase text-slate-400 mt-0.5">{inq.source || 'website'}</p>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                      <p className="font-medium">{getBudgetLabel(inq.budgetRange)}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{inq.expectedTimeline || 'Timeline flexible'}</p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {(inq.services || []).map((s, idx) => (
                          <span key={idx} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-obsidian-800 dark:text-slate-300">
                            {s.name || s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3"><StatusBadge status={inq.status} /></td>
                    <td className="px-3 py-3 text-xs text-slate-500 tabular-nums whitespace-nowrap">{formatDate(inq.createdAt)}</td>
                    <td className="px-3.5 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <Button size="sm" variant="secondary" onClick={() => openDetail(inq._id)}>
                        <Eye className="h-3.5 w-3.5" /> Inspect
                      </Button>
                      {isAdmin && !inq.clientId && !inq.isArchived && (
                        <Button size="sm" variant="primary" onClick={() => openConvertModal(inq)}>
                          <ArrowRightLeft className="h-3.5 w-3.5" /> Convert
                        </Button>
                      )}
                      {inq.clientId && (
                        <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300">
                          Converted
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {meta.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border px-5 py-3 text-xs text-slate-500 dark:border-white/10">
              <span>Page {meta.page} of {meta.totalPages} ({meta.total} total)</span>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={!meta.hasPrev} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  Previous
                </Button>
                <Button size="sm" variant="secondary" disabled={!meta.hasNext} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
        </FadeInUp>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Internal Lead" maxWidth="max-w-2xl">
        <form onSubmit={handleCreate} className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Contact Name *" required minLength={2} maxLength={120} value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
            <Input label="Email *" type="email" required value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <PhoneInput label="Phone *" required value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} />
            <Input label="Company Name" maxLength={180} value={createForm.companyName} onChange={(e) => setCreateForm({ ...createForm, companyName: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Segment" value={createForm.segment} onChange={(e) => setCreateForm({ ...createForm, segment: e.target.value })}>
              {SEGMENTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </Select>
            <Select label="Budget Range" value={createForm.budgetRange} onChange={(e) => setCreateForm({ ...createForm, budgetRange: e.target.value })}>
              {BUDGET_RANGES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Expected Timeline" maxLength={120} placeholder="e.g. 6 weeks" value={createForm.expectedTimeline} onChange={(e) => setCreateForm({ ...createForm, expectedTimeline: e.target.value })} />
            <Input label="City / Location" maxLength={150} placeholder="e.g. Mumbai" value={createForm.location} onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })} />
            <Select label="Lead Source" value={createForm.source} onChange={(e) => setCreateForm({ ...createForm, source: e.target.value })}>
              {INQUIRY_SOURCES.map((src) => <option key={src.value} value={src.value}>{src.label}</option>)}
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium text-obsidian-700 dark:text-slate-300 mb-1.5">Services *</label>
            <div className="grid grid-cols-2 gap-1.5">
              {servicesList.map((srv) => {
                const selected = createForm.services.includes(srv._id);
                return (
                  <button
                    key={srv._id}
                    type="button"
                    onClick={() =>
                      setCreateForm((prev) => ({
                        ...prev,
                        services: selected
                          ? prev.services.filter((id) => id !== srv._id)
                          : [...prev.services, srv._id],
                      }))
                    }
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition ${
                      selected
                        ? 'border-brand-cyan bg-brand-cyan/10 text-obsidian-900 dark:text-white'
                        : 'border-surface-border text-slate-600 dark:border-white/10 dark:text-slate-300'
                    }`}
                  >
                    {srv.name}
                  </button>
                );
              })}
            </div>
          </div>
          <Textarea label="Requirement Brief *" required minLength={5} maxLength={2000} value={createForm.message} onChange={(e) => setCreateForm({ ...createForm, message: e.target.value })} />
          <Button type="submit" variant="primary" className="w-full" loading={creating}>Save Lead</Button>
        </form>
      </Modal>

      <Drawer
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `Inquiry ${detail.code || ''}` : 'Inquiry'}
        subtitle={detail ? `${detail.companyName || detail.name} • ${detail.email || ''}` : undefined}
        width="max-w-2xl"
      >
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-border pb-3 dark:border-white/10">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {detail.code && <CodeBadge code={detail.code} />}
                  <p className="font-bold text-base text-obsidian-900 dark:text-white">{detail.companyName || detail.name}</p>
                  {detail.isArchived && (
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-obsidian-800 dark:text-slate-300">
                      Archived
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {detail.name} • {detail.email} • {detail.phone}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={detail.status} />
                {isAdmin && !detail.clientId && !detail.isArchived && (
                  <Button type="button" size="sm" variant="primary" onClick={() => openConvertModal(detail)}>
                    <ArrowRightLeft className="h-3.5 w-3.5" /> Convert to Client
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl border border-surface-border bg-surface-canvas/60 p-3.5 text-xs dark:border-white/10 dark:bg-obsidian-950/60">
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">Contact Name</span>
                <p className="mt-0.5 font-medium text-obsidian-900 dark:text-white">{detail.name || '—'}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">Work Email</span>
                <p className="mt-0.5 font-medium text-obsidian-900 dark:text-white break-all">{detail.email || '—'}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">Phone</span>
                <p className="mt-0.5 font-medium text-obsidian-900 dark:text-white">{detail.phone || '—'}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">Company</span>
                <p className="mt-0.5 font-medium text-obsidian-900 dark:text-white">{detail.companyName || '—'}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">Industry Segment</span>
                <p className="mt-0.5 font-medium text-obsidian-900 dark:text-white">{getSegmentLabel(detail.segment)}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">Estimated Budget</span>
                <p className="mt-0.5 font-medium text-obsidian-900 dark:text-white">{getBudgetLabel(detail.budgetRange)}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">Expected Timeline</span>
                <p className="mt-0.5 font-medium text-obsidian-900 dark:text-white">{detail.expectedTimeline || '—'}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">Location</span>
                <p className="mt-0.5 font-medium text-obsidian-900 dark:text-white">{detail.location || '—'}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">Lead Source</span>
                <p className="mt-0.5 font-medium capitalize text-obsidian-900 dark:text-white">{detail.source || '—'}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">Assigned To</span>
                <p className="mt-0.5 font-medium text-obsidian-900 dark:text-white">
                  {detail.assignedTo?.name ? `${detail.assignedTo.name} (${detail.assignedTo.role || detail.assignedTo.email})` : 'Unassigned'}
                </p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">Account / Client Link</span>
                <p className="mt-0.5 font-medium text-obsidian-900 dark:text-white">
                  {detail.clientId
                    ? detail.clientId.companyName
                      ? `Converted (${detail.clientId.companyName})`
                      : 'Converted to Client'
                    : detail.submittedBy
                      ? `Signed-in User${detail.submittedBy.name ? ` (${detail.submittedBy.name})` : ''}`
                      : 'Guest / Lead'}
                </p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">Consent &amp; Received</span>
                <p className="mt-0.5 font-medium text-obsidian-900 dark:text-white">
                  {detail.consent ? 'Consent: Yes' : 'Consent: No'} • {formatDateTime(detail.createdAt)}
                </p>
              </div>
            </div>

            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Requested Service Verticals ({detail.services?.length || 0})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(detail.services || []).length === 0 ? (
                  <span className="text-xs text-slate-400">No services attached</span>
                ) : (
                  detail.services.map((srv, idx) => (
                    <span
                      key={srv._id || idx}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-brand-cyan/30 bg-brand-cyan/10 px-2.5 py-1 text-xs font-semibold text-obsidian-900 dark:text-white"
                    >
                      {srv.vertical && (
                        <span className="font-mono text-[10px] uppercase text-brand-azure dark:text-brand-sky">
                          {srv.vertical}
                        </span>
                      )}
                      <span>{srv.name || srv}</span>
                    </span>
                  ))
                )}
              </div>
            </div>

            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Requirement Brief
              </p>
              <p className="rounded-lg border border-surface-border bg-surface-canvas p-3 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap dark:border-white/10 dark:bg-obsidian-950 dark:text-slate-300">
                {detail.message}
              </p>
            </div>

            {detail.lostReason && (
              <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200">
                <span className="font-semibold">Lost Reason:</span> {detail.lostReason}
              </div>
            )}

            {isAdmin && (
              <form onSubmit={handleUpdateStatus} className="space-y-3 border-t border-surface-border pt-3 dark:border-white/10">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Select label="Status" value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                    {INQUIRY_STATUSES.map((st) => (
                      <option key={st} value={st}>{st.replace('_', ' ')}</option>
                    ))}
                  </Select>
                  <Input label="Follow-Up Date" type="date" value={followUpAt} onChange={(e) => setFollowUpAt(e.target.value)} />
                  <Select label="Budget Range" value={editBudgetRange} onChange={(e) => setEditBudgetRange(e.target.value)}>
                    {BUDGET_RANGES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                  </Select>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Expected Timeline" maxLength={120} value={editTimeline} onChange={(e) => setEditTimeline(e.target.value)} />
                  <Select label="Assign To" value={editAssignedTo} onChange={(e) => setEditAssignedTo(e.target.value)}>
                    <option value="">Unassigned</option>
                    {staffList.map((stf) => (
                      <option key={stf._id} value={stf._id}>{stf.name} ({stf.role?.replace('_', ' ')})</option>
                    ))}
                  </Select>
                </div>
                {editStatus === 'lost' && (
                  <Input label="Lost Reason *" required value={lostReason} onChange={(e) => setLostReason(e.target.value)} />
                )}
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" size="sm" variant="primary" loading={updatingStatus}>Save Inquiry Updates</Button>
                  {!detail.clientId && !detail.isArchived && (
                    <Button type="button" size="sm" variant="secondary" onClick={() => openConvertModal(detail)}>
                      <ArrowRightLeft className="h-3.5 w-3.5" /> Convert to Client
                    </Button>
                  )}
                  {!detail.isArchived && (
                    <Button type="button" size="sm" variant="danger" onClick={() => setArchiveTarget(detail)}>
                      <Archive className="h-3.5 w-3.5" /> Archive
                    </Button>
                  )}
                </div>
              </form>
            )}

            <div className="border-t border-surface-border pt-3 dark:border-white/10 space-y-2">
              <p className="text-xs font-semibold uppercase text-slate-500">Internal Notes ({detail.notes?.length || 0})</p>
              <div className="max-h-40 overflow-y-auto space-y-2">
                {(detail.notes || []).map((n, idx) => (
                  <div key={n._id || idx} className="flex items-start justify-between gap-2 rounded-lg border border-surface-border p-2.5 text-xs dark:border-white/10">
                    <div className="min-w-0 flex-1">
                      <p className="text-obsidian-800 dark:text-slate-200 whitespace-pre-wrap">{n.text}</p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        {n.by?.name ? `${n.by.name} • ` : ''}{formatDateTime(n.at)}
                      </p>
                    </div>
                    {isAdmin && n._id && (
                      <button
                        type="button"
                        disabled={deletingNoteId === n._id}
                        onClick={() => handleDeleteNote(n._id)}
                        aria-label="Delete note"
                        title="Delete note"
                        className="shrink-0 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {isAdmin && (
                <form onSubmit={handleAddNote} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    aria-label="Internal note"
                    className="flex-1 rounded-lg border border-surface-border px-3 py-1.5 text-xs dark:bg-obsidian-950 dark:border-white/15 dark:text-white"
                  />
                  <Button type="submit" size="sm" variant="secondary" loading={addingNote}>
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </form>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={Boolean(archiveTarget)}
        onClose={() => !archiving && setArchiveTarget(null)}
        title="Archive Inquiry"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Archive inquiry{' '}
            <span className="font-mono font-semibold text-obsidian-900 dark:text-white">
              {archiveTarget?.code || archiveTarget?.name}
            </span>
            ? You can still view it later using the Archived filter.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" disabled={archiving} onClick={() => setArchiveTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={archiving} onClick={handleArchiveConfirm}>
              Archive Inquiry
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(convertTarget)}
        onClose={() => !converting && setConvertTarget(null)}
        title={convertTarget ? `Convert Inquiry ${convertTarget.code || ''} to Client` : 'Convert Inquiry to Client'}
        subtitle="Creates a Client organisation record linked to this inquiry."
      >
        {convertTarget && (
          <form onSubmit={handleConvertSubmit} className="space-y-3.5">
            <Input
              label="Client / Company Name *"
              required
              minLength={2}
              maxLength={180}
              value={convertForm.companyName}
              onChange={(e) => setConvertForm({ ...convertForm, companyName: e.target.value })}
            />
            <Select
              label="Industry Segment"
              value={convertForm.segment}
              onChange={(e) => setConvertForm({ ...convertForm, segment: e.target.value })}
            >
              {SEGMENTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </Select>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="GSTIN (Optional)"
                maxLength={20}
                value={convertForm.gstin}
                onChange={(e) => setConvertForm({ ...convertForm, gstin: e.target.value })}
              />
              <Input
                label="Website (Optional)"
                type="url"
                placeholder="https://example.com"
                value={convertForm.website}
                onChange={(e) => setConvertForm({ ...convertForm, website: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" disabled={converting} onClick={() => setConvertTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={converting}>
                <ArrowRightLeft className="h-4 w-4" /> Convert to Client
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export function ClientsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [editForm, setEditForm] = useState({ companyName: '', segment: 'other', website: '', gstin: '', industryNote: '', status: 'active' });
  const [form, setForm] = useState({
    companyName: '',
    segment: 'startup_sme',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    website: '',
    gstin: '',
  });
  const isAdmin = user?.role === ROLES.ADMIN;

  const load = () => {
    setLoading(true);
    const params = {};
    if (search.trim()) params.search = search.trim();
    clientsApi
      .list(params)
      .then((res) => {
        const list = res.data?.clients ?? res.data;
        setClients(Array.isArray(list) ? list : []);
      })
      .catch((err) => toast.error('Failed to load clients', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const onRefresh = () => load();
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, [search]);

  const openClient = async (id) => {
    try {
      const res = await clientsApi.get(id);
      const c = res.data?.client || res.data;
      setDetail(c);
      setEditForm({
        companyName: c.companyName || '',
        segment: c.segment || 'other',
        website: c.website || '',
        gstin: c.gstin || '',
        industryNote: c.industryNote || '',
        status: c.status || 'active',
      });
    } catch (err) {
      toast.error('Failed to open client', extractApiError(err));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.companyName.trim().length < 2 || form.contactName.trim().length < 2) {
      toast.error('Invalid details', 'Company name and primary contact name must be at least 2 characters.');
      return;
    }
    if (form.website.trim() && !isSafeHttpUrl(form.website.trim())) {
      toast.error('Invalid website URL', 'Use a valid https:// (or http:// in dev) URL.');
      return;
    }
    const phoneCheck = validatePhoneNumber(form.contactPhone, { required: false });
    if (!phoneCheck.valid) {
      toast.error('Invalid phone number', phoneCheck.error);
      return;
    }
    try {
      await clientsApi.create({
        companyName: form.companyName.trim(),
        segment: form.segment,
        website: form.website.trim() || undefined,
        gstin: form.gstin.trim() || undefined,
        contacts: [
          {
            name: form.contactName.trim(),
            email: form.contactEmail.trim(),
            phone: phoneCheck.normalized || undefined,
            isPrimary: true,
          },
        ],
      });
      toast.success('Client created');
      setOpen(false);
      setForm({ companyName: '', segment: 'startup_sme', contactName: '', contactEmail: '', contactPhone: '', website: '', gstin: '' });
      load();
    } catch (err) {
      toast.error('Failed to create client', extractApiError(err));
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (editForm.companyName.trim().length < 2) {
      toast.error('Invalid company name', 'Company name must be at least 2 characters.');
      return;
    }
    if (editForm.website.trim() && !isSafeHttpUrl(editForm.website.trim())) {
      toast.error('Invalid website URL', 'Use a valid https:// (or http:// in dev) URL.');
      return;
    }
    try {
      const res = await clientsApi.update(detail._id, {
        ...editForm,
        companyName: editForm.companyName.trim(),
        website: editForm.website.trim() || '',
        gstin: editForm.gstin.trim(),
        industryNote: editForm.industryNote.trim(),
      });
      setDetail((prev) => ({ ...(prev || {}), ...(res.data?.client || {}) }));
      toast.success('Client updated');
      load();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const handleLogoUpload = async (file) => {
    if (!file || !detail) return;
    const check = await validateUploadFile(file, 'image');
    if (!check.valid) {
      toast.error('Invalid image', check.error);
      return;
    }
    try {
      const res = await clientsApi.uploadLogo(detail._id, file);
      setDetail((prev) => ({ ...(prev || {}), ...(res.data?.client || {}) }));
      toast.success('Client logo updated');
      load();
    } catch (err) {
      toast.error('Logo upload failed', extractApiError(err));
    }
  };

  const handleDeleteLogo = async () => {
    if (!detail) return;
    try {
      const res = await clientsApi.deleteLogo(detail._id);
      setDetail((prev) => ({ ...(prev || {}), ...(res.data?.client || {}), logo: null }));
      toast.success('Client logo removed');
      load();
    } catch (err) {
      toast.error('Remove logo failed', extractApiError(err));
    }
  };

  const handleDeleteClient = async () => {
    if (!detail) return;
    try {
      await clientsApi.remove(detail._id);
      toast.success('Client archived');
      setDetail(null);
      load();
    } catch (err) {
      toast.error('Archive failed', extractApiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        badge={user?.role === ROLES.CLIENT ? 'ORGANISATION' : 'ACCOUNTS'}
        title={user?.role === ROLES.CLIENT ? 'My Organisation' : 'Client Organisations'}
        description={
          user?.role === ROLES.CLIENT
            ? 'View your organisation profile and manage your corporate logo.'
            : 'Active corporate clients, primary contacts, company branding, and industry segments.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <Button variant="secondary" size="sm" onClick={load} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
            )}
            {isAdmin && (
              <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
                <UserPlus className="h-4 w-4" /> Add Client
              </Button>
            )}
          </div>
        }
      />

      {user?.role !== ROLES.CLIENT && (
        <div className="sticky top-16 z-20 mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-surface-border bg-white/95 p-3 shadow-card backdrop-blur-md dark:border-white/10 dark:bg-obsidian-900/95">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              maxLength={100}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
              placeholder="Search company or code..."
              className="w-full rounded-lg border border-surface-border bg-white pl-9 pr-3 py-2 text-sm dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
            />
          </div>
          <Button size="sm" variant="secondary" onClick={load}>Search</Button>
        </div>
      )}

      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : clients.length === 0 ? (
        <EmptyState icon={Building2} title="No clients yet" description="Convert an inquiry or add a client organisation directly." />
      ) : (
        <StaggerContainer className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {clients.map((c) => (
            <StaggerItem key={c._id} className="h-full">
              <Card hoverable className="h-full p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <CodeBadge code={c.code} />
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    {isRenderableMedia(c.logo) ? (
                      <img src={c.logo.url} alt={c.companyName} className="h-10 w-10 rounded-lg object-cover border border-surface-border" />
                    ) : null}
                    <div>
                      <h3 className="font-display text-base font-bold text-obsidian-900 dark:text-white">{c.companyName}</h3>
                      <p className="text-xs capitalize text-slate-500 mt-0.5">{c.segment?.replace('_', ' ')}</p>
                    </div>
                  </div>
                  {c.contacts?.[0] && (
                    <div className="mt-4 border-t border-surface-border pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
                      <p className="font-semibold text-obsidian-800 dark:text-white">{c.contacts[0].name}</p>
                      <p>{c.contacts[0].email}</p>
                    </div>
                  )}
                </div>
                <div className="mt-4 pt-3 border-t border-surface-border dark:border-white/10">
                  <Button size="sm" variant="secondary" className="w-full" onClick={() => openClient(c._id)}>
                    <Eye className="h-3.5 w-3.5" /> View & Manage
                  </Button>
                </div>
              </Card>
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Register Client Organisation">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Input label="Company Name *" required minLength={2} maxLength={180} value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          <Select label="Industry Segment" value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })}>
            {SEGMENTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Primary Contact Name *" required minLength={2} maxLength={120} value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
            <Input label="Primary Contact Email *" type="email" required value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <PhoneInput label="Phone" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
            <Input label="GSTIN" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} />
          </div>
          <Input label="Website" type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
          <Button type="submit" variant="primary" className="w-full">Create Client</Button>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `${detail.code} — ${detail.companyName}` : 'Client Detail'}>
        {detail && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-surface-border p-3 dark:border-white/10">
              <div className="flex items-center gap-3">
                <Avatar src={getAvatarUrl(detail)} name={detail.companyName} size="lg" rounded="rounded-lg" />
                <div className="text-xs">
                  <p className="font-semibold text-obsidian-900 dark:text-white">Organisation Logo</p>
                  <p className="text-slate-500">PNG, JPG, WebP up to 5 MB</p>
                </div>
              </div>
              {(isAdmin || user?.role === ROLES.CLIENT) && (
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer rounded-lg border border-surface-border px-2.5 py-1.5 text-xs font-semibold hover:bg-surface-muted dark:border-white/15 dark:text-white">
                    <Upload className="inline h-3.5 w-3.5 mr-1" /> Upload
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => {
                        handleLogoUpload(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {detail.logo?.url && (
                    <Button size="sm" variant="ghost" onClick={handleDeleteLogo}>
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    </Button>
                  )}
                </div>
              )}
            </div>

            {isAdmin ? (
              <form onSubmit={handleUpdate} className="space-y-3">
                <Input label="Company Name *" required value={editForm.companyName} onChange={(e) => setEditForm({ ...editForm, companyName: e.target.value })} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select label="Segment" value={editForm.segment} onChange={(e) => setEditForm({ ...editForm, segment: e.target.value })}>
                    {SEGMENTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </Select>
                  <Select label="Status" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </Select>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Website" value={editForm.website} onChange={(e) => setEditForm({ ...editForm, website: e.target.value })} />
                  <Input label="GSTIN" value={editForm.gstin} onChange={(e) => setEditForm({ ...editForm, gstin: e.target.value })} />
                </div>
                <Textarea label="Industry Note" value={editForm.industryNote} onChange={(e) => setEditForm({ ...editForm, industryNote: e.target.value })} />
                <div className="flex justify-between gap-2 pt-2">
                  <Button type="button" size="sm" variant="danger" onClick={handleDeleteClient}>Archive Client</Button>
                  <Button type="submit" size="sm" variant="primary">Save Changes</Button>
                </div>
              </form>
            ) : (
              <div className="rounded-lg border border-surface-border bg-surface-canvas/50 p-3.5 text-xs space-y-2 text-slate-600 dark:border-white/10 dark:bg-obsidian-950 dark:text-slate-300">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="font-mono text-[10px] uppercase text-slate-400">Segment</span>
                    <p className="font-semibold capitalize text-obsidian-900 dark:text-white">{detail.segment?.replace('_', ' ') || '—'}</p>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase text-slate-400">GSTIN</span>
                    <p className="font-mono font-semibold text-obsidian-900 dark:text-white">{detail.gstin || '—'}</p>
                  </div>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase text-slate-400">Website</span>
                  <p>
                    {detail.website && isSafeHttpUrl(detail.website) ? (
                      <a href={detail.website} target="_blank" rel="noopener noreferrer" className="text-brand-cyan hover:underline">
                        {detail.website}
                      </a>
                    ) : '—'}
                  </p>
                </div>
                {detail.address && (
                  <div>
                    <span className="font-mono text-[10px] uppercase text-slate-400">Location</span>
                    <p>{[detail.address.line1, detail.address.city, detail.address.state].filter(Boolean).join(', ') || '—'}</p>
                  </div>
                )}
                {detail.industryNote && (
                  <div>
                    <span className="font-mono text-[10px] uppercase text-slate-400">Industry Notes</span>
                    <p>{detail.industryNote}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
