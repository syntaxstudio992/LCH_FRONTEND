import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, ArrowRight, Plus } from 'lucide-react';
import { clientsApi, projectsApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { INTERNAL_ROLES, VERTICALS } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';
import {
  Button,
  Card,
  CodeBadge,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge,
  Textarea,
} from '../../components/ui/Primitives';

export function ProjectsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verticalFilter, setVerticalFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    clientId: '',
    title: '',
    vertical: 'it',
    description: '',
    milestoneTitle: '',
    milestoneAmount: '',
    milestoneDueDate: '',
    supportTerms: '',
  });
  const isInternal = INTERNAL_ROLES.includes(user?.role);

  const load = () => {
    setLoading(true);
    const params = verticalFilter ? { vertical: verticalFilter } : {};
    projectsApi
      .list(params)
      .then((res) => {
        const list = res.data?.projects ?? res.data;
        setProjects(Array.isArray(list) ? list : []);
      })
      .catch((err) => toast.error('Failed to load projects', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    if (isInternal) {
      clientsApi.list({ limit: 50 }).then((res) => setClients(Array.isArray(res.data?.clients) ? res.data.clients : [])).catch(() => {});
    }
  }, [verticalFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.clientId) {
      toast.error('Select client', 'Choose a client organisation for this project.');
      return;
    }
    if (form.title.trim().length < 3 || form.milestoneTitle.trim().length < 2) {
      toast.error('Incomplete project fields', 'Title (min 3 chars) and initial milestone title (min 2 chars) are required.');
      return;
    }
    let dueIso = null;
    if (form.milestoneDueDate) {
      const ts = Date.parse(form.milestoneDueDate);
      if (Number.isNaN(ts)) {
        toast.error('Invalid due date', 'Enter a valid milestone due date.');
        return;
      }
      dueIso = new Date(ts).toISOString();
    }
    try {
      await projectsApi.create({
        clientId: form.clientId,
        title: form.title.trim(),
        vertical: form.vertical,
        description: form.description.trim() || undefined,
        supportTerms: form.supportTerms.trim() || undefined,
        milestones: [
          {
            title: form.milestoneTitle.trim(),
            amount: Number(form.milestoneAmount || 0),
            dueDate: dueIso,
          },
        ],
      });
      toast.success('Project created');
      setOpen(false);
      setForm({
        clientId: clients[0]?._id || '',
        title: '',
        vertical: 'it',
        description: '',
        milestoneTitle: '',
        milestoneAmount: '',
        milestoneDueDate: '',
        supportTerms: '',
      });
      load();
    } catch (err) {
      toast.error('Creation failed', extractApiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        badge="DELIVERY WORKSPACE"
        title="Projects"
        description="Track milestones, verified specialist teams, content calendars, operational summaries, and final handovers."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={verticalFilter}
              onChange={(e) => setVerticalFilter(e.target.value)}
              className="rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-medium dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
            >
              <option value="">All Verticals</option>
              {Object.values(VERTICALS).map((v) => (
                <option key={v.key} value={v.key}>{v.label}</option>
              ))}
            </select>
            {isInternal && (
              <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
                <Plus className="h-4 w-4" /> Create Project
              </Button>
            )}
          </div>
        }
      />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => <Skeleton key={i} className="h-48 w-full" />)}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState icon={FolderKanban} title="No projects yet" description="Projects are initialized automatically on proposal approval or created directly by staff." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {projects.map((p) => {
            const v = VERTICALS[p.vertical] || VERTICALS.it;
            const totalMs = p.milestones?.length || 0;
            const doneMs = p.milestones?.filter((m) => m.status === 'approved').length || 0;
            const pct = totalMs ? Math.round((doneMs / totalMs) * 100) : 0;

            return (
              <Link key={p._id} to={`/app/projects/${p._id}`}>
                <Card hoverable className={`h-full p-6 border-l-4 ${v.borderAccent}`}>
                  <div className="flex items-center justify-between gap-2">
                    <CodeBadge code={p.code} />
                    <div className="flex items-center gap-2">
                      <StatusBadge status={p.health} />
                      <StatusBadge status={p.status} />
                    </div>
                  </div>
                  <h2 className="mt-3 font-display text-lg font-bold text-obsidian-900 dark:text-white">{p.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">{p.clientId?.companyName || 'Client Organisation'}</p>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 line-clamp-2">{p.description}</p>

                  <div className="mt-5">
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-500">Milestones ({doneMs}/{totalMs})</span>
                      <span className="font-mono font-semibold text-obsidian-900 dark:text-white tabular-nums">{pct}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-obsidian-800 overflow-hidden">
                      <div className="h-full rounded-full bg-brand-cyan transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-surface-border dark:border-white/10 flex items-center justify-between text-xs text-slate-500">
                    <span>Target End: {formatDate(p.endDate)}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-brand-azure dark:text-brand-sky">
                      Open Workspace <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Project Directly">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Select label="Client Organisation *" required value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
            <option value="">Select client</option>
            {clients.map((c) => <option key={c._id} value={c._id}>{c.code} — {c.companyName}</option>)}
          </Select>
          <Input label="Project Title *" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Select label="Service Vertical *" value={form.vertical} onChange={(e) => setForm({ ...form, vertical: e.target.value })}>
            {Object.values(VERTICALS).map((v) => <option key={v.key} value={v.key}>{v.label}</option>)}
          </Select>
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Initial Milestone *" required value={form.milestoneTitle} onChange={(e) => setForm({ ...form, milestoneTitle: e.target.value })} />
            <Input label="Amount (INR)" type="number" min={0} value={form.milestoneAmount} onChange={(e) => setForm({ ...form, milestoneAmount: e.target.value })} />
            <Input label="Due Date" type="date" value={form.milestoneDueDate} onChange={(e) => setForm({ ...form, milestoneDueDate: e.target.value })} />
          </div>
          <Input label="Support Terms" value={form.supportTerms} onChange={(e) => setForm({ ...form, supportTerms: e.target.value })} />
          <Button type="submit" variant="primary" className="w-full">Launch Project</Button>
        </form>
      </Modal>
    </div>
  );
}
