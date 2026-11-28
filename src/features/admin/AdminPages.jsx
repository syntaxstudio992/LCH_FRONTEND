import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ShieldAlert,
  UserPlus,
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
} from 'lucide-react';
import {
  adminApi,
  adminAuthApi,
  authApi,
  clientsApi,
  notificationsApi,
  uploadsApi,
  usersApi,
} from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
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
  Input,
  Modal,
  PageHeader,
  PhoneInput,
  Select,
  StatusBadge,
  TableSkeleton,
  Textarea,
} from '../../components/ui/Primitives';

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
  const [uploadingAvatarId, setUploadingAvatarId] = useState(null);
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

  const load = (nextPage = page) => {
    setLoading(true);
    const params = { page: nextPage, limit: 20 };
    if (search.trim()) params.search = search.trim();
    if (roleFilter) params.role = roleFilter;
    if (statusFilter) params.accountStatus = statusFilter;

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

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    const u = detailData?.user;
    if (!u) return;
    const cleanName = sanitizeText(editUserForm.name, 120);
    if (cleanName.length < 2) {
      toast.error('Invalid name', 'User name must be at least 2 characters.');
      return;
    }
    try {
      const res = await adminApi.updateUser(u._id, {
        name: cleanName,
        role: editUserForm.role,
        designation: sanitizeText(editUserForm.designation, 120),
      });
      const updated = res.data?.user;
      if (updated && (u._id === currentUser?.id || u._id === currentUser?._id)) {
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
    try {
      await adminApi.deleteUser(id);
      toast.success('User safely anonymized');
      setDetailData(null);
      load(page);
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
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

  return (
    <div>
      <PageHeader
        badge="ADMIN GOVERNANCE"
        title="User Lifecycle & Broadcasts"
        description="Invite staff or client users, inspect 360-degree user records, manage avatars, and broadcast announcements."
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

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setPage(1);
                load(1);
              }
            }}
            placeholder="Search name, email..."
            className="w-full rounded-lg border border-surface-border bg-white pl-9 pr-3 py-2 text-sm dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-surface-border bg-white px-3 py-2 text-xs font-medium dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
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
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-surface-border bg-white px-3 py-2 text-xs font-medium dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="pending_verification">Pending Verification</option>
          <option value="suspended">Suspended</option>
          <option value="inactive">Inactive</option>
        </select>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setPage(1);
            load(1);
          }}
        >
          Apply
        </Button>
      </div>

      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border bg-surface-canvas text-xs font-semibold uppercase text-slate-500 dark:border-white/10 dark:bg-obsidian-950">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Organisation</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border dark:divide-white/10">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-500">
                      No users match your filters.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u._id} className="hover:bg-surface-canvas/60 dark:hover:bg-white/5">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar src={getAvatarUrl(u)} name={u.name} size="sm" />
                          <div className="min-w-0">
                            <p className="font-semibold text-obsidian-900 dark:text-white truncate">{u.name}</p>
                            <p className="text-xs text-slate-500 truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs uppercase text-slate-600 dark:text-slate-300">
                        {u.role?.replace('_', ' ')}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                        {u.clientId?.companyName || u.companyName || '—'}
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge status={u.accountStatus || 'active'} /></td>
                      <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                        <Button size="sm" variant="secondary" onClick={() => openUserDetail(u._id)}>
                          <Eye className="h-3.5 w-3.5" /> 360°
                        </Button>
                        {u.accountStatus === 'pending_verification' ? (
                          <Button size="sm" variant="primary" onClick={() => handleLifecycle(u._id, 'activate')}>Activate</Button>
                        ) : u.accountStatus === 'suspended' || u.accountStatus === 'inactive' ? (
                          <Button size="sm" variant="secondary" onClick={() => handleLifecycle(u._id, 'restore')}>Restore</Button>
                        ) : (
                          <Button size="sm" variant="secondary" onClick={() => handleLifecycle(u._id, 'suspend')}>Suspend</Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-surface-border px-5 py-3 text-xs text-slate-500 dark:border-white/10">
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

      <Modal open={Boolean(detailData)} onClose={() => setDetailData(null)} title={detailData?.user ? `User 360° — ${detailData.user.name}` : 'User Detail'}>
        {detailData?.user && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-surface-border p-3 dark:border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar src={getAvatarUrl(detailData.user)} name={detailData.user.name} size="lg" />
                <div className="min-w-0">
                  <p className="font-bold text-obsidian-900 dark:text-white truncate">{detailData.user.name}</p>
                  <p className="text-slate-500 truncate">{detailData.user.email}</p>
                  <p className="text-[11px] text-slate-400">
                    {detailData.user.phone || 'No phone'} • Verified: {detailData.user.emailVerified ? 'Yes' : 'No'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label className="cursor-pointer rounded-lg border border-surface-border px-2.5 py-1.5 font-semibold dark:border-white/15 dark:text-white inline-flex items-center gap-1">
                  {uploadingAvatarId === detailData.user._id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Avatar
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
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                  </Button>
                )}
              </div>
            </div>

            <form onSubmit={handleUpdateUser} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <Input label="Name *" required minLength={2} maxLength={120} value={editUserForm.name} onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })} />
                <Select label="Role" value={editUserForm.role} onChange={(e) => setEditUserForm({ ...editUserForm, role: e.target.value })}>
                  <option value="client">Client</option>
                  <option value="user">User</option>
                  <option value="delivery_lead">Delivery Lead</option>
                  <option value="recruiter">Recruiter</option>
                  <option value="specialist">Specialist</option>
                  <option value="admin">Admin</option>
                </Select>
                <Input label="Designation" value={editUserForm.designation} onChange={(e) => setEditUserForm({ ...editUserForm, designation: e.target.value })} />
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <Button type="button" size="sm" variant="danger" onClick={() => handleDeleteUser(detailData.user._id)}>
                    Anonymize Account
                  </Button>
                  {detailData.user.accountStatus === 'active' && (
                    <Button type="button" size="sm" variant="secondary" onClick={() => handleLifecycle(detailData.user._id, 'deactivate')}>
                      Deactivate
                    </Button>
                  )}
                </div>
                <Button type="submit" size="sm" variant="primary">Save User</Button>
              </div>
            </form>

            <div className="border-t border-surface-border pt-3 dark:border-white/10 grid gap-3 sm:grid-cols-3">
              <div className="rounded bg-surface-canvas p-2.5 dark:bg-obsidian-950">
                <p className="text-slate-400 uppercase font-mono text-[10px]">Inquiries</p>
                <p className="font-bold text-base text-obsidian-900 dark:text-white">{detailData.associated?.inquiries?.length || 0}</p>
              </div>
              <div className="rounded bg-surface-canvas p-2.5 dark:bg-obsidian-950">
                <p className="text-slate-400 uppercase font-mono text-[10px]">Projects</p>
                <p className="font-bold text-base text-obsidian-900 dark:text-white">{detailData.associated?.projects?.length || 0}</p>
              </div>
              <div className="rounded bg-surface-canvas p-2.5 dark:bg-obsidian-950">
                <p className="text-slate-400 uppercase font-mono text-[10px]">Invoices</p>
                <p className="font-bold text-base text-obsidian-900 dark:text-white">{detailData.associated?.invoices?.length || 0}</p>
              </div>
            </div>

            {detailData.associated?.activities?.length > 0 && (
              <div className="border-t border-surface-border pt-3 dark:border-white/10 space-y-1.5">
                <p className="font-mono text-[10px] uppercase text-slate-400">Recent User Activity</p>
                {detailData.associated.activities.slice(0, 4).map((act) => (
                  <div key={act._id} className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                    <span className="font-mono">{act.action}</span>
                    <span className="text-slate-400">{formatDateTime(act.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Staff or Client User">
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
          <Button type="submit" variant="primary" className="w-full">Send 48h Invite</Button>
        </form>
      </Modal>

      <Modal open={broadcastOpen} onClose={() => setBroadcastOpen(false)} title="Broadcast Notification">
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
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={broadcastForm.sendEmail} onChange={(e) => setBroadcastForm({ ...broadcastForm, sendEmail: e.target.checked })} />
            Also dispatch transactional email notifications
          </label>
          <Button type="submit" variant="primary" className="w-full">Dispatch Notification</Button>
        </form>
      </Modal>
    </div>
  );
}

export function AdminSettingsPage() {
  const toast = useToast();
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
    operatingRegion: '',
    profileStatus: '',
    founderName: '',
    partnerStatusNote: '',
    siteTitle: '',
    metaDescription: '',
    canonicalBaseUrl: '',
    contactEmail: '',
    contactPhone: '',
    officeAddress: '',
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
            operatingRegion: s.operatingRegion || '',
            profileStatus: s.profileStatus || '',
            founderName: s.founderName || '',
            partnerStatusNote: s.partnerStatusNote || '',
            siteTitle: s.seo?.siteTitle || '',
            metaDescription: s.seo?.metaDescription || '',
            canonicalBaseUrl: s.seo?.canonicalBaseUrl || '',
            contactEmail: s.publicContact?.email || '',
            contactPhone: s.publicContact?.phone || '',
            officeAddress: s.publicContact?.officeAddress || '',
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
      ['Operating Region', settings.operatingRegion],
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
        operatingRegion: settings.operatingRegion.trim(),
        profileStatus: settings.profileStatus.trim(),
        founderName: settings.founderName.trim(),
        partnerStatusNote: settings.partnerStatusNote.trim(),
        publicContact: {
          email: cleanEmail || null,
          phone: phoneCheck.normalized || null,
          officeAddress: settings.officeAddress.trim() || null,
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
    const cleanLinkedin = String(socialLinks.linkedin || '').trim();
    const cleanInstagram = String(socialLinks.instagram || '').trim();
    if ((cleanLinkedin && !isSafeHttpUrl(cleanLinkedin)) || (cleanInstagram && !isSafeHttpUrl(cleanInstagram))) {
      toast.error('Invalid Social URL', 'Use valid https:// or http:// URLs for LinkedIn and Instagram.');
      return;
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
        socialLinks: {
          linkedin: cleanLinkedin,
          instagram: cleanInstagram,
        },
      });
      hydrateCms(res.data?.websiteContent);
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

  return (
    <div>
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

      <div className="mb-6 flex flex-wrap gap-2 border-b border-surface-border pb-3 dark:border-white/10">
        {[
          { key: 'settings', label: 'Company, SEO & Disclaimers', icon: SlidersHorizontal },
          { key: 'content', label: 'Hero, About & Social', icon: Globe },
          { key: 'collections', label: `FAQs, Portfolio & Testimonials (${faqs.length + portfolio.length + testimonials.length})`, icon: FileText },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === t.key
                  ? 'bg-brand-navy text-white dark:bg-brand-cyan dark:text-obsidian-950'
                  : 'bg-white border border-surface-border text-slate-600 hover:bg-surface-muted dark:bg-obsidian-900 dark:border-white/10 dark:text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'settings' && (
        <Card className="p-6">
          <form onSubmit={handleSaveSettings} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Input label="Company Name" value={settings.companyName} onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} />
              <Input label="Tagline" value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
              <Input label="Founder Name" value={settings.founderName} onChange={(e) => setSettings({ ...settings, founderName: e.target.value })} />
              <Input label="Operating Region" value={settings.operatingRegion} onChange={(e) => setSettings({ ...settings, operatingRegion: e.target.value })} />
              <Input label="Profile Status" value={settings.profileStatus} onChange={(e) => setSettings({ ...settings, profileStatus: e.target.value })} />
              <Input label="Canonical Base URL" value={settings.canonicalBaseUrl} onChange={(e) => setSettings({ ...settings, canonicalBaseUrl: e.target.value })} />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Input label="Public Contact Email" type="email" value={settings.contactEmail} onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })} />
              <PhoneInput label="Public Contact Phone" value={settings.contactPhone} onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })} />
              <Input label="Office Address" value={settings.officeAddress} onChange={(e) => setSettings({ ...settings, officeAddress: e.target.value })} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="SEO Site Title" value={settings.siteTitle} onChange={(e) => setSettings({ ...settings, siteTitle: e.target.value })} />
              <Input label="Partner Model Note" value={settings.partnerStatusNote} onChange={(e) => setSettings({ ...settings, partnerStatusNote: e.target.value })} />
            </div>

            <Textarea label="SEO Meta Description" rows={2} value={settings.metaDescription} onChange={(e) => setSettings({ ...settings, metaDescription: e.target.value })} />

            <div className="grid gap-4 sm:grid-cols-2 border-t border-surface-border pt-4 dark:border-white/10">
              <Textarea label="General Disclaimer" rows={2} value={settings.disclaimerGeneral} onChange={(e) => setSettings({ ...settings, disclaimerGeneral: e.target.value })} />
              <Textarea label="HR Disclaimer" rows={2} value={settings.disclaimerHr} onChange={(e) => setSettings({ ...settings, disclaimerHr: e.target.value })} />
              <Textarea label="Marketing Disclaimer" rows={2} value={settings.disclaimerMarketing} onChange={(e) => setSettings({ ...settings, disclaimerMarketing: e.target.value })} />
              <Textarea label="E-Commerce Disclaimer" rows={2} value={settings.disclaimerEcommerce} onChange={(e) => setSettings({ ...settings, disclaimerEcommerce: e.target.value })} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={Boolean(settings.inquiryOnlyMode)}
                  onChange={(e) => setSettings({ ...settings, inquiryOnlyMode: e.target.checked })}
                />
                Inquiry-only public mode (pre-launch stage)
              </label>
              <Button type="submit" variant="primary" loading={savingSettings}>Save Global Settings</Button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'content' && (
        <form onSubmit={handleSaveCms} className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">Hero &amp; Social Channels</h2>
              <label className="cursor-pointer rounded-lg border border-surface-border px-2.5 py-1.5 text-xs font-semibold dark:border-white/15 dark:text-white">
                <Upload className="inline h-3.5 w-3.5 mr-1" /> Hero Banner
                <input type="file" className="hidden" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; handleMediaUpload(f, 'hero'); }} />
              </label>
            </div>
            {isRenderableMedia(content.bannerAsset) && (
              <img src={content.bannerAsset.url} alt="Hero banner" className="h-28 w-full rounded-lg object-cover border border-surface-border" />
            )}
            <Input label="Hero Headline" value={content.headline} onChange={(e) => setContent({ ...content, headline: e.target.value })} />
            <Textarea label="Hero Subheadline" value={content.subheadline} onChange={(e) => setContent({ ...content, subheadline: e.target.value })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Primary CTA Text" value={content.ctaText} onChange={(e) => setContent({ ...content, ctaText: e.target.value })} />
              <Input label="Primary CTA Link" value={content.ctaLink} onChange={(e) => setContent({ ...content, ctaLink: e.target.value })} />
            </div>
            <Input label="Announcement Eyebrow" value={content.announcementBanner} onChange={(e) => setContent({ ...content, announcementBanner: e.target.value })} />
            <div className="border-t border-surface-border pt-3 dark:border-white/10 grid gap-3 sm:grid-cols-2">
              <Input label="LinkedIn URL" value={socialLinks.linkedin} onChange={(e) => setSocialLinks({ ...socialLinks, linkedin: e.target.value })} />
              <Input label="Instagram URL" value={socialLinks.instagram} onChange={(e) => setSocialLinks({ ...socialLinks, instagram: e.target.value })} />
            </div>
            <Button type="submit" variant="primary" loading={savingCms}>Save Hero &amp; About Content</Button>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">About, Vision &amp; Mission</h2>
              <label className="cursor-pointer rounded-lg border border-surface-border px-2.5 py-1.5 text-xs font-semibold dark:border-white/15 dark:text-white">
                <Upload className="inline h-3.5 w-3.5 mr-1" /> About Image
                <input type="file" className="hidden" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; handleMediaUpload(f, 'about'); }} />
              </label>
            </div>
            {isRenderableMedia(aboutCms.imageAsset) && (
              <img src={aboutCms.imageAsset.url} alt="About section" className="h-28 w-full rounded-lg object-cover border border-surface-border" />
            )}
            <Textarea label="Purpose" rows={2} value={aboutCms.purpose} onChange={(e) => setAboutCms({ ...aboutCms, purpose: e.target.value })} />
            <Textarea label="Approach" rows={2} value={aboutCms.approach} onChange={(e) => setAboutCms({ ...aboutCms, approach: e.target.value })} />
            <Textarea label="Vision" rows={2} value={aboutCms.vision} onChange={(e) => setAboutCms({ ...aboutCms, vision: e.target.value })} />
            <Textarea label="Mission" rows={2} value={aboutCms.mission} onChange={(e) => setAboutCms({ ...aboutCms, mission: e.target.value })} />
            <Textarea label="Strategic Objectives (one per line)" rows={4} value={aboutCms.objectivesText} onChange={(e) => setAboutCms({ ...aboutCms, objectivesText: e.target.value })} />
          </Card>
        </form>
      )}

      {tab === 'collections' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">Add FAQ ({faqs.length})</h3>
              <Input label="Question *" value={newFaq.question} onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })} />
              <Textarea label="Answer *" rows={2} value={newFaq.answer} onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })} />
              <Button
                size="sm"
                variant="primary"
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
              <div className="space-y-2 pt-2 max-h-48 overflow-y-auto">
                {faqs.map((f, idx) => (
                  <div key={f._id || idx} className="flex items-start justify-between gap-2 rounded-lg border border-surface-border p-2.5 text-xs dark:border-white/10">
                    <div className="min-w-0">
                      <p className="font-semibold text-obsidian-900 dark:text-white truncate">{f.question}</p>
                      <p className="text-slate-500 line-clamp-1">{f.answer}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => persistCmsArrays({ faqs: faqs.filter((_, i) => i !== idx) }, 'FAQ removed')}
                      className="text-rose-500 hover:opacity-80 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">Portfolio Highlights ({portfolio.length})</h3>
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
              <div className="space-y-2 pt-2 max-h-48 overflow-y-auto">
                {portfolio.map((p, idx) => (
                  <div key={p._id || idx} className="flex items-center justify-between gap-2 rounded-lg border border-surface-border p-2.5 text-xs dark:border-white/10">
                    <div className="min-w-0">
                      <p className="font-semibold text-obsidian-900 dark:text-white truncate">{p.title}</p>
                      <p className="text-[11px] text-slate-400">{p.isPublished ? 'Published' : 'Draft'}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {p._id && (
                        <label className="cursor-pointer rounded border border-surface-border px-2 py-0.5 text-[11px] dark:border-white/15">
                          Img
                          <input type="file" className="hidden" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; handleMediaUpload(f, 'portfolio', p._id, 'thumbnail'); }} />
                        </label>
                      )}
                      <button
                        type="button"
                        onClick={() => persistCmsArrays({ portfolio: portfolio.filter((_, i) => i !== idx) }, 'Portfolio item removed')}
                        className="text-rose-500 hover:opacity-80"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">Testimonials ({testimonials.length})</h3>
              <Input label="Author Name *" value={newTestimonial.authorName} onChange={(e) => setNewTestimonial({ ...newTestimonial, authorName: e.target.value })} />
              <Input label="Role / Company" value={newTestimonial.roleOrCompany} onChange={(e) => setNewTestimonial({ ...newTestimonial, roleOrCompany: e.target.value })} />
              <Textarea label="Quote *" rows={2} value={newTestimonial.quote} onChange={(e) => setNewTestimonial({ ...newTestimonial, quote: e.target.value })} />
              <Button
                size="sm"
                variant="primary"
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
              <div className="space-y-2 pt-2 max-h-48 overflow-y-auto">
                {testimonials.map((t, idx) => (
                  <div key={t._id || idx} className="flex items-center justify-between gap-2 rounded-lg border border-surface-border p-2.5 text-xs dark:border-white/10">
                    <div className="min-w-0">
                      <p className="font-semibold text-obsidian-900 dark:text-white truncate">{t.authorName}</p>
                      <p className="text-[11px] text-slate-500 truncate">{t.roleOrCompany || t.quote}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {t._id && (
                        <label className="cursor-pointer rounded border border-surface-border px-2 py-0.5 text-[11px] dark:border-white/15">
                          Avatar
                          <input type="file" className="hidden" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; handleMediaUpload(f, 'testimonial', t._id, 'replace'); }} />
                        </label>
                      )}
                      <button
                        type="button"
                        onClick={() => persistCmsArrays({ testimonials: testimonials.filter((_, i) => i !== idx) }, 'Testimonial removed')}
                        className="text-rose-500 hover:opacity-80"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminAuditLogsPage() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0, hasNext: false, hasPrev: false });
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState('');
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

  return (
    <div>
      <PageHeader
        badge="SECURITY & COMPLIANCE"
        title="Audit Logs"
        description="Immutable trail of administrative, billing, and delivery actions."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={loadLogs} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            <select
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-medium dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
            >
              <option value="">All Entities</option>
              <option value="User">User</option>
              <option value="Client">Client</option>
              <option value="Inquiry">Inquiry</option>
              <option value="Proposal">Proposal</option>
              <option value="Project">Project</option>
              <option value="Invoice">Invoice</option>
              <option value="Service">Service</option>
              <option value="SiteSetting">SiteSetting</option>
            </select>
          </div>
        }
      />
      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : (
        <Card className="divide-y divide-surface-border dark:divide-white/10">
          {logs.length === 0 ? (
            <p className="p-6 text-xs text-slate-500">No audit logs found.</p>
          ) : (
            logs.map((l) => (
              <div key={l._id} className="flex items-start gap-3 p-4">
                <ShieldAlert className="h-4 w-4 text-brand-cyan mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-obsidian-900 dark:text-white">
                      {l.summary || l.action}
                    </p>
                    {l.entityType && <CodeBadge code={l.entityType} />}
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">
                    {l.actor?.name ? `${l.actor.name} (${l.actor.email || l.actor.role}) • ` : ''}
                    {formatDateTime(l.createdAt)}
                  </p>
                </div>
              </div>
            ))
          )}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 text-xs text-slate-500">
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
      toast.error('Weak password', 'Use 6+ chars with upper, lower, number, and symbol.');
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

  return (
    <div className="space-y-6">
      <PageHeader badge="SELF-SERVICE" title="Profile, Security & Assets" description="Manage your profile photo, personal & organisation details, password rotation, and uploaded media." />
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
                <p className="text-xs text-slate-500">{user?.email}</p>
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
              <Input label="New Password *" type="password" required minLength={6} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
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
