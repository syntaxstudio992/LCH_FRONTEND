import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  CheckCheck,
  ShieldAlert,
  UserPlus,
  Users,
  Upload,
  Trash2,
  Eye,
  Megaphone,
  KeyRound,
  Image,
  Inbox,
  Check,
  Search,
  Loader2,
  Plus,
  Globe,
  SlidersHorizontal,
  FileText,
  RefreshCw,
  Filter,
  UserCheck,
  Activity,
  Building2,
  Star,
  AlertTriangle,
  Lock,
  Unlock,
  Mail,
  Tag,
  Shield,
  CheckCircle2,
  FolderKanban,
  Receipt,
  Layers,
  HelpCircle,
  Quote,
  Briefcase,
  Settings,
  X,
} from 'lucide-react';
import {
  adminApi,
  adminAuthApi,
  authApi,
  clientsApi,
  inquiriesApi,
  notificationsApi,
  uploadsApi,
  usersApi,
} from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { EmailVerificationBanner } from '../../components/auth/EmailVerificationPrompt';
import { ROLES, VERTICALS, SEGMENTS } from '../../utils/constants';
import { formatDate, formatDateTime, getAvatarUrl } from '../../utils/formatters';
import {
  isRenderableMedia,
  isSafeHttpUrl,
  isStrongPassword,
  isValidEmail,
  sanitizeText,
  validatePhoneNumber,
  validateUploadFile,
} from '../../utils/security';
import {
  Avatar,
  Button,
  Card,
  CodeBadge,
  Drawer,
  Input,
  Modal,
  PageHeader,
  PhoneInput,
  Select,
  StatusBadge,
  TableSkeleton,
  Textarea,
} from '../../components/ui/Primitives';
import { EASE_OUT_EXPO } from '../../components/motion/MotionPrimitives';

