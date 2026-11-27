import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import {
  adminApi,
  adminAuthApi,
  authApi,
  notificationsApi,
  uploadsApi,
  usersApi,
} from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { ROLES } from '../../utils/constants';
import { formatDate, formatDateTime } from '../../utils/formatters';
import {
  isSafeHttpUrl,
  isStrongPassword,
  isValidEmail,
  isValidPhone,
  sanitizeText,
  validateUploadFile,
} from '../../utils/security';
import {
  Button,
  Card,
  CodeBadge,
  Input,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  TableSkeleton,
  Textarea,
} from '../../components/ui/Primitives';

export function AdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [editUserForm, setEditUserForm] = useState({ name: '', role: 'client', designation: '' });
  const [inviteForm, setInviteForm] = useState({ name: '', email: '', role: 'delivery_lead' });
  const [broadcastForm, setBroadcastForm] = useState({ role: 'client', title: '', message: '', link: '/app', sendEmail: false });

  const load = () => {
    setLoading(true);
    adminApi
      .listUsers()
      .then((res) => setUsers(res.data?.users || res.data || []))
      .catch((err) => toast.error('Failed to load users', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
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
    try {
      await adminApi.updateUser(u._id, editUserForm);
      toast.success('User updated');
      openUserDetail(u._id);
      load();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const handleLifecycle = async (id, action) => {
    try {
      await adminApi.updateUserStatus(id, { action });
      toast.success(`User ${action}d`);
      load();
    } catch (err) {
      toast.error('Action failed', extractApiError(err));
    }
  };

  const handleAdminUploadAvatar = async (id, file) => {
    if (!file) return;
    try {
      const check = await validateUploadFile(file, 'image');
      if (!check.valid) {
        toast.error('Invalid image', check.error);
        return;
      }
      await adminApi.uploadUserAvatar(id, file);
      toast.success('User avatar updated');
      openUserDetail(id);
      load();
    } catch (err) {
      toast.error('Upload failed', extractApiError(err));
    }
  };

  const handleAdminDeleteAvatar = async (id) => {
    try {
      await adminApi.deleteUserAvatar(id);
      toast.success('User avatar removed');
      openUserDetail(id);
      load();
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    }
  };

  const handleDeleteUser = async (id) => {
    try {
      await adminApi.deleteUser(id);
      toast.success('User safely anonymized');
      setDetailData(null);
      load();
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    const name = sanitizeText(inviteForm.name, 120);
    const email = String(inviteForm.email || '').trim().toLowerCase();
    if (name.length < 2 || !isValidEmail(email)) {
      toast.error('Invalid invite details', 'Provide a valid name and email address.');
      return;
    }
    try {
      await authApi.inviteUser({ ...inviteForm, name, email });
      toast.success('Invitation sent', '48-hour onboarding link dispatched.');
      setInviteOpen(false);
      setInviteForm({ name: '', email: '', role: 'delivery_lead' });
    } catch (err) {
      toast.error('Invite failed', extractApiError(err));
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    try {
      const res = await adminApi.broadcastNotification(broadcastForm);
      toast.success('Broadcast sent', res.message);
      setBroadcastOpen(false);
      setBroadcastForm({ role: 'client', title: '', message: '', link: '/app', sendEmail: false });
    } catch (err) {
      toast.error('Broadcast failed', extractApiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        badge="ADMIN GOVERNANCE"
        title="User Lifecycle & Broadcasts"
        description="Invite staff or client users, inspect 360-degree user records, and broadcast announcements."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setBroadcastOpen(true)}>
              <Megaphone className="h-4 w-4" /> Broadcast
            </Button>
            <Button variant="primary" size="sm" onClick={() => setInviteOpen(true)}>
              <UserPlus className="h-4 w-4" /> Invite User
            </Button>
          </div>
        }
      />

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
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border dark:divide-white/10">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-surface-canvas/60 dark:hover:bg-white/5">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-obsidian-900 dark:text-white">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs uppercase text-slate-600 dark:text-slate-300">{u.role}</td>
                    <td className="px-5 py-4"><StatusBadge status={u.accountStatus || 'active'} /></td>
                    <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                      <Button size="sm" variant="secondary" onClick={() => openUserDetail(u._id)}>
                        <Eye className="h-3.5 w-3.5" /> 360°
                      </Button>
                      {u.accountStatus === 'suspended' ? (
                        <Button size="sm" variant="secondary" onClick={() => handleLifecycle(u._id, 'restore')}>Restore</Button>
                      ) : (
                        <Button size="sm" variant="secondary" onClick={() => handleLifecycle(u._id, 'suspend')}>Suspend</Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={Boolean(detailData)} onClose={() => setDetailData(null)} title={detailData?.user ? `User 360° — ${detailData.user.name}` : 'User Detail'}>
        {detailData?.user && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-surface-border p-3 dark:border-white/10">
              <div className="flex items-center gap-3">
                {detailData.user.avatarUrl ? (
                  <img src={detailData.user.avatarUrl} alt={detailData.user.name} className="h-12 w-12 rounded-full object-cover" />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-surface-muted flex items-center justify-center font-mono text-slate-400">
                    {(detailData.user.name || 'US').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-bold text-obsidian-900 dark:text-white">{detailData.user.name}</p>
                  <p className="text-slate-500">{detailData.user.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer rounded-lg border border-surface-border px-2.5 py-1.5 font-semibold dark:border-white/15 dark:text-white">
                  <Upload className="inline h-3.5 w-3.5 mr-1" /> Avatar
                  <input type="file" className="hidden" accept="image/*" onChange={(e) => handleAdminUploadAvatar(detailData.user._id, e.target.files?.[0])} />
                </label>
                {detailData.user.avatarUrl && (
                  <Button size="sm" variant="ghost" onClick={() => handleAdminDeleteAvatar(detailData.user._id)}>
                    <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                  </Button>
                )}
              </div>
            </div>

            <form onSubmit={handleUpdateUser} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <Input label="Name" value={editUserForm.name} onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })} />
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
              <div className="flex justify-between gap-2">
                <Button type="button" size="sm" variant="danger" onClick={() => handleDeleteUser(detailData.user._id)}>
                  Anonymize Account
                </Button>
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
          </div>
        )}
      </Modal>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Staff or Client User">
        <form onSubmit={handleInvite} className="space-y-4">
          <Input label="Full Name *" required value={inviteForm.name} onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })} />
          <Input label="Email *" type="email" required value={inviteForm.email} onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })} />
          <Select label="Role" value={inviteForm.role} onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}>
            <option value="delivery_lead">Delivery Lead</option>
            <option value="recruiter">Recruiter</option>
            <option value="specialist">Specialist</option>
            <option value="client">Client</option>
            <option value="admin">Admin</option>
          </Select>
          <Button type="submit" variant="primary" className="w-full">Send 48h Invite</Button>
        </form>
      </Modal>

      <Modal open={broadcastOpen} onClose={() => setBroadcastOpen(false)} title="Broadcast Notification">
        <form onSubmit={handleBroadcast} className="space-y-3.5">
          <Select label="Target Role *" value={broadcastForm.role} onChange={(e) => setBroadcastForm({ ...broadcastForm, role: e.target.value })}>
            <option value="client">All Clients</option>
            <option value="delivery_lead">Delivery Leads</option>
            <option value="recruiter">Recruiters</option>
            <option value="specialist">Specialists</option>
            <option value="admin">Admins</option>
          </Select>
          <Input label="Title *" required value={broadcastForm.title} onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })} />
          <Textarea label="Message *" required value={broadcastForm.message} onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })} />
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
  const [content, setContent] = useState({ headline: '', subheadline: '', announcementBanner: '', bannerUrl: '' });
  const [settings, setSettings] = useState({
    companyName: '',
    tagline: '',
    operatingRegion: '',
    profileStatus: '',
    siteTitle: '',
    metaDescription: '',
    canonicalBaseUrl: '',
    contactEmail: '',
    contactPhone: '',
  });
  const [savingCms, setSavingCms] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const loadAll = () => {
    Promise.all([adminApi.getContent(), adminApi.getSettings()])
      .then(([cmsRes, setRes]) => {
        const hero = cmsRes.data?.websiteContent?.hero || cmsRes.data?.hero;
        if (hero) {
          setContent({
            headline: hero.headline || '',
            subheadline: hero.subheadline || '',
            announcementBanner: hero.announcementBanner || '',
            bannerUrl: hero.bannerImage?.url || '',
          });
        }
        const s = setRes.data?.settings;
        if (s) {
          setSettings({
            companyName: s.companyName || '',
            tagline: s.tagline || '',
            operatingRegion: s.operatingRegion || '',
            profileStatus: s.profileStatus || '',
            siteTitle: s.seo?.siteTitle || '',
            metaDescription: s.seo?.metaDescription || '',
            canonicalBaseUrl: s.seo?.canonicalBaseUrl || '',
            contactEmail: s.publicContact?.email || '',
            contactPhone: s.publicContact?.phone || '',
          });
        }
      })
      .catch((err) => toast.error('Failed to load settings', extractApiError(err)));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveCms = async (e) => {
    e.preventDefault();
    setSavingCms(true);
    try {
      await adminApi.updateContent({
        hero: {
          headline: content.headline,
          subheadline: content.subheadline,
          announcementBanner: content.announcementBanner,
        },
      });
      toast.success('Website CMS updated');
    } catch (err) {
      toast.error('Save failed', extractApiError(err));
    } finally {
      setSavingCms(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (settings.canonicalBaseUrl && !isSafeHttpUrl(settings.canonicalBaseUrl)) {
      toast.error('Invalid Canonical URL', 'Enter a valid HTTPS URL.');
      return;
    }
    setSavingSettings(true);
    try {
      await adminApi.updateSettings({
        companyName: settings.companyName,
        tagline: settings.tagline,
        operatingRegion: settings.operatingRegion,
        profileStatus: settings.profileStatus,
        publicContact: {
          email: settings.contactEmail || null,
          phone: settings.contactPhone || null,
        },
        seo: {
          siteTitle: settings.siteTitle,
          metaDescription: settings.metaDescription,
          canonicalBaseUrl: settings.canonicalBaseUrl || undefined,
        },
      });
      toast.success('Global settings saved');
    } catch (err) {
      toast.error('Settings update failed', extractApiError(err));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleHeroBannerUpload = async (file) => {
    if (!file) return;
    const check = await validateUploadFile(file, 'image');
    if (!check.valid) {
      toast.error('Invalid image', check.error);
      return;
    }
    try {
      await adminApi.uploadContentMedia(file, 'hero', undefined, 'replace');
      toast.success('Hero banner uploaded via ImageKit');
      loadAll();
    } catch (err) {
      toast.error('Banner upload failed', extractApiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        badge="ADMIN CMS & SETTINGS"
        title="Site Settings & Public Content"
        description="Manage published hero CMS copy, banners, SEO metadata, and global company settings."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">Published Website CMS</h2>
            <label className="cursor-pointer rounded-lg border border-surface-border px-2.5 py-1.5 text-xs font-semibold dark:border-white/15 dark:text-white">
              <Upload className="inline h-3.5 w-3.5 mr-1" /> Hero Banner
              <input type="file" className="hidden" accept="image/*" onChange={(e) => handleHeroBannerUpload(e.target.files?.[0])} />
            </label>
          </div>
          {content.bannerUrl && (
            <img src={content.bannerUrl} alt="Hero banner" className="h-28 w-full rounded-lg object-cover border border-surface-border" />
          )}
          <form onSubmit={handleSaveCms} className="space-y-4">
            <Input label="Hero Headline" value={content.headline} onChange={(e) => setContent({ ...content, headline: e.target.value })} />
            <Textarea label="Hero Subheadline" value={content.subheadline} onChange={(e) => setContent({ ...content, subheadline: e.target.value })} />
            <Input label="Announcement Banner" value={content.announcementBanner} onChange={(e) => setContent({ ...content, announcementBanner: e.target.value })} />
            <Button type="submit" variant="primary" loading={savingCms}>Save Published Content</Button>
          </form>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">Global Profile & SEO Settings</h2>
          <form onSubmit={handleSaveSettings} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Company Name" value={settings.companyName} onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} />
              <Input label="Tagline" value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Operating Region" value={settings.operatingRegion} onChange={(e) => setSettings({ ...settings, operatingRegion: e.target.value })} />
              <Input label="Profile Status" value={settings.profileStatus} onChange={(e) => setSettings({ ...settings, profileStatus: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Public Contact Email" type="email" value={settings.contactEmail} onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })} />
              <Input label="Public Contact Phone" value={settings.contactPhone} onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })} />
            </div>
            <Input label="Canonical Base URL" placeholder="https://lakshyahub.in" value={settings.canonicalBaseUrl} onChange={(e) => setSettings({ ...settings, canonicalBaseUrl: e.target.value })} />
            <Input label="SEO Site Title" value={settings.siteTitle} onChange={(e) => setSettings({ ...settings, siteTitle: e.target.value })} />
            <Textarea label="SEO Meta Description" value={settings.metaDescription} onChange={(e) => setSettings({ ...settings, metaDescription: e.target.value })} />
            <Button type="submit" variant="primary" loading={savingSettings}>Save Global Settings</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export function AdminAuditLogsPage() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .auditLogs()
      .then((res) => setLogs(res.data?.logs || res.data || []))
      .catch((err) => toast.error('Failed to load audit logs', extractApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader badge="SECURITY & COMPLIANCE" title="Audit Logs" description="Immutable trail of administrative, billing, and delivery actions." />
      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : (
        <Card className="divide-y divide-surface-border dark:divide-white/10">
          {logs.map((l) => (
            <div key={l._id} className="flex items-start gap-3 p-4">
              <ShieldAlert className="h-4 w-4 text-brand-cyan mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-obsidian-900 dark:text-white">{l.summary || l.action}</p>
                <p className="font-mono text-[11px] text-slate-400">
                  {l.entityType} • {formatDateTime(l.createdAt)}
                </p>
              </div>
            </div>
          ))}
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
      .then((res) => setItems(res.data?.notifications || res.data?.items || res.data || []))
      .catch((err) => toast.error('Failed to load notifications', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markSingle = async (id) => {
    try {
      await notificationsApi.markRead(id);
      toast.success('Marked as read');
      load();
    } catch (err) {
      toast.error('Failed', extractApiError(err));
    }
  };

  const markAll = async () => {
    try {
      await notificationsApi.markAllRead();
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
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || '',
    state: user?.state || '',
    companyName: user?.companyName || '',
    designation: user?.designation || '',
    bio: user?.bio || '',
    skillsText: (user?.skills || []).join(', '),
    linkedin: user?.socialLinks?.linkedin || '',
  });
  const [saving, setSaving] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPw, setChangingPw] = useState(false);

  const [myInquiries, setMyInquiries] = useState([]);
  const [mediaAssets, setMediaAssets] = useState([]);

  useEffect(() => {
    usersApi
      .getMe()
      .then((res) => {
        const u = res.data?.user;
        if (u) {
          setUser(u);
          setForm({
            name: u.name || '',
            phone: u.phone || '',
            city: u.city || '',
            state: u.state || '',
            companyName: u.companyName || '',
            designation: u.designation || '',
            bio: u.bio || '',
            skillsText: (u.skills || []).join(', '),
            linkedin: u.socialLinks?.linkedin || '',
          });
        }
      })
      .catch(() => {});

    usersApi.getMyInquiries().then((res) => setMyInquiries(res.data?.inquiries || [])).catch(() => {});
    uploadsApi.list({ limit: 20 }).then((res) => setMediaAssets(res.data?.files || [])).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      name: sanitizeText(form.name, 120),
      phone: sanitizeText(form.phone, 20),
      city: sanitizeText(form.city, 100),
      state: sanitizeText(form.state, 100),
      companyName: sanitizeText(form.companyName, 180),
      designation: sanitizeText(form.designation, 120),
      bio: sanitizeText(form.bio, 1000),
      skills: form.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      socialLinks: { linkedin: form.linkedin.trim() },
    };
    if (payload.phone && !isValidPhone(payload.phone)) {
      toast.error('Invalid phone number', 'Enter a valid 7-15 digit phone number.');
      return;
    }
    if (form.linkedin && !isSafeHttpUrl(form.linkedin)) {
      toast.error('Invalid LinkedIn URL', 'Use a valid https:// LinkedIn profile URL.');
      return;
    }
    setSaving(true);
    try {
      const res = await usersApi.updateMe(payload);
      if (res.data?.user) setUser(res.data.user);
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
    try {
      const res = await usersApi.uploadAvatar(file);
      const avatarUrl = res.data?.avatarUrl;
      if (avatarUrl && isSafeHttpUrl(avatarUrl)) setUser((prev) => ({ ...prev, avatarUrl }));
      toast.success('Profile photo updated via ImageKit');
    } catch (err) {
      toast.error('Upload failed', extractApiError(err));
    }
  };

  const handleAvatarDelete = async () => {
    try {
      await usersApi.deleteAvatar();
      setUser((prev) => ({ ...prev, avatarUrl: null }));
      toast.success('Profile photo removed');
    } catch (err) {
      toast.error('Remove failed', extractApiError(err));
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!isStrongPassword(pwForm.newPassword)) {
      toast.error('Weak password', 'Use 10+ chars with upper, lower, number, and symbol.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('Password mismatch', 'Confirm password must match.');
      return;
    }
    setChangingPw(true);
    try {
      const fn = user?.role === ROLES.ADMIN ? adminAuthApi.changePassword : authApi.changePassword;
      await fn({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      toast.success('Password updated', 'Existing sessions rotated.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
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
      await uploadsApi.getAuth().catch(() => null);
      await uploadsApi.uploadImage(file, 'general', 'profile_media');
      toast.success('Media asset uploaded');
      const res = await uploadsApi.list({ limit: 20 });
      setMediaAssets(res.data?.files || []);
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

  return (
    <div className="space-y-6">
      <PageHeader badge="SELF-SERVICE" title="Profile, Security & Assets" description="Manage your profile, password rotation, submitted inquiries, and uploaded ImageKit assets." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-6">
          <div className="flex flex-wrap items-center gap-4 pb-5 border-b border-surface-border dark:border-white/10">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="h-14 w-14 rounded-2xl object-cover border border-brand-cyan/30" />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-cyan/15 font-display text-lg font-bold text-brand-cyan">
                {(user?.name || 'LC').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-brand-cyan/10 px-3.5 py-2 text-xs font-semibold text-brand-azure dark:text-brand-sky hover:bg-brand-cyan/20 transition">
                <Upload className="h-3.5 w-3.5" /> Upload Avatar
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={handleAvatarUpload} />
              </label>
              {user?.avatarUrl && (
                <Button size="sm" variant="ghost" onClick={handleAvatarDelete}>
                  <Trash2 className="h-3.5 w-3.5 text-rose-500" /> Remove
                </Button>
              )}
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              <Input label="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Organisation Name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              <Input label="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
            </div>
            <Input label="Skills (comma-separated)" value={form.skillsText} onChange={(e) => setForm({ ...form, skillsText: e.target.value })} />
            <Input label="LinkedIn URL" value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} />
            <Textarea label="Bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            <Button type="submit" variant="primary" loading={saving}>Save Changes</Button>
          </form>
        </Card>

        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-brand-cyan" /> Change Password
            </h2>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <Input label="Current Password *" type="password" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
              <Input label="New Password *" type="password" required minLength={10} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
              <Input label="Confirm Password *" type="password" required value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} />
              <Button type="submit" variant="secondary" loading={changingPw}>Update Password</Button>
            </form>
          </Card>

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

          <Card className="p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white flex items-center gap-2">
              <Inbox className="h-4 w-4 text-brand-cyan" /> My Submitted Inquiries ({myInquiries.length})
            </h2>
            {myInquiries.length === 0 ? (
              <p className="text-xs text-slate-500">No inquiries matched to your email or account.</p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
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
