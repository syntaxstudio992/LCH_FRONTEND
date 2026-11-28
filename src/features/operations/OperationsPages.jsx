import { useEffect, useState } from 'react';
import {
  CheckSquare,
  Users,
  Layers,
  BarChart3,
  Download,
  Star,
  Plus,
  Eye,
  Trash2,
  Upload,
  Send,
  Pencil,
  RefreshCw,
} from 'lucide-react';
import { projectsApi, reportsApi, servicesApi, specialistsApi, tasksApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { INTERNAL_ROLES, ROLES, VERTICALS } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';
import { isRenderableMedia, validatePhoneNumber, validateUploadFile } from '../../utils/security';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  PhoneInput,
  Select,
  Skeleton,
  StatusBadge,
  TableSkeleton,
  Textarea,
} from '../../components/ui/Primitives';

export function TasksPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [form, setForm] = useState({
    projectId: '',
    title: '',
    description: '',
    type: 'development',
    priority: 'medium',
    dueDate: '',
  });
  const isInternal = INTERNAL_ROLES.includes(user?.role);

  const load = () => {
    setLoading(true);
    tasksApi
      .list()
      .then((res) => {
        const list = res.data?.tasks ?? res.data;
        setTasks(Array.isArray(list) ? list : []);
      })
      .catch((err) => toast.error('Failed to load tasks', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    if (isInternal) {
      projectsApi.list({ limit: 50 }).then((res) => setProjects(Array.isArray(res.data?.projects) ? res.data.projects : [])).catch(() => {});
    }
  }, [isInternal]);

  useEffect(() => {
    const onRefresh = () => load();
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, []);

  const openDetail = async (id) => {
    try {
      const res = await tasksApi.get(id);
      setDetail(res.data?.task || res.data);
    } catch (err) {
      toast.error('Unable to open task', extractApiError(err));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.projectId) {
      toast.error('Select project', 'Choose a linked project for this task.');
      return;
    }
    if (form.title.trim().length < 2) {
      toast.error('Invalid title', 'Task title must be at least 2 characters.');
      return;
    }
    let dueIso = null;
    if (form.dueDate) {
      const ts = Date.parse(form.dueDate);
      if (Number.isNaN(ts)) {
        toast.error('Invalid due date', 'Enter a valid due date.');
        return;
      }
      dueIso = new Date(ts).toISOString();
    }
    try {
      await tasksApi.create({
        projectId: form.projectId,
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        type: form.type,
        priority: form.priority,
        dueDate: dueIso,
      });
      toast.success('Task created');
      setCreateOpen(false);
      setForm({ projectId: projects[0]?._id || '', title: '', description: '', type: 'development', priority: 'medium', dueDate: '' });
      load();
    } catch (err) {
      toast.error('Create failed', extractApiError(err));
    }
  };

  const toggleStatus = async (task, nextStatus) => {
    const next = nextStatus || (task.status === 'done' ? 'in_progress' : 'done');
    try {
      await tasksApi.update(task._id, { status: next });
      toast.success(`Task marked ${next.replace('_', ' ')}`);
      if (detail?._id === task._id) openDetail(task._id);
      load();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await tasksApi.remove(id);
      toast.success('Task deleted');
      setDetail(null);
      load();
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !detail) return;
    try {
      const res = await tasksApi.addComment(detail._id, commentText.trim());
      setDetail((prev) => ({ ...(prev || {}), ...(res.data?.task || {}) }));
      setCommentText('');
      toast.success('Comment added');
    } catch (err) {
      toast.error('Comment failed', extractApiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        badge="EXECUTION"
        title="Project Tasks"
        description="Granular deliverables assigned across delivery leads and specialists."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {user?.role === ROLES.ADMIN && (
              <Button variant="secondary" size="sm" onClick={load} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
            )}
            {isInternal && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                setForm((f) => (f.projectId || !projects[0]?._id ? f : { ...f, projectId: projects[0]._id }));
                setCreateOpen(true);
              }}
            >
                <Plus className="h-4 w-4" /> New Task
              </Button>
            )}
          </div>
        }
      />

      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : tasks.length === 0 ? (
        <EmptyState icon={CheckSquare} title="No tasks assigned" description="Tasks created inside project workspaces will appear here." />
      ) : (
        <Card className="divide-y divide-surface-border dark:divide-white/10">
          {tasks.map((t) => (
            <div key={t._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-surface-canvas/60 dark:hover:bg-white/5">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={t.status} />
                  <span className="font-mono text-[11px] uppercase text-slate-400">{t.priority} priority</span>
                </div>
                <p className="mt-1 font-semibold text-sm text-obsidian-900 dark:text-white">{t.title}</p>
                <p className="text-xs text-slate-500">
                  {t.projectId?.title || 'Project'} • Assignee: {t.assignee?.name || 'Unassigned'} • Due {formatDate(t.dueDate)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button size="sm" variant="secondary" onClick={() => openDetail(t._id)}>
                  <Eye className="h-3.5 w-3.5" /> Inspect
                </Button>
                <Button size="sm" variant={t.status === 'done' ? 'secondary' : 'primary'} onClick={() => toggleStatus(t)}>
                  {t.status === 'done' ? 'Reopen' : 'Mark Done'}
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Task">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Select label="Project *" required value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
            <option value="">Select project</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.code} — {p.title}</option>)}
          </Select>
          <Input label="Task Title *" required minLength={2} maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="development">Development</option>
              <option value="design">Design</option>
              <option value="content">Content</option>
              <option value="seo">SEO</option>
              <option value="ads">Ads</option>
              <option value="catalogue">Catalogue</option>
              <option value="order_ops">Order Ops</option>
              <option value="recruitment">Recruitment</option>
              <option value="other">Other</option>
            </Select>
            <Select label="Priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
            <Input label="Due Date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </div>
          <Textarea label="Description" maxLength={3000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Button type="submit" variant="primary" className="w-full">Create Task</Button>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? detail.title : 'Task'}>
        {detail && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusBadge status={detail.status} />
                <span className="font-mono uppercase text-slate-400">{detail.type} • {detail.priority}</span>
              </div>
              {isInternal && (
                <Button size="sm" variant="danger" onClick={() => handleDelete(detail._id)}>
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              )}
            </div>
            {detail.description && <p className="text-slate-600 dark:text-slate-300">{detail.description}</p>}
            <div className="flex flex-wrap gap-1.5">
              {['todo', 'in_progress', 'review', 'done', 'blocked'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => toggleStatus(detail, st)}
                  className={`rounded px-2.5 py-1 text-[11px] font-semibold capitalize border ${
                    detail.status === st
                      ? 'border-brand-cyan bg-brand-cyan/10 text-obsidian-900 dark:text-white'
                      : 'border-surface-border text-slate-500 dark:border-white/10'
                  }`}
                >
                  {st.replace('_', ' ')}
                </button>
              ))}
            </div>
            <div className="border-t border-surface-border pt-3 dark:border-white/10 space-y-2">
              <p className="font-semibold uppercase text-slate-500">Comments ({detail.comments?.length || 0})</p>
              <div className="max-h-36 overflow-y-auto space-y-2">
                {(detail.comments || []).map((c, idx) => (
                  <div key={c._id || idx} className="rounded border border-surface-border p-2 dark:border-white/10">
                    <p className="text-obsidian-800 dark:text-slate-200">{c.text}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddComment} className="flex gap-2">
                <input
                  type="text"
                  maxLength={2000}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  aria-label="Task comment"
                  className="flex-1 rounded-lg border border-surface-border px-3 py-1.5 text-xs dark:bg-obsidian-950 dark:border-white/15 dark:text-white"
                />
                <Button type="submit" size="sm" variant="primary"><Send className="h-3.5 w-3.5" /></Button>
              </form>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function SpecialistsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [specialists, setSpecialists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    type: 'freelancer',
    vertical: 'it',
    skills: '',
    portfolioLink: '',
    rateAmount: '',
    agreementSigned: true,
  });
  const [perfForm, setPerfForm] = useState({ projectsCompleted: 0, avgRating: 0, onTimePercent: 0 });
  const [availForm, setAvailForm] = useState({ availability: 'available', verificationStatus: 'verified' });
  const canManage = [ROLES.ADMIN, ROLES.DELIVERY_LEAD].includes(user?.role);

  const load = () => {
    setLoading(true);
    specialistsApi
      .list()
      .then((res) => {
        const list = res.data?.specialists ?? res.data;
        setSpecialists(Array.isArray(list) ? list : []);
      })
      .catch((err) => toast.error('Failed to load specialists', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const onRefresh = () => load();
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, []);

  const openSpecialist = async (id) => {
    try {
      const res = await specialistsApi.get(id);
      const sp = res.data?.specialist || res.data;
      setDetail(sp);
      setPerfForm({
        projectsCompleted: sp.performance?.projectsCompleted ?? 0,
        avgRating: sp.performance?.avgRating ?? 0,
        onTimePercent: sp.performance?.onTimePercent ?? 0,
      });
      setAvailForm({
        availability: sp.availability || 'available',
        verificationStatus: sp.verificationStatus || 'unverified',
      });
    } catch (err) {
      toast.error('Unable to open specialist', extractApiError(err));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error('Invalid name', 'Specialist name must be at least 2 characters.');
      return;
    }
    const skills = form.skills.split(',').map((s) => s.trim()).filter(Boolean);
    if (!skills.length) {
      toast.error('Skills required', 'Provide at least one skill.');
      return;
    }
    const cleanLink = form.portfolioLink.trim();
    if (cleanLink && !isSafeHttpUrl(cleanLink)) {
      toast.error('Invalid portfolio URL', 'Use a valid https:// or http:// URL.');
      return;
    }
    const phoneCheck = validatePhoneNumber(form.phone, { required: false });
    if (!phoneCheck.valid) {
      toast.error('Invalid phone number', phoneCheck.error);
      return;
    }
    try {
      await specialistsApi.create({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: phoneCheck.normalized || undefined,
        type: form.type,
        verticals: [form.vertical],
        skills,
        portfolioLinks: cleanLink ? [cleanLink] : [],
        rateInfo: { model: 'retainer', amount: Number(form.rateAmount || 0), currency: 'INR' },
        agreementSigned: Boolean(form.agreementSigned),
      });
      toast.success('Specialist registered');
      setCreateOpen(false);
      setForm({ name: '', email: '', phone: '', type: 'freelancer', vertical: 'it', skills: '', portfolioLink: '', rateAmount: '', agreementSigned: true });
      load();
    } catch (err) {
      toast.error('Registration failed', extractApiError(err));
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const res = await specialistsApi.update(detail._id, { availability: availForm.availability });
      setDetail((prev) => ({ ...(prev || {}), ...(res.data?.specialist || {}) }));
      toast.success('Availability updated');
      load();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const handlePhotoUpload = async (file) => {
    if (!file || !detail) return;
    const check = await validateUploadFile(file, 'image');
    if (!check.valid) {
      toast.error('Invalid image', check.error);
      return;
    }
    try {
      const res = await specialistsApi.uploadPhoto(detail._id, file);
      setDetail((prev) => ({ ...(prev || {}), ...(res.data?.specialist || {}) }));
      toast.success('Photo updated');
      load();
    } catch (err) {
      toast.error('Upload failed', extractApiError(err));
    }
  };

  const handleDeletePhoto = async () => {
    if (!detail) return;
    try {
      const res = await specialistsApi.deletePhoto(detail._id);
      setDetail((prev) => ({ ...(prev || {}), ...(res.data?.specialist || {}), photo: null }));
      toast.success('Photo removed');
      load();
    } catch (err) {
      toast.error('Delete photo failed', extractApiError(err));
    }
  };

  const verifySpecialist = async (id) => {
    try {
      await specialistsApi.evaluate(id, {
        method: 'portfolio',
        result: 'pass',
        verificationStatus: 'verified',
      });
      toast.success('Specialist verified', 'Eligible for client project assignment.');
      if (detail?._id === id) openSpecialist(id);
      load();
    } catch (err) {
      toast.error('Verification failed', extractApiError(err));
    }
  };

  const handlePerformanceSave = async (e) => {
    e.preventDefault();
    try {
      const res = await specialistsApi.updatePerformance(detail._id, {
        projectsCompleted: Number(perfForm.projectsCompleted),
        avgRating: Number(perfForm.avgRating),
        onTimePercent: Number(perfForm.onTimePercent),
      });
      setDetail((prev) => ({ ...(prev || {}), ...(res.data?.specialist || {}) }));
      toast.success('Performance metrics updated');
      load();
    } catch (err) {
      toast.error('Metrics update failed', extractApiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        badge="CAPABILITY GOVERNANCE"
        title="Specialists Registry"
        description="Vetted salaried resources and specialist partners—verified prior to client assignment."
        actions={
          canManage && (
            <div className="flex flex-wrap items-center gap-2">
              {user?.role === ROLES.ADMIN && (
                <Button variant="secondary" size="sm" onClick={load} disabled={loading}>
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" /> Register Specialist
              </Button>
            </div>
          )
        }
      />

      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : specialists.length === 0 ? (
        <EmptyState icon={Users} title="No specialists registered" description="Add technical or domain specialists to evaluate and assign them." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {specialists.map((s) => (
            <Card key={s._id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <StatusBadge status={s.verificationStatus} />
                  <span className="font-mono text-[11px] uppercase text-slate-400">{s.type}</span>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  {s.photo?.url && (
                    <img src={s.photo.url} alt={s.name} className="h-10 w-10 rounded-full object-cover border border-surface-border" />
                  )}
                  <div>
                    <h3 className="font-display text-base font-bold text-obsidian-900 dark:text-white">{s.name}</h3>
                    <p className="text-xs text-slate-500">{s.email}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(s.skills || []).map((sk) => (
                    <span key={sk} className="rounded-md bg-slate-100 dark:bg-obsidian-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-surface-border dark:border-white/10 flex items-center justify-between text-xs gap-2">
                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 tabular-nums">
                  <Star className="h-3.5 w-3.5 text-amber-500" /> {s.performance?.avgRating || 'New'} • {s.performance?.onTimePercent || 0}% on-time
                </span>
                <div className="flex items-center gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => openSpecialist(s._id)}>
                    <Eye className="h-3.5 w-3.5" /> Profile
                  </Button>
                  {canManage && s.verificationStatus !== 'verified' && (
                    <Button size="sm" variant="primary" onClick={() => verifySpecialist(s._id)}>Verify</Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Register Specialist">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Full Name *" required minLength={2} maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Email *" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <PhoneInput label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Select label="Engagement Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="freelancer">Freelancer</option>
              <option value="partner">Partner</option>
              <option value="salaried">Salaried</option>
              <option value="agency">Agency</option>
            </Select>
            <Select label="Primary Vertical" value={form.vertical} onChange={(e) => setForm({ ...form, vertical: e.target.value })}>
              {Object.values(VERTICALS).map((v) => <option key={v.key} value={v.key}>{v.label}</option>)}
            </Select>
          </div>
          <Input label="Skills (comma-separated) *" required value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Portfolio URL" type="url" value={form.portfolioLink} onChange={(e) => setForm({ ...form, portfolioLink: e.target.value })} />
            <Input label="Rate (INR)" type="number" min={0} step="any" value={form.rateAmount} onChange={(e) => setForm({ ...form, rateAmount: e.target.value })} />
          </div>
          <Button type="submit" variant="primary" className="w-full">Save Specialist</Button>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? detail.name : 'Specialist Profile'}>
        {detail && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-surface-border p-3 dark:border-white/10">
              <div className="flex items-center gap-3">
                <Avatar src={detail.photo?.url} name={detail.name} size="lg" rounded="rounded-full" />
                <div>
                  <p className="font-bold text-obsidian-900 dark:text-white">{detail.name}</p>
                  <p className="text-slate-500">{detail.email} • {detail.type}</p>
                </div>
              </div>
              {canManage && (
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer rounded-lg border border-surface-border px-2.5 py-1.5 font-semibold dark:border-white/15 dark:text-white">
                    <Upload className="inline h-3.5 w-3.5 mr-1" /> Photo
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => {
                        handlePhotoUpload(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {detail.photo?.url && (
                    <Button size="sm" variant="ghost" onClick={handleDeletePhoto}><Trash2 className="h-3.5 w-3.5 text-rose-500" /></Button>
                  )}
                </div>
              )}
            </div>

            {canManage && (
              <>
                <form onSubmit={handleUpdate} className="grid gap-3 sm:grid-cols-2 items-end border-t border-surface-border pt-3 dark:border-white/10">
                  <Select label="Availability" value={availForm.availability} onChange={(e) => setAvailForm({ ...availForm, availability: e.target.value })}>
                    <option value="available">Available</option>
                    <option value="partially">Partially Available</option>
                    <option value="unavailable">Unavailable</option>
                  </Select>
                  <Button type="submit" size="sm" variant="secondary">Update Availability</Button>
                </form>

                <form onSubmit={handlePerformanceSave} className="space-y-3 border-t border-surface-border pt-3 dark:border-white/10">
                  <p className="font-semibold uppercase text-slate-500">Performance Calibration</p>
                  <div className="grid gap-2 grid-cols-3">
                    <Input label="Projects" type="number" min={0} step="1" value={perfForm.projectsCompleted} onChange={(e) => setPerfForm({ ...perfForm, projectsCompleted: e.target.value })} />
                    <Input label="Avg Rating" type="number" step="0.1" min={0} max={5} value={perfForm.avgRating} onChange={(e) => setPerfForm({ ...perfForm, avgRating: e.target.value })} />
                    <Input label="On-Time %" type="number" min={0} max={100} value={perfForm.onTimePercent} onChange={(e) => setPerfForm({ ...perfForm, onTimePercent: e.target.value })} />
                  </div>
                  <div className="flex justify-between gap-2">
                    {detail.verificationStatus !== 'verified' && (
                      <Button type="button" size="sm" variant="secondary" onClick={() => verifySpecialist(detail._id)}>Evaluate & Verify</Button>
                    )}
                    <Button type="submit" size="sm" variant="primary">Save Performance</Button>
                  </div>
                </form>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

export function ServicesAdminPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    vertical: 'it',
    name: '',
    slug: '',
    shortDescription: '',
    description: '',
    deliverablesText: '',
    defaultExclusionsText: '',
    disclaimer: '',
    displayOrder: 1,
    isActive: true,
  });
  const isAdmin = user?.role === ROLES.ADMIN;

  const load = () => {
    setLoading(true);
    servicesApi
      .list()
      .then((res) => {
        const list = res.data?.services ?? res.data;
        setServices(Array.isArray(list) ? list : []);
      })
      .catch((err) => toast.error('Failed to load services', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const onRefresh = () => load();
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      vertical: 'it',
      name: '',
      slug: '',
      shortDescription: '',
      description: '',
      deliverablesText: '',
      defaultExclusionsText: '',
      disclaimer: '',
      displayOrder: services.length + 1,
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = async (srv) => {
    try {
      const res = await servicesApi.get(srv._id);
      const full = res.data?.service || srv;
      setEditingId(full._id);
      setForm({
        vertical: full.vertical || 'it',
        name: full.name || '',
        slug: full.slug || '',
        shortDescription: full.shortDescription || '',
        description: full.description || '',
        deliverablesText: (full.deliverables || []).join('\n'),
        defaultExclusionsText: (full.defaultExclusions || []).join('\n'),
        disclaimer: full.disclaimer || '',
        displayOrder: full.displayOrder ?? 1,
        isActive: Boolean(full.isActive),
      });
      setModalOpen(true);
    } catch (err) {
      toast.error('Unable to inspect service', extractApiError(err));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    const cleanSlug = form.slug.toLowerCase().trim();
    const cleanShort = form.shortDescription.trim();
    if (cleanName.length < 2 || cleanName.length > 120) {
      toast.error('Invalid service name', 'Service name must be between 2 and 120 characters.');
      return;
    }
    if (!/^[a-z0-9-]{2,120}$/.test(cleanSlug)) {
      toast.error('Invalid slug', 'Slug must be 2–120 lowercase letters, numbers, or hyphens.');
      return;
    }
    if (cleanShort.length < 10 || cleanShort.length > 300) {
      toast.error('Invalid short description', 'Short description must be between 10 and 300 characters.');
      return;
    }
    const order = Number(form.displayOrder === '' ? 0 : form.displayOrder);
    if (!Number.isInteger(order) || order < 0 || order > 1000) {
      toast.error('Invalid display order', 'Display order must be a whole number from 0 to 1000.');
      return;
    }
    const deliverables = form.deliverablesText.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 30);
    const defaultExclusions = form.defaultExclusionsText.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 30);
    if (deliverables.some((d) => d.length < 2) || defaultExclusions.some((d) => d.length < 2)) {
      toast.error('Invalid list item', 'Each deliverable or exclusion line must be at least 2 characters.');
      return;
    }
    const payload = {
      vertical: form.vertical,
      name: cleanName,
      slug: cleanSlug,
      shortDescription: cleanShort,
      description: editingId ? form.description.trim() : form.description.trim() || undefined,
      deliverables,
      defaultExclusions,
      disclaimer: editingId ? form.disclaimer.trim() : form.disclaimer.trim() || undefined,
      displayOrder: order,
      isActive: Boolean(form.isActive),
    };
    try {
      if (editingId) {
        await servicesApi.update(editingId, payload);
        toast.success('Service updated');
      } else {
        await servicesApi.create(payload);
        toast.success('Service created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error('Save failed', extractApiError(err));
    }
  };

  const handleToggle = async (srv) => {
    try {
      await servicesApi.toggle(srv._id, !srv.isActive);
      toast.success(`Service ${!srv.isActive ? 'activated' : 'paused'}`);
      load();
    } catch (err) {
      toast.error('Toggle failed', extractApiError(err));
    }
  };

  const handleImageUpload = async (id, file) => {
    if (!file) return;
    const check = await validateUploadFile(file, 'image');
    if (!check.valid) {
      toast.error('Invalid image', check.error);
      return;
    }
    try {
      await servicesApi.uploadImage(id, file);
      toast.success('Service image updated');
      load();
    } catch (err) {
      toast.error('Upload failed', extractApiError(err));
    }
  };

  const handleDeleteImage = async (id) => {
    try {
      await servicesApi.deleteImage(id);
      toast.success('Service image removed');
      load();
    } catch (err) {
      toast.error('Remove image failed', extractApiError(err));
    }
  };

  const handleArchiveService = async (id) => {
    try {
      await servicesApi.remove(id);
      toast.success('Service archived / deleted');
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        badge="CAPABILITY GATING"
        title="Service Catalogue"
        description="Configure public service verticals, deliverables, media thumbnails, and active gating."
        actions={
          isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={load} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
              <Button variant="primary" size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Add Service
              </Button>
            </div>
          )
        }
      />

      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : services.length === 0 ? (
        <EmptyState icon={Layers} title="No services configured" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {services.map((s) => (
            <Card key={s._id} className="p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={s.isActive ? 'active' : 'inactive'} />
                    <span className="font-mono text-[11px] uppercase text-slate-400">{s.vertical}</span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-obsidian-900 dark:text-white">{s.name}</h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{s.shortDescription}</p>
                </div>
                {isRenderableMedia(s.image) && (
                  <img src={s.image.url} alt={s.name} className="h-14 w-20 rounded-lg object-cover border border-surface-border shrink-0" />
                )}
              </div>

              {isAdmin && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-3 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <label className="cursor-pointer rounded-lg border border-surface-border px-2.5 py-1 text-xs font-semibold dark:border-white/15 dark:text-white">
                      <Upload className="inline h-3 w-3 mr-1" /> Cover
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={(e) => {
                          handleImageUpload(s._id, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {s.image?.url && (
                      <Button size="sm" variant="ghost" onClick={() => handleDeleteImage(s._id)}>
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="secondary" onClick={() => openEdit(s)}>
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => handleToggle(s)}>
                      {s.isActive ? 'Pause' : 'Activate'}
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Service' : 'Create Service'}>
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Vertical *" value={form.vertical} onChange={(e) => setForm({ ...form, vertical: e.target.value })}>
              {Object.values(VERTICALS).map((v) => <option key={v.key} value={v.key}>{v.label}</option>)}
            </Select>
            <Input label="Display Order" type="number" min={0} max={1000} step="1" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Service Name *" required minLength={2} maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Slug *" required minLength={2} maxLength={120} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          </div>
          <Input label="Short Description *" required minLength={10} maxLength={300} value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
          <Textarea label="Full Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Textarea label="Deliverables (one per line)" value={form.deliverablesText} onChange={(e) => setForm({ ...form, deliverablesText: e.target.value })} />
          <Textarea label="Default Exclusions (one per line)" value={form.defaultExclusionsText} onChange={(e) => setForm({ ...form, defaultExclusionsText: e.target.value })} />
          <Textarea label="Disclaimer / Working Principle" rows={2} value={form.disclaimer} onChange={(e) => setForm({ ...form, disclaimer: e.target.value })} />
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={Boolean(form.isActive)} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Published / Active in Service Catalogue
          </label>
          <div className="flex justify-between gap-2 pt-2">
            {editingId && (
              <Button type="button" size="sm" variant="danger" onClick={() => handleArchiveService(editingId)}>Archive Service</Button>
            )}
            <Button type="submit" variant="primary" size="sm" className="ml-auto">Save Service</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ReportsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadReports = () => {
    setLoading(true);
    reportsApi
      .summary()
      .then((res) => setData(res.data))
      .catch((err) => toast.error('Failed to load reports', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReports();
  }, []);

  useEffect(() => {
    const onRefresh = () => loadReports();
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, []);

  const sumCounts = (arr) => (arr || []).reduce((acc, item) => acc + Number(item.count || 0), 0);

  const isAdmin = user?.role === ROLES.ADMIN;

  return (
    <div>
      <PageHeader
        badge="ANALYTICS & EXPORTS"
        title="Pipeline Reports"
        description={
          isAdmin
            ? 'Aggregated operational metrics across CRM, proposals, projects, specialists, and recruitment.'
            : 'Aggregated operational metrics across CRM, proposals, projects, and specialists.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <Button variant="secondary" size="sm" onClick={loadReports} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                reportsApi
                  .downloadInquiriesCsv()
                  .catch((err) => toast.error('Export failed', extractApiError(err)))
              }
            >
              <Download className="h-4 w-4" /> Export Inquiries CSV
            </Button>
          </div>
        }
      />
      {loading ? (
        <Skeleton className="h-44 w-full" />
      ) : (
        <div className="space-y-6">
          <div className={`grid gap-4 sm:grid-cols-2 ${isAdmin ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
            {[
              { label: 'Total Inquiries', val: sumCounts(data?.inquiriesByStatus) },
              { label: 'Total Proposals', val: sumCounts(data?.proposalsByStatus) },
              { label: 'Tracked Projects', val: sumCounts(data?.projectsByHealth) },
              ...(isAdmin ? [{ label: 'Open Requisitions', val: data?.openJobsCount ?? 0 }] : []),
            ].map((m) => (
              <Card key={m.label} className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>{m.label}</span>
                  <BarChart3 className="h-4 w-4 text-brand-cyan" />
                </div>
                <p className="mt-3 font-display text-2xl font-bold text-obsidian-900 dark:text-white tabular-nums">{m.val}</p>
              </Card>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {[
              { title: 'Inquiries by Status', list: data?.inquiriesByStatus },
              { title: 'Projects by Health', list: data?.projectsByHealth },
              ...(isAdmin
                ? [{ title: 'Applications by Stage', list: data?.applicationsByStage }]
                : [{ title: 'Proposals by Status', list: data?.proposalsByStatus }]),
              { title: 'Specialists Verification', list: data?.specialistsByVerification },
            ].map((group) => (
              <Card key={group.title} className="p-5">
                <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white mb-3">{group.title}</h3>
                <div className="space-y-2">
                  {(group.list || []).length === 0 ? (
                    <p className="text-xs text-slate-400">No entries recorded.</p>
                  ) : (
                    group.list.map((entry) => (
                      <div key={entry._id} className="flex items-center justify-between text-xs border-b border-surface-border pb-1.5 dark:border-white/10">
                        <span className="capitalize text-slate-600 dark:text-slate-300">{String(entry._id || 'unknown').replace(/_/g, ' ')}</span>
                        <span className="font-mono font-semibold text-obsidian-900 dark:text-white">{entry.count}</span>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