export function AdminUsersPage() {
  const { user: currentUser, setUser: setCurrentUser } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [clients, setClients] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0, hasNext: false, hasPrev: false });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [confirmAnonymize, setConfirmAnonymize] = useState(false);
  const [uploadingAvatarId, setUploadingAvatarId] = useState(null);
  const [convertTargetInq, setConvertTargetInq] = useState(null);
  const [convertForm, setConvertForm] = useState({ companyName: '', segment: 'other', gstin: '', website: '' });
  const [convertingInq, setConvertingInq] = useState(false);
  const [editUserForm, setEditUserForm] = useState({ name: '', role: 'client', designation: '' });
  const [inviteForm, setInviteForm] = useState({ name: '', email: '', phone: '', role: 'delivery_lead', clientId: '' });
  const [broadcastForm, setBroadcastForm] = useState({
    targetMode: 'role',
    role: 'client',
    clientId: '',
    title: '',
    message: '',
    link: '/app',
    sendEmail: false,
  });

  const load = (nextPage = page, overrides = null) => {
    setLoading(true);
    const activeSearch = overrides && 'search' in overrides ? overrides.search : search;
    const activeRole = overrides && 'roleFilter' in overrides ? overrides.roleFilter : roleFilter;
    const activeStatus = overrides && 'statusFilter' in overrides ? overrides.statusFilter : statusFilter;

    const params = { page: nextPage, limit: 20 };
    if (activeSearch.trim()) params.search = activeSearch.trim();
    if (activeRole) params.role = activeRole;
    if (activeStatus) params.accountStatus = activeStatus;

    adminApi
      .listUsers(params)
      .then((res) => {
        const list = res.data?.users ?? res.data;
        setUsers(Array.isArray(list) ? list : []);
        if (res.meta) setMeta(res.meta);
      })
      .catch((err) => toast.error('Failed to load users', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(page);
  }, [page, roleFilter, statusFilter]);

  useEffect(() => {
    const onRefresh = () => load(page);
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, [page, roleFilter, statusFilter]);

  useEffect(() => {
    clientsApi
      .list({ limit: 100 })
      .then((res) => setClients(Array.isArray(res.data?.clients) ? res.data.clients : []))
      .catch(() => {});
  }, []);

  const openUserDetail = async (id) => {
    setConfirmAnonymize(false);
    try {
      const res = await adminApi.getUser(id);
      setDetailData(res.data);
      const u = res.data?.user;
      if (u) {
        setEditUserForm({ name: u.name || '', role: u.role || 'client', designation: u.designation || '' });
      }
    } catch (err) {
      toast.error('Failed to fetch user detail', extractApiError(err));
    }
  };

  const isSelfTarget = (u) => {
    if (!u || !currentUser) return false;
    const targetId = String(u._id || u.id || '');
    const selfId = String(currentUser._id || currentUser.id || '');
    return (
      (Boolean(targetId) && Boolean(selfId) && targetId === selfId) ||
      (Boolean(u.email) && Boolean(currentUser.email) && u.email.toLowerCase() === currentUser.email.toLowerCase())
    );
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    const u = detailData?.user;
    if (!u) return;
    const selfEdit = isSelfTarget(u);
    if (selfEdit && editUserForm.role !== u.role) {
      toast.error('Action not permitted', 'You cannot change your own admin role.');
      return;
    }
    const cleanName = sanitizeText(editUserForm.name, 120);
    if (cleanName.length < 2) {
      toast.error('Invalid name', 'User name must be at least 2 characters.');
      return;
    }
    try {
      const payload = {
        name: cleanName,
        designation: sanitizeText(editUserForm.designation, 120),
      };
      if (!selfEdit) {
        payload.role = editUserForm.role;
      }
      const res = await adminApi.updateUser(u._id, payload);
      const updated = res.data?.user;
      if (updated && selfEdit) {
        setCurrentUser((prev) => ({ ...(prev || {}), ...updated }));
      }
      toast.success('User updated');
      openUserDetail(u._id);
      load(page);
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const handleLifecycle = async (id, action) => {
    const selfId = String(currentUser?._id || currentUser?.id || '');
    if (selfId && String(id) === selfId) {
      toast.error('Action not permitted', 'You cannot deactivate, suspend, or archive your own admin account.');
      return;
    }
    try {
      await adminApi.updateUserStatus(id, { action });
      toast.success(`User status updated (${action})`);
      if (detailData?.user?._id === id) openUserDetail(id);
      load(page);
    } catch (err) {
      toast.error('Action failed', extractApiError(err));
    }
  };

  const handleAdminUploadAvatar = async (id, file) => {
    if (!file) return;
    const check = await validateUploadFile(file, 'image');
    if (!check.valid) {
      toast.error('Invalid image', check.error);
      return;
    }
    setUploadingAvatarId(id);
    try {
      const res = await adminApi.uploadUserAvatar(id, file);
      const updated = res.data?.user;
      if (updated && (id === currentUser?.id || id === currentUser?._id)) {
        setCurrentUser((prev) => ({
          ...(prev || {}),
          avatar: updated.avatar || prev?.avatar,
          avatarUrl: updated.avatarUrl || updated.avatar?.url,
        }));
      }
      toast.success('User avatar updated');
      openUserDetail(id);
      load(page);
    } catch (err) {
      toast.error('Upload failed', extractApiError(err));
    } finally {
      setUploadingAvatarId(null);
    }
  };

  const handleAdminDeleteAvatar = async (id) => {
    setUploadingAvatarId(id);
    try {
      await adminApi.deleteUserAvatar(id);
      if (id === currentUser?.id || id === currentUser?._id) {
        setCurrentUser((prev) => ({ ...(prev || {}), avatar: null, avatarUrl: null }));
      }
      toast.success('User avatar removed');
      openUserDetail(id);
      load(page);
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    } finally {
      setUploadingAvatarId(null);
    }
  };

  const handleDeleteUser = async (id) => {
    const selfId = String(currentUser?._id || currentUser?.id || '');
    if (selfId && String(id) === selfId) {
      toast.error('Action not permitted', 'You cannot delete or anonymize your own admin account.');
      return;
    }
    try {
      await adminApi.deleteUser(id);
      toast.success('User safely anonymized');
      setDetailData(null);
      load(page);
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    }
  };

  const openConvertModal = async (inq) => {
    const fallbackName =
      inq.companyName ||
      detailData?.user?.clientId?.companyName ||
      detailData?.user?.companyName ||
      detailData?.user?.name ||
      '';
    setConvertTargetInq(inq);
    setConvertForm({
      companyName: fallbackName,
      segment: inq.segment || detailData?.user?.clientId?.segment || 'other',
      gstin: '',
      website: '',
    });
    if (!inq.companyName && inq._id) {
      try {
        const res = await inquiriesApi.get(inq._id);
        const full = res?.data?.inquiry;
        if (full) {
          setConvertTargetInq(full);
          setConvertForm((prev) => ({
            ...prev,
            companyName: full.companyName || prev.companyName,
            segment: full.segment || prev.segment,
          }));
        }
      } catch {
        // Keep initial fallback defaults if inquiry detail fetch fails
      }
    }
  };

  const handleConvertInquiryToClient = async (e) => {
    e.preventDefault();
    if (!convertTargetInq) return;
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
    setConvertingInq(true);
    try {
      await inquiriesApi.convert(convertTargetInq._id, {
        companyName: cleanCompany,
        segment: convertForm.segment || 'other',
        ...(cleanGstin ? { gstin: cleanGstin } : {}),
        ...(cleanWebsite ? { website: cleanWebsite } : {}),
      });
      toast.success('Converted to Client', 'Inquiry converted into a Client organisation.');
      setConvertTargetInq(null);
      if (detailData?.user?._id) {
        openUserDetail(detailData.user._id);
      }
      load(page);
      clientsApi
        .list({ limit: 100 })
        .then((res) => setClients(Array.isArray(res.data?.clients) ? res.data.clients : []))
        .catch(() => {});
    } catch (err) {
      toast.error('Conversion failed', extractApiError(err));
    } finally {
      setConvertingInq(false);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    const name = sanitizeText(inviteForm.name, 120);
    const email = String(inviteForm.email || '').trim().toLowerCase();
    const phoneCheck = validatePhoneNumber(inviteForm.phone, { required: false });
    if (name.length < 2 || !isValidEmail(email)) {
      toast.error('Invalid invite details', 'Provide a valid name and email address.');
      return;
    }
    if (!phoneCheck.valid) {
      toast.error('Invalid phone number', phoneCheck.error);
      return;
    }
    if (inviteForm.role === 'client' && !inviteForm.clientId) {
      toast.error('Client Organisation Required', 'Select the Client Organisation for this invited user.');
      return;
    }
    try {
      await authApi.inviteUser({
        name,
        email,
        role: inviteForm.role,
        phone: phoneCheck.normalized || undefined,
        clientId: inviteForm.role === 'client' ? inviteForm.clientId : null,
      });
      toast.success('Invitation sent', '48-hour onboarding link dispatched.');
      setInviteOpen(false);
      setInviteForm({ name: '', email: '', phone: '', role: 'delivery_lead', clientId: '' });
      load(1);
    } catch (err) {
      toast.error('Invite failed', extractApiError(err));
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    const cleanTitle = sanitizeText(broadcastForm.title, 150);
    const cleanMsg = sanitizeText(broadcastForm.message, 2000);
    if (cleanTitle.length < 2 || cleanMsg.length < 2) {
      toast.error('Invalid broadcast', 'Title and message must each be at least 2 characters.');
      return;
    }
    const payload = {
      title: cleanTitle,
      message: cleanMsg,
      link: broadcastForm.link.trim() || undefined,
      sendEmail: Boolean(broadcastForm.sendEmail),
    };
    if (broadcastForm.targetMode === 'client') {
      if (!broadcastForm.clientId) {
        toast.error('Select client', 'Choose a client organisation to target.');
        return;
      }
      payload.clientId = broadcastForm.clientId;
    } else {
      payload.role = broadcastForm.role;
    }
    try {
      const res = await adminApi.broadcastNotification(payload);
      toast.success('Broadcast sent', res.message);
      setBroadcastOpen(false);
      setBroadcastForm({ targetMode: 'role', role: 'client', clientId: '', title: '', message: '', link: '/app', sendEmail: false });
    } catch (err) {
      toast.error('Broadcast failed', extractApiError(err));
    }
  };

  /* ─── role / status colour helpers ─── */
  const ROLE_COLOURS = {
    admin: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
    delivery_lead: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
    recruiter: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    specialist: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
    client: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    user: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  };
  const ROLE_ICON = {
    admin: ShieldAlert,
    delivery_lead: UserCheck,
    recruiter: Star,
    specialist: Tag,
    client: Building2,
    user: Users,
  };

  const activeOnPage = users.filter((u) => (u.accountStatus || 'active') === 'active').length;
  const attentionOnPage = users.filter((u) => u.accountStatus === 'pending_verification' || u.accountStatus === 'suspended').length;

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <PageHeader
        badge="ADMIN GOVERNANCE"
        title="User Lifecycle & Broadcasts"
        description="Invite staff or client users, inspect 360° user records, manage avatars, and broadcast announcements."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => load(page)} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setBroadcastOpen(true)}>
              <Megaphone className="h-4 w-4" /> Broadcast
            </Button>
            <Button variant="primary" size="sm" onClick={() => setInviteOpen(true)}>
              <UserPlus className="h-4 w-4" /> Invite User
            </Button>
          </div>
        }
      />

      {/* ── Directory Snapshot Strip ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Directory Total</p>
            <p className="mt-1 font-display text-xl font-bold text-obsidian-900 dark:text-white tabular-nums">{meta.total ?? users.length}</p>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-cyan/10 text-brand-cyan">
            <Users className="h-4 w-4" />
          </div>
        </Card>
        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">On This Page</p>
            <p className="mt-1 font-display text-xl font-bold text-obsidian-900 dark:text-white tabular-nums">{users.length}</p>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
            <Activity className="h-4 w-4" />
          </div>
        </Card>
        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Active (Page)</p>
            <p className="mt-1 font-display text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{activeOnPage}</p>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
            <UserCheck className="h-4 w-4" />
          </div>
        </Card>
        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Pending / Suspended</p>
            <p className="mt-1 font-display text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">{attentionOnPage}</p>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
            <AlertTriangle className="h-4 w-4" />
          </div>
        </Card>
      </div>

      {/* ── Filter / Search Bar ── */}
      <Card className="sticky top-16 z-20 p-4 bg-white/95 backdrop-blur-md dark:bg-obsidian-900/95">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { setPage(1); load(1); } }}
              placeholder="Search by name or email…"
              aria-label="Search users by name or email"
              className="w-full rounded-xl border border-surface-border bg-surface-canvas pl-9 pr-3 py-2 text-sm transition focus:outline-none focus:ring-2 focus:ring-brand-cyan/50 dark:bg-obsidian-950 dark:border-white/15 dark:text-white placeholder:text-slate-400"
            />
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500">
            <Filter className="h-3.5 w-3.5" />
            <span>Filters:</span>
          </div>
          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
            aria-label="Filter by user role"
            className="rounded-xl border border-surface-border bg-surface-canvas px-3 py-2 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-brand-cyan/50 dark:bg-obsidian-950 dark:border-white/15 dark:text-white"
          >
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="delivery_lead">Delivery Lead</option>
            <option value="recruiter">Recruiter</option>
            <option value="specialist">Specialist</option>
            <option value="client">Client</option>
            <option value="user">User</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            aria-label="Filter by account status"
            className="rounded-xl border border-surface-border bg-surface-canvas px-3 py-2 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-brand-cyan/50 dark:bg-obsidian-950 dark:border-white/15 dark:text-white"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending_verification">Pending Verification</option>
            <option value="suspended">Suspended</option>
            <option value="inactive">Inactive</option>
          </select>
          <Button size="sm" variant="primary" onClick={() => { setPage(1); load(1); }}>
            <Search className="h-3.5 w-3.5" /> Search
          </Button>
          {(search || roleFilter || statusFilter) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setSearch('');
                setRoleFilter('');
                setStatusFilter('');
                setPage(1);
                load(1, { search: '', roleFilter: '', statusFilter: '' });
              }}
            >
              <X className="h-3.5 w-3.5" /> Clear
            </Button>
          )}
        </div>
      </Card>

      {/* ── User Table ── */}
      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : (
        <Card className="overflow-hidden shadow-sm">
          <div className="flex items-center justify-between border-b border-surface-border px-5 py-3 dark:border-white/10">
            <h2 id="admin-users-table-heading" className="font-display text-sm font-bold text-obsidian-900 dark:text-white">
              Registered Platform Users
            </h2>
            <span className="font-mono text-[11px] text-slate-400">
              Page {meta.page || 1} of {meta.totalPages || 1}
            </span>
          </div>
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="admin-users-table-heading"
            className="overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/50"
          >
            <table className="w-full border-separate border-spacing-0 text-left text-sm">
              <caption className="sr-only">Registered platform users directory</caption>
              <thead className="sticky top-0 z-10 bg-surface-canvas text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-obsidian-950">
                <tr>
                  <th scope="col" className="border-b border-surface-border px-5 py-3.5 dark:border-white/10">User</th>
                  <th scope="col" className="border-b border-surface-border px-5 py-3.5 dark:border-white/10">Role</th>
                  <th scope="col" className="border-b border-surface-border px-5 py-3.5 dark:border-white/10">Organisation</th>
                  <th scope="col" className="border-b border-surface-border px-5 py-3.5 dark:border-white/10">Status</th>
                  <th scope="col" className="border-b border-surface-border px-5 py-3.5 text-right dark:border-white/10">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border dark:divide-white/10">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Users className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm font-medium text-slate-500">No users match your filters</p>
                        <p className="text-xs text-slate-400">Try broadening your search or clearing active filters</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const roleCls = ROLE_COLOURS[u.role] || ROLE_COLOURS.user;
                    const RoleIcon = ROLE_ICON[u.role] || Users;
                    const isSelf = isSelfTarget(u);
                    return (
                      <tr key={u._id} className="group hover:bg-brand-cyan/5 dark:hover:bg-white/5 transition">
                        <th scope="row" className="border-b border-surface-border/70 px-5 py-3.5 font-normal dark:border-white/5">
                          <div className="flex items-center gap-3">
                            <Avatar src={getAvatarUrl(u)} name={u.name} size="sm" />
                            <div className="min-w-0">
                              <p className="font-semibold text-obsidian-900 dark:text-white truncate">
                                {u.name}
                                {isSelf && (
                                  <span className="ml-1.5 inline-flex items-center rounded bg-brand-cyan/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand-azure dark:text-brand-sky">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-slate-500 truncate flex items-center gap-1">
                                <Mail className="h-3 w-3 inline shrink-0" />{u.email}
                              </p>
                            </div>
                          </div>
                        </th>
                        <td className="border-b border-surface-border/70 px-5 py-3.5 whitespace-nowrap dark:border-white/5">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${roleCls}`}>
                            <RoleIcon className="h-3 w-3 shrink-0" />
                            {u.role?.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="border-b border-surface-border/70 px-5 py-3.5 text-xs text-slate-600 dark:border-white/5 dark:text-slate-300">
                          {u.clientId?.companyName || u.companyName ? (
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="h-3 w-3 text-slate-400 shrink-0" />
                              {u.clientId?.companyName || u.companyName}
                            </span>
                          ) : <span className="text-slate-400">—</span>}
                        </td>
                        <td className="border-b border-surface-border/70 px-5 py-3.5 whitespace-nowrap dark:border-white/5"><StatusBadge status={u.accountStatus || 'active'} /></td>
                        <td className="border-b border-surface-border/70 px-5 py-3.5 text-right whitespace-nowrap dark:border-white/5">
                          <div className="flex items-center justify-end gap-2">
                            <Button size="sm" variant="secondary" onClick={() => openUserDetail(u._id)}>
                              <Eye className="h-3.5 w-3.5" /> 360°
                            </Button>
                            {isSelf ? (
                              <span
                                className="inline-flex items-center gap-1 rounded-lg border border-surface-border bg-surface-canvas px-2.5 py-1 text-[11px] font-medium text-slate-500 dark:border-white/10 dark:bg-obsidian-950 dark:text-slate-400"
                                title="You cannot suspend, deactivate, or delete your own admin account"
                              >
                                <Shield className="h-3 w-3 text-brand-cyan" /> Protected
                              </span>
                            ) : u.accountStatus === 'pending_verification' ? (
                              <Button size="sm" variant="primary" onClick={() => handleLifecycle(u._id, 'activate')}>
                                <UserCheck className="h-3.5 w-3.5" /> Activate
                              </Button>
                            ) : u.accountStatus === 'suspended' || u.accountStatus === 'inactive' ? (
                              <Button size="sm" variant="secondary" onClick={() => handleLifecycle(u._id, 'restore')}>
                                <Unlock className="h-3.5 w-3.5" /> Restore
                              </Button>
                            ) : (
                              <Button size="sm" variant="ghost" onClick={() => handleLifecycle(u._id, 'suspend')}>
                                <Lock className="h-3.5 w-3.5 text-amber-500" /> Suspend
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {meta.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border px-5 py-3.5 text-xs text-slate-500 dark:border-white/10">
              <span>
                Page {meta.page} of {meta.totalPages} ({meta.total} total)
              </span>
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
      )}

      <Drawer
        open={Boolean(detailData)}
        onClose={() => {
          setDetailData(null);
          setConfirmAnonymize(false);
        }}
        title={detailData?.user ? `User 360° — ${detailData.user.name}` : 'User Detail'}
        subtitle={detailData?.user?.email}
        width="max-w-2xl"
      >
        {detailData?.user && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-border bg-surface-canvas/70 p-4 dark:border-white/10 dark:bg-obsidian-950/70">
              <div className="flex items-center gap-3.5 min-w-0">
                <Avatar src={getAvatarUrl(detailData.user)} name={detailData.user.name} size="lg" />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-obsidian-900 dark:text-white truncate">{detailData.user.name}</p>
                    <StatusBadge status={detailData.user.accountStatus || 'active'} />
                  </div>
                  <p className="text-slate-500 truncate">{detailData.user.email}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-slate-400">
                    <span>{detailData.user.phone || 'No phone on file'}</span>
                    <span>•</span>
                    <span className={detailData.user.emailVerified ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-amber-600 dark:text-amber-400 font-medium'}>
                      {detailData.user.emailVerified ? 'Email Verified' : 'Unverified Email'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label className="cursor-pointer rounded-lg border border-surface-border bg-white px-3 py-1.5 font-semibold text-obsidian-800 hover:bg-surface-muted transition dark:border-white/15 dark:bg-obsidian-900 dark:text-white inline-flex items-center gap-1.5">
                  {uploadingAvatarId === detailData.user._id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 text-brand-cyan" />
                  )}
                  Update Avatar
                  <input
                    type="file"
                    className="hidden"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      handleAdminUploadAvatar(detailData.user._id, f);
                    }}
                  />
                </label>
                {getAvatarUrl(detailData.user) && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={uploadingAvatarId === detailData.user._id}
                    onClick={() => handleAdminDeleteAvatar(detailData.user._id)}
                    aria-label="Remove user avatar"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                  </Button>
                )}
              </div>
            </div>

            <form onSubmit={handleUpdateUser} className="space-y-4 rounded-xl border border-surface-border p-4 dark:border-white/10">
              {(() => {
                const isEditingSelf = isSelfTarget(detailData.user);
                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Identity &amp; Role Permissions
                      </p>
                      {isEditingSelf && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-brand-cyan/30 bg-brand-cyan/10 px-2 py-0.5 text-[10px] font-semibold text-brand-azure dark:text-brand-sky">
                          <Lock className="h-3 w-3" /> Own Account Protected
                        </span>
                      )}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Input label="Name *" required minLength={2} maxLength={120} value={editUserForm.name} onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })} />
                      <Select
                        label={
                          <span className="inline-flex items-center gap-1.5">
                            Role
                            {isEditingSelf && <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />}
                          </span>
                        }
                        disabled={isEditingSelf}
                        value={isEditingSelf ? detailData.user.role : editUserForm.role}
                        onChange={(e) => {
                          if (!isEditingSelf) setEditUserForm({ ...editUserForm, role: e.target.value });
                        }}
                      >
                        <option value="client">Client</option>
                        <option value="user">User</option>
                        <option value="delivery_lead">Delivery Lead</option>
                        <option value="recruiter">Recruiter</option>
                        <option value="specialist">Specialist</option>
                        <option value="admin">Admin</option>
                      </Select>
                      <Input label="Designation" value={editUserForm.designation} onChange={(e) => setEditUserForm({ ...editUserForm, designation: e.target.value })} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-surface-border dark:border-white/10">
                      <div className="flex flex-wrap items-center gap-2">
                        {isEditingSelf ? (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Role changes, deactivation, and deletion are disabled for your own admin session.
                          </span>
                        ) : (
                          <>
                            {!confirmAnonymize ? (
                              <Button type="button" size="sm" variant="danger" onClick={() => setConfirmAnonymize(true)}>
                                Anonymize Account
                              </Button>
                            ) : (
                              <div className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1">
                                <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-300">Confirm anonymize?</span>
                                <Button type="button" size="sm" variant="danger" onClick={() => handleDeleteUser(detailData.user._id)}>
                                  Yes, Anonymize
                                </Button>
                                <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmAnonymize(false)}>
                                  Cancel
                                </Button>
                              </div>
                            )}
                            {detailData.user.accountStatus === 'active' && (
                              <Button type="button" size="sm" variant="secondary" onClick={() => handleLifecycle(detailData.user._id, 'deactivate')}>
                                Deactivate
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                      <Button type="submit" size="sm" variant="primary">Save User</Button>
                    </div>
                  </>
                );
              })()}
            </form>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-surface-border bg-surface-canvas/70 p-3 dark:border-white/10 dark:bg-obsidian-950">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="uppercase font-mono text-[10px]">Inquiries</span>
                  <Inbox className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <p className="mt-1 font-display font-bold text-lg text-obsidian-900 dark:text-white tabular-nums">{detailData.associated?.inquiries?.length || 0}</p>
              </div>
              <div className="rounded-xl border border-surface-border bg-surface-canvas/70 p-3 dark:border-white/10 dark:bg-obsidian-950">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="uppercase font-mono text-[10px]">Projects</span>
                  <FolderKanban className="h-3.5 w-3.5 text-brand-cyan" />
                </div>
                <p className="mt-1 font-display font-bold text-lg text-obsidian-900 dark:text-white tabular-nums">{detailData.associated?.projects?.length || 0}</p>
              </div>
              <div className="rounded-xl border border-surface-border bg-surface-canvas/70 p-3 dark:border-white/10 dark:bg-obsidian-950">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="uppercase font-mono text-[10px]">Invoices</span>
                  <Receipt className="h-3.5 w-3.5 text-emerald-500" />
                </div>
                <p className="mt-1 font-display font-bold text-lg text-obsidian-900 dark:text-white tabular-nums">{detailData.associated?.invoices?.length || 0}</p>
              </div>
            </div>

            <div className="rounded-xl border border-surface-border p-3.5 dark:border-white/10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  User Inquiries ({detailData.associated?.inquiries?.length || 0})
                </p>
                <span className="text-[11px] text-slate-400">Convert each inquiry into a Client organisation</span>
              </div>
              {!(detailData.associated?.inquiries?.length > 0) ? (
                <p className="py-2 text-center text-[11px] text-slate-400">
                  No inquiries associated with this user yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {detailData.associated.inquiries.map((inq) => {
                    const isConverted = Boolean(inq.clientId);
                    return (
                      <div
                        key={inq._id}
                        className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-surface-border/70 bg-surface-canvas/60 px-3 py-2.5 dark:border-white/10 dark:bg-obsidian-950"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <CodeBadge code={inq.code || 'INQ'} />
                            <StatusBadge status={inq.status || 'new'} />
                            {isConverted && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300">
                                <CheckCircle2 className="h-3 w-3" /> Client Created
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {inq.companyName ? `${inq.companyName} • ` : ''}
                            {formatDateTime(inq.createdAt)}
                          </p>
                        </div>
                        <div className="shrink-0">
                          {isConverted ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              disabled
                              title="This inquiry has already been converted to a Client organisation"
                            >
                              <Building2 className="h-3.5 w-3.5" /> Converted
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="primary"
                              onClick={() => openConvertModal(inq)}
                            >
                              <Building2 className="h-3.5 w-3.5" /> Convert to Client
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {detailData.associated?.activities?.length > 0 && (
              <div className="rounded-xl border border-surface-border p-3.5 dark:border-white/10 space-y-2">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Recent User Activity</p>
                <div className="space-y-1.5">
                  {detailData.associated.activities.slice(0, 4).map((act) => (
                    <div key={act._id} className="flex items-center justify-between gap-2 rounded-lg bg-surface-canvas/60 px-2.5 py-1.5 text-[11px] text-slate-600 dark:bg-obsidian-950 dark:text-slate-300">
                      <span className="font-mono truncate">{act.action}</span>
                      <span className="text-slate-400 shrink-0">{formatDateTime(act.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <Modal
        open={Boolean(convertTargetInq)}
        onClose={() => !convertingInq && setConvertTargetInq(null)}
        title={convertTargetInq ? `Convert Inquiry ${convertTargetInq.code || ''} to Client` : 'Convert to Client'}
        subtitle="Creates a Client organisation and links this inquiry."
      >
        {convertTargetInq && (
          <form onSubmit={handleConvertInquiryToClient} className="space-y-3.5">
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
              <Button type="button" variant="secondary" disabled={convertingInq} onClick={() => setConvertTargetInq(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={convertingInq}>
                <Building2 className="h-4 w-4" /> Convert to Client
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Staff or Client User" subtitle="Sends a secure 48-hour onboarding link to set credentials.">
        <form onSubmit={handleInvite} className="space-y-3.5">
          <Input label="Full Name *" required minLength={2} maxLength={120} value={inviteForm.name} onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Email *" type="email" required value={inviteForm.email} onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })} />
            <PhoneInput label="Phone (Optional)" value={inviteForm.phone} onChange={(e) => setInviteForm({ ...inviteForm, phone: e.target.value })} />
          </div>
          <Select label="Role *" value={inviteForm.role} onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}>
            <option value="delivery_lead">Delivery Lead</option>
            <option value="recruiter">Recruiter</option>
            <option value="specialist">Specialist</option>
            <option value="client">Client Organisation User</option>
            <option value="user">Standard User</option>
            <option value="admin">Admin</option>
          </Select>
          {inviteForm.role === 'client' && (
            <Select label="Client Organisation *" required value={inviteForm.clientId} onChange={(e) => setInviteForm({ ...inviteForm, clientId: e.target.value })}>
              <option value="">Select client organisation</option>
              {clients.map((c) => (
                <option key={c._id} value={c._id}>{c.code} — {c.companyName}</option>
              ))}
            </Select>
          )}
          <Button type="submit" variant="primary" className="w-full">
            <UserPlus className="h-4 w-4" /> Send 48h Invite
          </Button>
        </form>
      </Modal>

      <Modal open={broadcastOpen} onClose={() => setBroadcastOpen(false)} title="Broadcast Notification" subtitle="Dispatch an in-app announcement (and optional email) by role or client.">
        <form onSubmit={handleBroadcast} className="space-y-3.5">
          <Select label="Target Audience" value={broadcastForm.targetMode} onChange={(e) => setBroadcastForm({ ...broadcastForm, targetMode: e.target.value })}>
            <option value="role">By Platform Role</option>
            <option value="client">Specific Client Organisation</option>
          </Select>
          {broadcastForm.targetMode === 'client' ? (
            <Select label="Client Organisation *" required value={broadcastForm.clientId} onChange={(e) => setBroadcastForm({ ...broadcastForm, clientId: e.target.value })}>
              <option value="">Select client organisation</option>
              {clients.map((c) => (
                <option key={c._id} value={c._id}>{c.code} — {c.companyName}</option>
              ))}
            </Select>
          ) : (
            <Select label="Target Role *" value={broadcastForm.role} onChange={(e) => setBroadcastForm({ ...broadcastForm, role: e.target.value })}>
              <option value="client">All Clients</option>
              <option value="delivery_lead">Delivery Leads</option>
              <option value="recruiter">Recruiters</option>
              <option value="specialist">Specialists</option>
              <option value="user">Standard Users</option>
              <option value="admin">Admins</option>
            </Select>
          )}
          <Input label="Title *" required minLength={2} maxLength={150} value={broadcastForm.title} onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })} />
          <Textarea label="Message *" required minLength={2} maxLength={2000} value={broadcastForm.message} onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })} />
          <Input label="Deep Link" value={broadcastForm.link} onChange={(e) => setBroadcastForm({ ...broadcastForm, link: e.target.value })} />
          <label className="flex items-center gap-2 rounded-lg border border-surface-border bg-surface-canvas px-3 py-2 text-xs text-slate-600 dark:border-white/10 dark:bg-obsidian-950 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={broadcastForm.sendEmail} onChange={(e) => setBroadcastForm({ ...broadcastForm, sendEmail: e.target.checked })} />
            Also dispatch transactional email notifications
          </label>
          <Button type="submit" variant="primary" className="w-full">
            <Megaphone className="h-4 w-4" /> Dispatch Notification
          </Button>
        </form>
      </Modal>
    </div>
  );
}

export function AdminSettingsPage() {
  const toast = useToast();
  const baseId = useId();
  const tabRefs = useRef({});
  const [tab, setTab] = useState('settings');
  const [content, setContent] = useState({
    headline: '',
    subheadline: '',
    ctaText: '',
    ctaLink: '/contact',
    announcementBanner: '',
    bannerAsset: null,
  });
  const [aboutCms, setAboutCms] = useState({
    purpose: '',
    approach: '',
    vision: '',
    mission: '',
    objectivesText: '',
    imageAsset: null,
  });
  const [socialLinks, setSocialLinks] = useState({ linkedin: '', instagram: '', facebook: '', x: '', youtube: '' });
  const [faqs, setFaqs] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [portfolio, setPortfolio] = useState([]);

  const [newFaq, setNewFaq] = useState({ question: '', answer: '', category: 'general', isPublished: true });
  const [newTestimonial, setNewTestimonial] = useState({ authorName: '', roleOrCompany: '', quote: '', rating: 5, isPublished: true });
  const [newPortfolio, setNewPortfolio] = useState({
    title: '',
    vertical: 'it',
    clientSegment: 'startup_sme',
    summary: '',
    outcomesText: '',
    isPublished: true,
  });

  const [settings, setSettings] = useState({
    companyName: '',
    tagline: '',
    profileStatus: '',
    founderName: '',
    partnerStatusNote: '',
    siteTitle: '',
    metaDescription: '',
    canonicalBaseUrl: '',
    contactEmail: '',
    contactPhone: '',
    inquiryOnlyMode: true,
    disclaimerGeneral: '',
    disclaimerHr: '',
    disclaimerMarketing: '',
    disclaimerEcommerce: '',
  });
  const [savingCms, setSavingCms] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const hydrateCms = (wc) => {
    if (!wc) return;
    if (wc.hero) {
      setContent({
        headline: wc.hero.headline || '',
        subheadline: wc.hero.subheadline || '',
        ctaText: wc.hero.ctaText || 'Start a Conversation',
        ctaLink: wc.hero.ctaLink || '/contact',
        announcementBanner: wc.hero.announcementBanner || '',
        bannerAsset: wc.hero.bannerImage || null,
      });
    }
    if (wc.about) {
      setAboutCms({
        purpose: wc.about.purpose || '',
        approach: wc.about.approach || '',
        vision: wc.about.vision || '',
        mission: wc.about.mission || '',
        objectivesText: (wc.about.objectives || []).join('\n'),
        imageAsset: wc.about.image || null,
      });
    }
    if (wc.socialLinks) {
      setSocialLinks({
        linkedin: wc.socialLinks.linkedin || '',
        instagram: wc.socialLinks.instagram || '',
        facebook: wc.socialLinks.facebook || '',
        x: wc.socialLinks.x || '',
        youtube: wc.socialLinks.youtube || '',
      });
    }
    setFaqs(wc.faqs || []);
    setTestimonials(wc.testimonials || []);
    setPortfolio(wc.portfolio || []);
  };

  const loadAll = () => {
    setRefreshing(true);
    Promise.all([adminApi.getContent(), adminApi.getSettings()])
      .then(([cmsRes, setRes]) => {
        hydrateCms(cmsRes.data?.websiteContent);
        const s = setRes.data?.settings;
        if (s) {
          setSettings({
            companyName: s.companyName || '',
            tagline: s.tagline || '',
            profileStatus: s.profileStatus || '',
            founderName: s.founderName || '',
            partnerStatusNote: s.partnerStatusNote || '',
            siteTitle: s.seo?.siteTitle || '',
            metaDescription: s.seo?.metaDescription || '',
            canonicalBaseUrl: s.seo?.canonicalBaseUrl || '',
            contactEmail: s.publicContact?.email || '',
            contactPhone: s.publicContact?.phone || '',
            inquiryOnlyMode: s.publicContact?.inquiryOnlyMode ?? true,
            disclaimerGeneral: s.disclaimers?.general || '',
            disclaimerHr: s.disclaimers?.hr || '',
            disclaimerMarketing: s.disclaimers?.marketing || '',
            disclaimerEcommerce: s.disclaimers?.ecommerce || '',
          });
        }
      })
      .catch((err) => toast.error('Failed to load settings', extractApiError(err)))
      .finally(() => setRefreshing(false));
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const onRefresh = () => loadAll();
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const min2Checks = [
      ['Company Name', settings.companyName],
      ['Tagline', settings.tagline],
      ['Profile Status', settings.profileStatus],
      ['Founder Name', settings.founderName],
    ];
    for (const [label, val] of min2Checks) {
      if (String(val || '').trim().length < 2) {
        toast.error(`Invalid ${label}`, `${label} must be at least 2 characters.`);
        return;
      }
    }
    const cleanEmail = String(settings.contactEmail || '').trim();
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      toast.error('Invalid Public Contact Email', 'Enter a valid email address or leave it empty.');
      return;
    }
    const cleanCanonical = String(settings.canonicalBaseUrl || '').trim();
    if (cleanCanonical && !isSafeHttpUrl(cleanCanonical)) {
      toast.error('Invalid Canonical URL', 'Enter a valid HTTPS URL.');
      return;
    }
    const phoneCheck = validatePhoneNumber(settings.contactPhone, { required: false });
    if (!phoneCheck.valid) {
      toast.error('Invalid Public Contact Phone', phoneCheck.error);
      return;
    }
    setSavingSettings(true);
    try {
      await adminApi.updateSettings({
        companyName: settings.companyName.trim(),
        tagline: settings.tagline.trim(),
        profileStatus: settings.profileStatus.trim(),
        founderName: settings.founderName.trim(),
        partnerStatusNote: settings.partnerStatusNote.trim(),
        publicContact: {
          email: cleanEmail || null,
          phone: phoneCheck.normalized || null,
          inquiryOnlyMode: Boolean(settings.inquiryOnlyMode),
        },
        disclaimers: {
          general: settings.disclaimerGeneral.trim(),
          hr: settings.disclaimerHr.trim(),
          marketing: settings.disclaimerMarketing.trim(),
          ecommerce: settings.disclaimerEcommerce.trim(),
        },
        seo: {
          siteTitle: settings.siteTitle.trim(),
          metaDescription: settings.metaDescription.trim(),
          canonicalBaseUrl: cleanCanonical || undefined,
        },
      });
      toast.success('Global settings saved');
    } catch (err) {
      toast.error('Settings update failed', extractApiError(err));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveCms = async (e) => {
    e.preventDefault();
    const cleanSocials = {
      linkedin: String(socialLinks.linkedin || '').trim(),
      instagram: String(socialLinks.instagram || '').trim(),
      facebook: String(socialLinks.facebook || '').trim(),
      x: String(socialLinks.x || '').trim(),
      youtube: String(socialLinks.youtube || '').trim(),
    };
    for (const [network, url] of Object.entries(cleanSocials)) {
      if (url && !isSafeHttpUrl(url)) {
        toast.error('Invalid Social URL', `Use a valid https:// or http:// URL for ${network}.`);
        return;
      }
    }
    setSavingCms(true);
    try {
      const res = await adminApi.updateContent({
        hero: {
          headline: content.headline.trim(),
          subheadline: content.subheadline.trim(),
          ctaText: content.ctaText.trim(),
          ctaLink: content.ctaLink.trim(),
          announcementBanner: content.announcementBanner.trim(),
        },
        about: {
          purpose: aboutCms.purpose.trim(),
          approach: aboutCms.approach.trim(),
          vision: aboutCms.vision.trim(),
          mission: aboutCms.mission.trim(),
          objectives: aboutCms.objectivesText.split('\n').map((l) => l.trim()).filter(Boolean),
        },
        socialLinks: cleanSocials,
      });
      hydrateCms(res.data?.websiteContent);
      window.dispatchEvent(new CustomEvent('lch:social-updated'));
      toast.success('Website Hero, About & Social updated');
    } catch (err) {
      toast.error('Save failed', extractApiError(err));
    } finally {
      setSavingCms(false);
    }
  };

  const persistCmsArrays = async (patch, message = 'CMS updated') => {
    try {
      const res = await adminApi.updateContent(patch);
      hydrateCms(res.data?.websiteContent);
      toast.success(message);
      return true;
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
      return false;
    }
  };

  const handleMediaUpload = async (file, section, itemId, mode = 'replace') => {
    if (!file) return;
    const check = await validateUploadFile(file, 'image');
    if (!check.valid) {
      toast.error('Invalid image', check.error);
      return;
    }
    try {
      const res = await adminApi.uploadContentMedia(file, section, itemId, mode);
      hydrateCms(res.data?.websiteContent);
      toast.success(`${section} image uploaded to ImageKit`);
    } catch (err) {
      toast.error('Image upload failed', extractApiError(err));
    }
  };

  const cmsTabs = [
    { key: 'settings', label: 'Company, SEO & Disclaimers', icon: SlidersHorizontal },
    { key: 'content', label: 'Hero, About & Social', icon: Globe },
    { key: 'collections', label: `FAQs, Portfolio & Testimonials (${faqs.length + portfolio.length + testimonials.length})`, icon: FileText },
  ];

  const selectTab = (key, focus = false) => {
    setTab(key);
    const el = tabRefs.current[key];
    if (el) {
      if (focus) el.focus();
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  const handleTabKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % cmsTabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + cmsTabs.length) % cmsTabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = cmsTabs.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      selectTab(cmsTabs[nextIdx].key, true);
    }
  };

  const objectiveLinesCount = aboutCms.objectivesText.split('\n').map((l) => l.trim()).filter(Boolean).length;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="ADMIN CMS & SETTINGS"
        title="Site Settings & Public Content"
        description="Manage global company settings, disclaimers, SEO metadata, hero/about copy, FAQs, portfolio, and testimonials."
        actions={
          <Button variant="secondary" size="sm" onClick={loadAll} disabled={refreshing}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        }
      />

      <div
        role="tablist"
        aria-label="Site settings and public content sections"
        className="flex flex-nowrap items-center gap-1 overflow-x-auto scrollbar-none border-b border-surface-border dark:border-white/10"
      >
        {cmsTabs.map((t, idx) => {
          const Icon = t.icon;
          const isSelected = tab === t.key;
          return (
            <button
              key={t.key}
              ref={(el) => {
                tabRefs.current[t.key] = el;
              }}
              id={`${baseId}-tab-${t.key}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectTab(t.key)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`relative flex-none inline-flex items-center gap-2 whitespace-nowrap px-4 py-3 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/60 ${
                isSelected
                  ? 'text-brand-navy dark:text-brand-sky'
                  : 'text-slate-500 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="adminCmsTabUnderline"
                  transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-brand-navy dark:bg-brand-cyan"
                  aria-hidden="true"
                />
              )}
              <Icon className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-brand-cyan' : ''}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
      {tab === 'settings' && (
        <motion.div
          key="settings"
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-settings`}
          tabIndex={0}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
        >
          <form onSubmit={handleSaveSettings} className="space-y-6">
            <Card className="p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-surface-border pb-3 dark:border-white/10">
                <div>
                  <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">Brand Identity &amp; Leadership</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Core company metadata displayed across public headers, footers, and workspace pages.</p>
                </div>
                <Building2 className="h-4 w-4 text-brand-cyan shrink-0" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Input label="Company Name *" required value={settings.companyName} onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} />
                <Input label="Tagline *" required value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
                <Input label="Primary Leadership Contact *" required value={settings.founderName} onChange={(e) => setSettings({ ...settings, founderName: e.target.value })} />
                <Input label="Profile Status *" required value={settings.profileStatus} onChange={(e) => setSettings({ ...settings, profileStatus: e.target.value })} />
                <div className="sm:col-span-2">
                  <Input label="Partner Model Note" value={settings.partnerStatusNote} onChange={(e) => setSettings({ ...settings, partnerStatusNote: e.target.value })} />
                </div>
              </div>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-surface-border pb-3 dark:border-white/10">
                  <div>
                    <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">Public Contact &amp; Availability</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Direct contact endpoints and inquiry intake mode.</p>
                  </div>
                  <Mail className="h-4 w-4 text-brand-cyan shrink-0" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Public Contact Email" type="email" value={settings.contactEmail} onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })} />
                  <PhoneInput label="Public Contact Phone" value={settings.contactPhone} onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })} />
                </div>
                <label className="flex items-start gap-2.5 rounded-xl border border-surface-border bg-surface-canvas/70 p-3.5 text-xs text-slate-700 dark:border-white/10 dark:bg-obsidian-950/70 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={Boolean(settings.inquiryOnlyMode)}
                    onChange={(e) => setSettings({ ...settings, inquiryOnlyMode: e.target.checked })}
                  />
                  <span>
                    <strong className="block font-semibold text-obsidian-900 dark:text-white">Inquiry-only public mode</strong>
                    <span className="text-slate-500 dark:text-slate-400">Routes public visitors through structured consultation intake before workspace onboarding.</span>
                  </span>
                </label>
              </Card>

              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-surface-border pb-3 dark:border-white/10">
                  <div>
                    <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">SEO &amp; Search Metadata</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Canonical domain and search snippet defaults.</p>
                  </div>
                  <Globe className="h-4 w-4 text-brand-cyan shrink-0" />
                </div>
                <Input label="SEO Site Title" value={settings.siteTitle} onChange={(e) => setSettings({ ...settings, siteTitle: e.target.value })} />
                <Input label="Canonical Base URL" placeholder="https://example.com" value={settings.canonicalBaseUrl} onChange={(e) => setSettings({ ...settings, canonicalBaseUrl: e.target.value })} />
                <div>
                  <Textarea label="SEO Meta Description" rows={3} value={settings.metaDescription} onChange={(e) => setSettings({ ...settings, metaDescription: e.target.value })} />
                  <p className="mt-1 text-right font-mono text-[10px] text-slate-400">
                    {settings.metaDescription.length} chars {settings.metaDescription.length > 160 ? '(recommended ≤ 160)' : ''}
                  </p>
                </div>
              </Card>
            </div>

            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-surface-border pb-3 dark:border-white/10">
                <div>
                  <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">Service Vertical Disclaimers</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Transparent scope and compliance notices shown on public and client pages.</p>
                </div>
                <Shield className="h-4 w-4 text-brand-cyan shrink-0" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Textarea label="General Disclaimer" rows={2} value={settings.disclaimerGeneral} onChange={(e) => setSettings({ ...settings, disclaimerGeneral: e.target.value })} />
                <Textarea label="HR Disclaimer" rows={2} value={settings.disclaimerHr} onChange={(e) => setSettings({ ...settings, disclaimerHr: e.target.value })} />
                <Textarea label="Marketing Disclaimer" rows={2} value={settings.disclaimerMarketing} onChange={(e) => setSettings({ ...settings, disclaimerMarketing: e.target.value })} />
                <Textarea label="E-Commerce Disclaimer" rows={2} value={settings.disclaimerEcommerce} onChange={(e) => setSettings({ ...settings, disclaimerEcommerce: e.target.value })} />
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-surface-border pt-4 dark:border-white/10">
                <Button type="submit" variant="primary" loading={savingSettings}>
                  <CheckCircle2 className="h-4 w-4" /> Save Global Settings
                </Button>
              </div>
            </Card>
          </form>
        </motion.div>
      )}

      {tab === 'content' && (
        <motion.div
          key="content"
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-content`}
          tabIndex={0}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
        >
          <form onSubmit={handleSaveCms} className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-surface-border pb-3 dark:border-white/10">
                  <div>
                    <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">Hero &amp; Social Channels</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Primary landing banner copy, CTA button, and social links.</p>
                  </div>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface-canvas px-3 py-1.5 text-xs font-semibold hover:bg-surface-muted transition dark:border-white/15 dark:bg-obsidian-800 dark:text-white">
                    <Upload className="h-3.5 w-3.5 text-brand-cyan" /> Hero Banner
                    <input type="file" className="hidden" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; handleMediaUpload(f, 'hero'); }} />
                  </label>
                </div>
                {isRenderableMedia(content.bannerAsset) ? (
                  <img src={content.bannerAsset.url} alt="Hero banner" className="h-32 w-full rounded-xl object-cover border border-surface-border dark:border-white/10" />
                ) : (
                  <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-surface-border bg-surface-canvas/60 text-xs text-slate-400 dark:border-white/10 dark:bg-obsidian-950/50">
                    <Image className="mr-2 h-4 w-4" /> Hero background video active (optional fallback banner image)
                  </div>
                )}
                <Input label="Hero Headline" value={content.headline} onChange={(e) => setContent({ ...content, headline: e.target.value })} />
                <Textarea label="Hero Subheadline" rows={3} value={content.subheadline} onChange={(e) => setContent({ ...content, subheadline: e.target.value })} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Primary CTA Text" value={content.ctaText} onChange={(e) => setContent({ ...content, ctaText: e.target.value })} />
                  <Input label="Primary CTA Link" value={content.ctaLink} onChange={(e) => setContent({ ...content, ctaLink: e.target.value })} />
                </div>
                <Input label="Announcement Eyebrow" value={content.announcementBanner} onChange={(e) => setContent({ ...content, announcementBanner: e.target.value })} />
                <div className="border-t border-surface-border pt-4 dark:border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Official Social Links</p>
                    <Link
                      to="/app/admin/social-media"
                      className="text-xs font-semibold text-brand-azure hover:underline dark:text-brand-sky"
                    >
                      Manage Order, Handles &amp; Enable/Disable →
                    </Link>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input label="LinkedIn URL" value={socialLinks.linkedin} onChange={(e) => setSocialLinks({ ...socialLinks, linkedin: e.target.value })} />
                    <Input label="Instagram URL" value={socialLinks.instagram} onChange={(e) => setSocialLinks({ ...socialLinks, instagram: e.target.value })} />
                    <Input label="Facebook URL" value={socialLinks.facebook} onChange={(e) => setSocialLinks({ ...socialLinks, facebook: e.target.value })} />
                    <Input label="X (Twitter) URL" value={socialLinks.x} onChange={(e) => setSocialLinks({ ...socialLinks, x: e.target.value })} />
                    <div className="sm:col-span-2">
                      <Input label="YouTube URL" value={socialLinks.youtube} onChange={(e) => setSocialLinks({ ...socialLinks, youtube: e.target.value })} />
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-surface-border pb-3 dark:border-white/10">
                  <div>
                    <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">About, Vision &amp; Mission</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Corporate narrative displayed on About &amp; Workspace Overview.</p>
                  </div>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-surface-canvas px-3 py-1.5 text-xs font-semibold hover:bg-surface-muted transition dark:border-white/15 dark:bg-obsidian-800 dark:text-white">
                    <Upload className="h-3.5 w-3.5 text-brand-cyan" /> About Image
                    <input type="file" className="hidden" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; handleMediaUpload(f, 'about'); }} />
                  </label>
                </div>
                {isRenderableMedia(aboutCms.imageAsset) ? (
                  <img src={aboutCms.imageAsset.url} alt="About section" className="h-32 w-full rounded-xl object-cover border border-surface-border dark:border-white/10" />
                ) : (
                  <div className="flex h-20 items-center justify-center rounded-xl border border-dashed border-surface-border bg-surface-canvas/60 text-xs text-slate-400 dark:border-white/10 dark:bg-obsidian-950/50">
                    <Image className="mr-2 h-4 w-4" /> No About section image uploaded
                  </div>
                )}
                <Textarea label="Purpose" rows={2} value={aboutCms.purpose} onChange={(e) => setAboutCms({ ...aboutCms, purpose: e.target.value })} />
                <Textarea label="Approach" rows={2} value={aboutCms.approach} onChange={(e) => setAboutCms({ ...aboutCms, approach: e.target.value })} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Textarea label="Vision" rows={3} value={aboutCms.vision} onChange={(e) => setAboutCms({ ...aboutCms, vision: e.target.value })} />
                  <Textarea label="Mission" rows={3} value={aboutCms.mission} onChange={(e) => setAboutCms({ ...aboutCms, mission: e.target.value })} />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-obsidian-700 dark:text-slate-300">Strategic Objectives (one per line)</span>
                    <span className="font-mono text-[10px] text-slate-400">{objectiveLinesCount} items</span>
                  </div>
                  <Textarea rows={4} value={aboutCms.objectivesText} onChange={(e) => setAboutCms({ ...aboutCms, objectivesText: e.target.value })} />
                </div>
              </Card>
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={savingCms}>
                <CheckCircle2 className="h-4 w-4" /> Save Hero, About &amp; Social Content
              </Button>
            </div>
          </form>
        </motion.div>
      )}

      {tab === 'collections' && (
        <motion.div
          key="collections"
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-collections`}
          tabIndex={0}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="space-y-6"
        >
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-surface-border pb-3 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-brand-cyan" />
                    <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">FAQs</h3>
                  </div>
                  <CodeBadge code={`${faqs.length}`} />
                </div>
                <Input label="Question *" value={newFaq.question} onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })} />
                <Textarea label="Answer *" rows={2} value={newFaq.answer} onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })} />
                <Button
                  size="sm"
                  variant="primary"
                  className="w-full"
                  onClick={async () => {
                    const q = newFaq.question.trim();
                    const a = newFaq.answer.trim();
                    if (q.length < 3 || a.length < 3) {
                      toast.error('Invalid FAQ', 'Question and answer must be at least 3 characters.');
                      return;
                    }
                    const ok = await persistCmsArrays(
                      { faqs: [...faqs, { ...newFaq, question: q, answer: a, displayOrder: faqs.length }] },
                      'FAQ added'
                    );
                    if (ok) {
                      setNewFaq({ question: '', answer: '', category: 'general', isPublished: true });
                    }
                  }}
                >
                  <Plus className="h-3.5 w-3.5" /> Add FAQ
                </Button>
              </div>
              <div className="space-y-2 pt-2 border-t border-surface-border dark:border-white/10 max-h-56 overflow-y-auto">
                {faqs.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">No FAQs published yet.</p>
                ) : (
                  faqs.map((f, idx) => (
                    <div key={f._id || idx} className="flex items-start justify-between gap-2 rounded-xl border border-surface-border bg-surface-canvas/50 p-2.5 text-xs dark:border-white/10 dark:bg-obsidian-950/60">
                      <div className="min-w-0">
                        <p className="font-semibold text-obsidian-900 dark:text-white truncate">{f.question}</p>
                        <p className="text-slate-500 line-clamp-1">{f.answer}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => persistCmsArrays({ faqs: faqs.filter((_, i) => i !== idx) }, 'FAQ removed')}
                        className="rounded p-1 text-rose-500 hover:bg-rose-500/10 shrink-0"
                        aria-label={`Remove FAQ ${f.question}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-surface-border pb-3 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-brand-cyan" />
                    <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">Portfolio Highlights</h3>
                  </div>
                  <CodeBadge code={`${portfolio.length}`} />
                </div>
                <Input label="Title *" value={newPortfolio.title} onChange={(e) => setNewPortfolio({ ...newPortfolio, title: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <Select label="Vertical" value={newPortfolio.vertical} onChange={(e) => setNewPortfolio({ ...newPortfolio, vertical: e.target.value })}>
                    {Object.values(VERTICALS).map((v) => <option key={v.key} value={v.key}>{v.shortLabel}</option>)}
                  </Select>
                  <Select label="Segment" value={newPortfolio.clientSegment} onChange={(e) => setNewPortfolio({ ...newPortfolio, clientSegment: e.target.value })}>
                    {SEGMENTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </Select>
                </div>
                <Textarea label="Summary *" rows={2} value={newPortfolio.summary} onChange={(e) => setNewPortfolio({ ...newPortfolio, summary: e.target.value })} />
                <Input label="Outcomes (comma-separated)" value={newPortfolio.outcomesText} onChange={(e) => setNewPortfolio({ ...newPortfolio, outcomesText: e.target.value })} />
                <Button
                  size="sm"
                  variant="primary"
                  className="w-full"
                  onClick={async () => {
                    const title = newPortfolio.title.trim();
                    const summary = newPortfolio.summary.trim();
                    if (title.length < 2 || summary.length < 5) {
                      toast.error('Invalid case study', 'Title (min 2) and summary (min 5) are required.');
                      return;
                    }
                    const entry = {
                      title,
                      vertical: newPortfolio.vertical,
                      clientSegment: newPortfolio.clientSegment,
                      summary,
                      outcomes: newPortfolio.outcomesText.split(',').map((s) => s.trim()).filter(Boolean),
                      isPublished: true,
                    };
                    const ok = await persistCmsArrays({ portfolio: [...portfolio, entry] }, 'Portfolio item added');
                    if (ok) {
                      setNewPortfolio({ title: '', vertical: 'it', clientSegment: 'startup_sme', summary: '', outcomesText: '', isPublished: true });
                    }
                  }}
                >
                  <Plus className="h-3.5 w-3.5" /> Add Case Study
                </Button>
              </div>
              <div className="space-y-2 pt-2 border-t border-surface-border dark:border-white/10 max-h-56 overflow-y-auto">
                {portfolio.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">No case studies added yet.</p>
                ) : (
                  portfolio.map((p, idx) => (
                    <div key={p._id || idx} className="flex items-center justify-between gap-2 rounded-xl border border-surface-border bg-surface-canvas/50 p-2.5 text-xs dark:border-white/10 dark:bg-obsidian-950/60">
                      <div className="min-w-0">
                        <p className="font-semibold text-obsidian-900 dark:text-white truncate">{p.title}</p>
                        <p className="text-[11px] text-slate-400">{p.isPublished ? 'Published' : 'Draft'}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {p._id && (
                          <label className="cursor-pointer rounded-lg border border-surface-border bg-white px-2 py-0.5 text-[11px] font-medium hover:bg-surface-muted dark:border-white/15 dark:bg-obsidian-900">
                            Img
                            <input type="file" className="hidden" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; handleMediaUpload(f, 'portfolio', p._id, 'thumbnail'); }} />
                          </label>
                        )}
                        <button
                          type="button"
                          onClick={() => persistCmsArrays({ portfolio: portfolio.filter((_, i) => i !== idx) }, 'Portfolio item removed')}
                          className="rounded p-1 text-rose-500 hover:bg-rose-500/10"
                          aria-label={`Remove portfolio item ${p.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-surface-border pb-3 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <Quote className="h-4 w-4 text-brand-cyan" />
                    <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">Testimonials</h3>
                  </div>
                  <CodeBadge code={`${testimonials.length}`} />
                </div>
                <Input label="Author Name *" value={newTestimonial.authorName} onChange={(e) => setNewTestimonial({ ...newTestimonial, authorName: e.target.value })} />
                <Input label="Role / Company" value={newTestimonial.roleOrCompany} onChange={(e) => setNewTestimonial({ ...newTestimonial, roleOrCompany: e.target.value })} />
                <Textarea label="Quote *" rows={2} value={newTestimonial.quote} onChange={(e) => setNewTestimonial({ ...newTestimonial, quote: e.target.value })} />
                <Button
                  size="sm"
                  variant="primary"
                  className="w-full"
                  onClick={async () => {
                    const authorName = newTestimonial.authorName.trim();
                    const quote = newTestimonial.quote.trim();
                    if (authorName.length < 2 || quote.length < 5) {
                      toast.error('Invalid testimonial', 'Author name (min 2) and quote (min 5) are required.');
                      return;
                    }
                    const ok = await persistCmsArrays(
                      {
                        testimonials: [
                          ...testimonials,
                          {
                            ...newTestimonial,
                            authorName,
                            roleOrCompany: newTestimonial.roleOrCompany.trim(),
                            quote,
                          },
                        ],
                      },
                      'Testimonial added'
                    );
                    if (ok) {
                      setNewTestimonial({ authorName: '', roleOrCompany: '', quote: '', rating: 5, isPublished: true });
                    }
                  }}
                >
                  <Plus className="h-3.5 w-3.5" /> Add Testimonial
                </Button>
              </div>
              <div className="space-y-2 pt-2 border-t border-surface-border dark:border-white/10 max-h-56 overflow-y-auto">
                {testimonials.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">No testimonials added yet.</p>
                ) : (
                  testimonials.map((t, idx) => (
                    <div key={t._id || idx} className="flex items-center justify-between gap-2 rounded-xl border border-surface-border bg-surface-canvas/50 p-2.5 text-xs dark:border-white/10 dark:bg-obsidian-950/60">
                      <div className="min-w-0">
                        <p className="font-semibold text-obsidian-900 dark:text-white truncate">{t.authorName}</p>
                        <p className="text-[11px] text-slate-500 truncate">{t.roleOrCompany || t.quote}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {t._id && (
                          <label className="cursor-pointer rounded-lg border border-surface-border bg-white px-2 py-0.5 text-[11px] font-medium hover:bg-surface-muted dark:border-white/15 dark:bg-obsidian-900">
                            Avatar
                            <input type="file" className="hidden" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; handleMediaUpload(f, 'testimonial', t._id, 'replace'); }} />
                          </label>
                        )}
                        <button
                          type="button"
                          onClick={() => persistCmsArrays({ testimonials: testimonials.filter((_, i) => i !== idx) }, 'Testimonial removed')}
                          className="rounded p-1 text-rose-500 hover:bg-rose-500/10"
                          aria-label={`Remove testimonial by ${t.authorName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}

const AUDIT_ENTITY_STYLES = {
  User: 'bg-sky-500/10 text-sky-600 border-sky-500/20 dark:text-sky-300',
  Client: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-300',
  Inquiry: 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-300',
  Proposal: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20 dark:text-indigo-300',
  Project: 'bg-brand-cyan/10 text-brand-azure border-brand-cyan/25 dark:text-brand-sky',
  Invoice: 'bg-violet-500/10 text-violet-600 border-violet-500/20 dark:text-violet-300',
  Service: 'bg-teal-500/10 text-teal-600 border-teal-500/20 dark:text-teal-300',
  SiteSetting: 'bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-300',
};

const AUDIT_ENTITIES = ['', 'User', 'Client', 'Inquiry', 'Proposal', 'Project', 'Invoice', 'Service', 'SiteSetting'];

export function AdminAuditLogsPage() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0, hasNext: false, hasPrev: false });
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLogs = () => {
    setLoading(true);
    const params = { page, limit: 25 };
    if (entityType) params.entityType = entityType;

    adminApi
      .auditLogs(params)
      .then((res) => {
        const list = res.data?.logs ?? res.data;
        setLogs(Array.isArray(list) ? list : []);
        if (res.meta) setMeta(res.meta);
      })
      .catch((err) => toast.error('Failed to load audit logs', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLogs();
  }, [page, entityType]);

  useEffect(() => {
    const onRefresh = () => loadLogs();
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, [page, entityType]);

  const trimmedQuery = query.trim().toLowerCase();
  const visibleLogs = trimmedQuery
    ? logs.filter((l) =>
        [l.summary, l.action, l.entityType, l.actor?.name, l.actor?.email, l.actor?.role]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(trimmedQuery))
      )
    : logs;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="SECURITY & COMPLIANCE"
        title="Audit Logs"
        description="Immutable trail of administrative, billing, and delivery actions across the platform."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={loadLogs} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
          </div>
        }
      />

      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter loaded events by actor, action, or summary…"
              aria-label="Filter loaded audit events"
              className="w-full rounded-xl border border-surface-border bg-surface-canvas pl-9 pr-3 py-2 text-sm transition focus:outline-none focus:ring-2 focus:ring-brand-cyan/50 dark:bg-obsidian-950 dark:border-white/15 dark:text-white placeholder:text-slate-400"
            />
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            Showing {visibleLogs.length} of {meta.total ?? logs.length} events
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {AUDIT_ENTITIES.map((ent) => {
            const active = entityType === ent;
            return (
              <button
                key={ent || 'all'}
                type="button"
                onClick={() => {
                  setEntityType(ent);
                  setPage(1);
                }}
                className={`relative rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'text-white dark:text-obsidian-950'
                    : 'border border-surface-border bg-white text-slate-600 hover:bg-surface-muted dark:border-white/10 dark:bg-obsidian-950 dark:text-slate-300 dark:hover:bg-white/5'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="auditEntityFilter"
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                    className="absolute inset-0 rounded-lg bg-brand-navy dark:bg-brand-cyan pointer-events-none"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{ent || 'All Entities'}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : (
        <Card className="overflow-hidden">
          {visibleLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 px-6 text-center">
              <ShieldAlert className="h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">No audit logs match your criteria</p>
              <p className="text-xs text-slate-400">Try clearing the filter or switching entity type.</p>
            </div>
          ) : (
            <div className="divide-y divide-surface-border dark:divide-white/10">
              {visibleLogs.map((l) => {
                const badgeCls =
                  AUDIT_ENTITY_STYLES[l.entityType] ||
                  'bg-slate-100 text-slate-600 border-slate-200 dark:bg-obsidian-800 dark:text-slate-300 dark:border-white/10';
                return (
                  <div key={l._id} className="flex items-start gap-3.5 p-4 hover:bg-surface-canvas/70 dark:hover:bg-white/5 transition">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-cyan/25 bg-brand-cyan/10 text-brand-cyan">
                      <ShieldAlert className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <p className="text-sm font-semibold text-obsidian-900 dark:text-white">
                            {l.summary || l.action}
                          </p>
                          {l.entityType && (
                            <span className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${badgeCls}`}>
                              {l.entityType}
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[11px] text-slate-400 shrink-0">
                          {formatDateTime(l.createdAt)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        {l.actor?.name ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Avatar name={l.actor.name} size="xs" rounded="rounded-md" />
                            <span className="font-medium text-obsidian-800 dark:text-slate-200">{l.actor.name}</span>
                            {(l.actor.email || l.actor.role) && (
                              <span className="font-mono text-[11px] text-slate-400">({l.actor.email || l.actor.role})</span>
                            )}
                          </span>
                        ) : (
                          <span className="font-mono text-[11px] text-slate-400">System Event</span>
                        )}
                        {l.action && l.summary && (
                          <CodeBadge code={l.action} />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {meta.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border px-5 py-3.5 text-xs text-slate-500 dark:border-white/10">
              <span>Page {meta.page} of {meta.totalPages} ({meta.total} events)</span>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={!meta.hasPrev} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Button>
                <Button size="sm" variant="secondary" disabled={!meta.hasNext} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

export function NotificationsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    notificationsApi
      .list()
      .then((res) => {
        const list = res.data?.notifications ?? res.data?.items ?? res.data;
        setItems(Array.isArray(list) ? list : []);
      })
      .catch((err) => toast.error('Failed to load notifications', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markSingle = async (id) => {
    try {
      await notificationsApi.markRead(id);
      window.dispatchEvent(new Event('lch:notifications-updated'));
      toast.success('Marked as read');
      load();
    } catch (err) {
      toast.error('Failed', extractApiError(err));
    }
  };

  const markAll = async () => {
    try {
      await notificationsApi.markAllRead();
      window.dispatchEvent(new Event('lch:notifications-updated'));
      toast.success('All notifications marked read');
      load();
    } catch (err) {
      toast.error('Failed', extractApiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        badge="INBOX"
        title="Notifications"
        actions={
          <Button variant="secondary" size="sm" onClick={markAll}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        }
      />
      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : (
        <Card className="divide-y divide-surface-border dark:divide-white/10">
          {items.length === 0 ? (
            <p className="p-6 text-xs text-slate-500">No notifications yet.</p>
          ) : (
            items.map((n) => (
              <div key={n._id} className="flex items-start justify-between gap-3 p-4">
                <div className="flex items-start gap-3">
                  <Bell className={`h-4 w-4 mt-0.5 shrink-0 ${n.isRead || n.read ? 'text-slate-300' : 'text-brand-cyan'}`} />
                  <div>
                    <p className="text-sm font-semibold text-obsidian-900 dark:text-white">{n.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</p>
                    <p className="font-mono text-[10px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                  </div>
                </div>
                {!(n.isRead || n.read) && (
                  <Button size="sm" variant="ghost" onClick={() => markSingle(n._id)}>
                    <Check className="h-3.5 w-3.5" /> Read
                  </Button>
                )}
              </div>
            ))
          )}
        </Card>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const isClientAccount = user?.role === ROLES.CLIENT || Boolean(user?.clientId);
  const canViewMediaAssets = [ROLES.ADMIN, ROLES.DELIVERY_LEAD].includes(user?.role);

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || '',
    state: user?.state || '',
    country: user?.country || 'India',
    address: user?.address || '',
    companyName: user?.companyName || '',
    designation: user?.designation || '',
    website: user?.client?.website || '',
    gstin: user?.client?.gstin || '',
    industryNote: user?.client?.industryNote || '',
    bio: user?.bio || '',
    skillsText: (user?.skills || []).join(', '),
    linkedin: user?.socialLinks?.linkedin || '',
    emailUpdates: user?.notificationPreferences?.emailUpdates ?? true,
    marketingAlerts: user?.notificationPreferences?.marketingAlerts ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPw, setChangingPw] = useState(false);

  const [myInquiries, setMyInquiries] = useState([]);
  const [mediaAssets, setMediaAssets] = useState([]);

  useEffect(() => {
    usersApi
      .getMe()
      .then((res) => {
        const u = res.data?.profile || res.data?.user;
        if (u) {
          setUser((prev) => ({ ...(prev || {}), ...u }));
          setForm({
            name: u.name || '',
            phone: u.phone || '',
            city: u.city || '',
            state: u.state || '',
            country: u.country || 'India',
            address: u.address || '',
            companyName: u.companyName || u.client?.companyName || '',
            designation: u.designation || '',
            website: u.client?.website || '',
            gstin: u.client?.gstin || '',
            industryNote: u.client?.industryNote || '',
            bio: u.bio || '',
            skillsText: (u.skills || []).join(', '),
            linkedin: u.socialLinks?.linkedin || '',
            emailUpdates: u.notificationPreferences?.emailUpdates ?? true,
            marketingAlerts: u.notificationPreferences?.marketingAlerts ?? false,
          });
        }
      })
      .catch(() => {});

    usersApi.getMyInquiries().then((res) => setMyInquiries(Array.isArray(res.data?.inquiries) ? res.data.inquiries : [])).catch(() => {});
    if (canViewMediaAssets) {
      uploadsApi.list({ limit: 20 }).then((res) => setMediaAssets(Array.isArray(res.data?.files) ? res.data.files : [])).catch(() => {});
    }
  }, [canViewMediaAssets]);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanName = sanitizeText(form.name, 120);
    if (cleanName.length < 2) {
      toast.error('Invalid name', 'Full name must be at least 2 characters.');
      return;
    }
    const cleanCity = sanitizeText(form.city, 100);
    const cleanState = sanitizeText(form.state, 100);
    const cleanCountry = sanitizeText(form.country, 100);
    if ((cleanCity && cleanCity.length < 2) || (cleanState && cleanState.length < 2) || (cleanCountry && cleanCountry.length < 2)) {
      toast.error('Invalid location', 'City, state, and country must each be at least 2 characters if specified.');
      return;
    }
    const phoneCheck = validatePhoneNumber(form.phone, { required: false });
    if (!phoneCheck.valid) {
      toast.error('Invalid phone number', phoneCheck.error);
      return;
    }
    const cleanSkills = form.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.length <= 60)
      .slice(0, 30);
    const payload = {
      name: cleanName,
      phone: phoneCheck.normalized || undefined,
      city: cleanCity || undefined,
      state: cleanState || undefined,
      country: cleanCountry || undefined,
      address: sanitizeText(form.address, 350),
      designation: sanitizeText(form.designation, 120),
      bio: sanitizeText(form.bio, 1000),
      skills: cleanSkills,
      socialLinks: { linkedin: form.linkedin.trim() },
      notificationPreferences: {
        emailUpdates: Boolean(form.emailUpdates),
        marketingAlerts: Boolean(form.marketingAlerts),
      },
    };
    if (isClientAccount) {
      payload.companyName = sanitizeText(form.companyName, 180) || undefined;
      payload.website = form.website.trim();
      payload.gstin = sanitizeText(form.gstin, 20);
      payload.industryNote = sanitizeText(form.industryNote, 500);
    }
    if (form.linkedin && !isSafeHttpUrl(form.linkedin)) {
      toast.error('Invalid LinkedIn URL', 'Use a valid https:// LinkedIn profile URL.');
      return;
    }
    if (form.website && !isSafeHttpUrl(form.website)) {
      toast.error('Invalid Company Website URL', 'Use a valid https:// URL.');
      return;
    }
    setSaving(true);
    try {
      const res = await usersApi.updateMe(payload);
      const updated = res.data?.profile || res.data?.user;
      if (updated) {
        setUser((prev) => ({ ...(prev || {}), ...updated }));
      }
      toast.success('Profile updated');
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const check = await validateUploadFile(file, 'image');
    if (!check.valid) {
      toast.error('Invalid image', check.error);
      return;
    }

    const localPreviewUrl = URL.createObjectURL(file);
    setAvatarPreview(localPreviewUrl);
    setAvatarUploading(true);

    try {
      const res = await usersApi.uploadAvatar(file);
      const updatedProfile = res.data?.profile || res.data?.user;
      const uploadedAvatar = res.data?.avatar || updatedProfile?.avatar;
      const avatarUrl = uploadedAvatar?.url || updatedProfile?.avatarUrl || res.data?.avatarUrl;

      if (avatarUrl && isSafeHttpUrl(avatarUrl)) {
        setUser((prev) => ({
          ...(prev || {}),
          ...(updatedProfile || {}),
          avatar: uploadedAvatar || prev?.avatar,
          avatarUrl,
        }));
        toast.success('Profile photo updated');
      } else {
        toast.error('Upload warning', 'Image uploaded but URL could not be verified.');
      }
    } catch (err) {
      toast.error('Avatar upload failed', extractApiError(err));
    } finally {
      setAvatarUploading(false);
      setAvatarPreview(null);
    }
  };

  const handleAvatarDelete = async () => {
    setAvatarUploading(true);
    try {
      const res = await usersApi.deleteAvatar();
      const updatedProfile = res.data?.profile || res.data?.user;
      setUser((prev) => ({
        ...(prev || {}),
        ...(updatedProfile || {}),
        avatar: null,
        avatarUrl: null,
      }));
      toast.success('Profile photo removed');
    } catch (err) {
      toast.error('Remove failed', extractApiError(err));
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!isStrongPassword(pwForm.newPassword)) {
      toast.error('Weak password', 'Use 10–128 chars with upper, lower, number, and symbol.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('Password mismatch', 'Confirm password must match.');
      return;
    }
    setChangingPw(true);
    try {
      const isAdmin = user?.role === ROLES.ADMIN;
      const fn = isAdmin ? adminAuthApi.changePassword : authApi.changePassword;
      await fn({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      toast.success('Password updated', 'Please sign in again with your new password.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      await logout();
      navigate(isAdmin ? '/admin/login' : '/login');
    } catch (err) {
      toast.error('Password update failed', extractApiError(err));
    } finally {
      setChangingPw(false);
    }
  };

  const handleMediaUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const check = await validateUploadFile(file, 'image');
      if (!check.valid) {
        toast.error('Invalid image', check.error);
        return;
      }
      await uploadsApi.uploadImage(file, 'general', 'profile_media');
      toast.success('Media asset uploaded');
      const res = await uploadsApi.list({ limit: 20 });
      setMediaAssets(Array.isArray(res.data?.files) ? res.data.files : []);
    } catch (err) {
      toast.error('Upload failed', extractApiError(err));
    }
  };

  const handleMediaInspect = async (fileId) => {
    try {
      const res = await uploadsApi.getMeta(fileId);
      const url = res.data?.file?.accessUrl || res.data?.file?.url;
      if (url && isSafeHttpUrl(url)) window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error('Failed to open asset', extractApiError(err));
    }
  };

  const handleMediaDelete = async (fileId) => {
    try {
      await uploadsApi.remove(fileId);
      toast.success('Media deleted');
      setMediaAssets((prev) => prev.filter((item) => item.fileId !== fileId));
    } catch (err) {
      toast.error('Delete blocked', extractApiError(err));
    }
  };

  const currentAvatarUrl = avatarPreview || getAvatarUrl(user);
  const isEmailUnverified = Boolean(user && user.emailVerified === false);

  return (
    <div className="space-y-6">
      <PageHeader badge="SELF-SERVICE" title="Profile, Security & Assets" description="Manage your profile photo, personal & organisation details, password rotation, and uploaded media." />
      {isEmailUnverified && (
        <EmailVerificationBanner
          email={user?.email}
          title="Verify your email address"
          description="Your email address is not verified yet. Verify it with a 6-digit OTP to unlock query submissions and keep your account active."
        />
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-surface-border dark:border-white/10">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Avatar src={currentAvatarUrl} name={user?.name} size="xl" rounded="rounded-2xl" />
                {avatarUploading && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-obsidian-950/60 text-white">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                )}
              </div>
              <div>
                <p className="font-display text-sm font-bold text-obsidian-900 dark:text-white">{user?.name}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs text-slate-500">{user?.email}</p>
                  {user?.emailVerified === true ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                      <CheckCircle2 className="h-3 w-3" /> Verified
                    </span>
                  ) : user?.emailVerified === false ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300 border border-amber-500/25">
                      <AlertTriangle className="h-3 w-3" /> Unverified
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">JPG, PNG, WebP or GIF • Max 5 MB</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label
                className={`cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-brand-cyan/10 px-3.5 py-2 text-xs font-semibold text-brand-azure dark:text-brand-sky hover:bg-brand-cyan/20 transition ${
                  avatarUploading ? 'opacity-60 pointer-events-none' : ''
                }`}
              >
                {avatarUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                {getAvatarUrl(user) ? 'Change Photo' : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={avatarUploading}
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
              </label>
              {getAvatarUrl(user) && (
                <Button size="sm" variant="ghost" disabled={avatarUploading} onClick={handleAvatarDelete}>
                  <Trash2 className="h-3.5 w-3.5 text-rose-500" /> Remove
                </Button>
              )}
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Full Name *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <PhoneInput label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              <Input label="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              <Input label="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
            </div>

            {isClientAccount && (
              <div className="rounded-lg border border-surface-border bg-surface-canvas/50 p-3.5 space-y-3 dark:border-white/10 dark:bg-obsidian-950/50">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Organisation Sync Details
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Organisation Name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
                  <Input label="GSTIN" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} />
                  <Input label="Company Website" type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                  <Input label="Industry Note" value={form.industryNote} onChange={(e) => setForm({ ...form, industryNote: e.target.value })} />
                </div>
              </div>
            )}

            <Input label="Skills (comma-separated)" value={form.skillsText} onChange={(e) => setForm({ ...form, skillsText: e.target.value })} />
            <Input label="LinkedIn URL" value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} />
            <Textarea label="Bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600 dark:text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={Boolean(form.emailUpdates)} onChange={(e) => setForm({ ...form, emailUpdates: e.target.checked })} />
                Email workflow updates
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={Boolean(form.marketingAlerts)} onChange={(e) => setForm({ ...form, marketingAlerts: e.target.checked })} />
                Service announcements
              </label>
            </div>

            <Button type="submit" variant="primary" loading={saving}>Save Profile Changes</Button>
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-brand-cyan" /> Change Password
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Updating your password rotates active sessions and prompts a fresh sign-in.
            </p>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <Input label="Current Password *" type="password" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
              <Input label="New Password *" type="password" required minLength={10} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
              <Input label="Confirm Password *" type="password" required value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} />
              <Button type="submit" variant="secondary" loading={changingPw}>Update Password</Button>
            </form>
          </Card>

          {canViewMediaAssets && (
            <Card className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white flex items-center gap-2">
                  <Image className="h-4 w-4 text-brand-cyan" /> Media Assets ({mediaAssets.length})
                </h2>
                <label className="cursor-pointer rounded-lg border border-surface-border px-2.5 py-1 text-xs font-semibold dark:border-white/15 dark:text-white">
                  <Upload className="inline h-3.5 w-3.5 mr-1" /> Upload
                  <input type="file" className="hidden" accept="image/*" onChange={handleMediaUpload} />
                </label>
              </div>
              {mediaAssets.length === 0 ? (
                <p className="text-xs text-slate-500">No centralized assets uploaded yet.</p>
              ) : (
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {mediaAssets.map((f) => (
                    <div key={f.fileId} className="flex items-center justify-between rounded border border-surface-border p-2 text-xs dark:border-white/10">
                      <span className="truncate font-mono">{f.originalName || f.fileName}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button size="sm" variant="ghost" onClick={() => handleMediaInspect(f.fileId)}><Eye className="h-3.5 w-3.5" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => handleMediaDelete(f.fileId)}><Trash2 className="h-3.5 w-3.5 text-rose-500" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          <Card className="p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white flex items-center gap-2">
              <Inbox className="h-4 w-4 text-brand-cyan" /> My Submitted Inquiries ({myInquiries.length})
            </h2>
            {myInquiries.length === 0 ? (
              <p className="text-xs text-slate-500">No inquiries matched to your email or account.</p>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {myInquiries.map((inq) => (
                  <div key={inq._id} className="flex items-center justify-between rounded border border-surface-border p-2.5 text-xs dark:border-white/10">
                    <div>
                      <CodeBadge code={inq.code} />
                      <span className="ml-2 text-slate-600 dark:text-slate-300">{formatDate(inq.createdAt)}</span>
                    </div>
                    <StatusBadge status={inq.status} />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
