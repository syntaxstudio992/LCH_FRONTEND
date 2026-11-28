import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Download,
  Send,
  CheckCircle2,
  RotateCcw,
  Plus,
  Eye,
  Pencil,
  GitBranch,
  XCircle,
} from 'lucide-react';
import { clientsApi, proposalsApi, publicApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { ROLES } from '../../utils/constants';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  Button,
  Card,
  CodeBadge,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  TableSkeleton,
  Textarea,
} from '../../components/ui/Primitives';

export function ProposalsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [proposals, setProposals] = useState([]);
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderMode, setBuilderMode] = useState('create');
  const [targetId, setTargetId] = useState(null);
  const sendOnSaveRef = useRef(false);
  const [detail, setDetail] = useState(null);
  const [respondTarget, setRespondTarget] = useState(null);
  const [clientNotes, setClientNotes] = useState('');
  const [form, setForm] = useState({
    clientId: '',
    title: '',
    services: [],
    brief: '',
    scopeText: '',
    exclusionsText: '',
    deliverableTitle: 'Milestone Deliverable',
    deliverableDescription: '',
    deliverableCriteria: 'Client UAT sign-off',
    extraDeliverables: [],
    timelineDays: 30,
    model: 'fixed',
    amount: 75000,
    taxPercent: 18,
  });

  const isClient = user?.role === ROLES.CLIENT;
  const isStaff = [ROLES.ADMIN, ROLES.DELIVERY_LEAD, ROLES.RECRUITER].includes(user?.role);

  const load = () => {
    setLoading(true);
    const params = statusFilter ? { status: statusFilter } : {};
    proposalsApi
      .list(params)
      .then((res) => {
        const list = res.data?.proposals ?? res.data;
        setProposals(Array.isArray(list) ? list : []);
      })
      .catch((err) => toast.error('Failed to load proposals', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    if (isStaff) {
      clientsApi.list({ limit: 50 }).then((res) => setClients(Array.isArray(res.data?.clients) ? res.data.clients : [])).catch(() => {});
      publicApi.getServices().then((res) => setServices(Array.isArray(res.data?.services) ? res.data.services : [])).catch(() => {});
    }
  }, [statusFilter]);

  const openCreateModal = () => {
    setBuilderMode('create');
    setTargetId(null);
    setForm({
      clientId: clients[0]?._id || '',
      title: '',
      services: services[0]?._id ? [services[0]._id] : [],
      brief: '',
      scopeText: '',
      exclusionsText: '',
      deliverableTitle: '',
      deliverableDescription: '',
      deliverableCriteria: '',
      extraDeliverables: [],
      timelineDays: 30,
      model: 'fixed',
      amount: '',
      taxPercent: 18,
    });
    setBuilderOpen(true);
  };

  const openEditOrReviseModal = async (prp, mode) => {
    try {
      const res = await proposalsApi.get(prp._id);
      const full = res.data?.proposal || prp;
      setBuilderMode(mode);
      setTargetId(full._id);
      setForm({
        clientId: full.clientId?._id || full.clientId || '',
        title: full.title || '',
        services: (full.services || []).map((s) => s._id || s),
        brief: full.brief || '',
        scopeText: (full.scope || []).join('\n'),
        exclusionsText: (full.exclusions || []).join('\n'),
        deliverableTitle: full.deliverables?.[0]?.title || 'Milestone Deliverable',
        deliverableDescription: full.deliverables?.[0]?.description || '',
        deliverableCriteria: full.deliverables?.[0]?.acceptanceCriteria || '',
        extraDeliverables: (full.deliverables || []).slice(1).map((d) => ({
          title: d.title,
          ...(d.description ? { description: d.description } : {}),
          ...(d.acceptanceCriteria ? { acceptanceCriteria: d.acceptanceCriteria } : {}),
        })),
        timelineDays: full.timelineDays ?? 30,
        model: full.commercials?.model || 'fixed',
        amount: full.commercials?.amount ?? 0,
        taxPercent: full.commercials?.taxPercent ?? 18,
      });
      setBuilderOpen(true);
    } catch (err) {
      toast.error('Failed to open proposal', extractApiError(err));
    }
  };

  const handleSaveProposal = async (e) => {
    e.preventDefault();
    const sendImmediately = sendOnSaveRef.current;
    sendOnSaveRef.current = false;
    const scopeLines = form.scopeText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const exclusions = form.exclusionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (builderMode === 'create' && !form.clientId) {
      toast.error('Select client', 'Choose a client organisation for this proposal.');
      return;
    }
    if (!form.services.length) {
      toast.error('Select service', 'Choose at least one active service vertical.');
      return;
    }
    if (form.title.trim().length < 3 || form.brief.trim().length < 10) {
      toast.error('Incomplete details', 'Title (min 3 chars) and executive brief (min 10 chars) are required.');
      return;
    }

    const parsedDays = form.timelineDays === '' || form.timelineDays === null ? undefined : Number(form.timelineDays);
    if (parsedDays !== undefined && (!Number.isFinite(parsedDays) || parsedDays < 1 || parsedDays > 1095)) {
      toast.error('Invalid timeline', 'Timeline days must be between 1 and 1095.');
      return;
    }

    const parsedAmount = Number(form.amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
      toast.error('Invalid amount', 'Enter a valid non-negative amount.');
      return;
    }

    const parsedTax = form.taxPercent === '' || form.taxPercent === null || form.taxPercent === undefined
      ? 18
      : Number(form.taxPercent);
    if (!Number.isFinite(parsedTax) || parsedTax < 0 || parsedTax > 100) {
      toast.error('Invalid tax percentage', 'GST % must be between 0 and 100.');
      return;
    }

    const primaryDeliverable = {
      title: form.deliverableTitle.trim() || 'Deliverable',
      ...(form.deliverableDescription?.trim() ? { description: form.deliverableDescription.trim() } : {}),
      ...(form.deliverableCriteria?.trim() ? { acceptanceCriteria: form.deliverableCriteria.trim() } : {}),
    };

    const payload = {
      title: form.title.trim(),
      brief: form.brief.trim(),
      scope: scopeLines.length ? scopeLines : ['Project scope as agreed'],
      ...(exclusions.length ? { exclusions } : builderMode !== 'create' ? { exclusions: [] } : {}),
      deliverables: [primaryDeliverable, ...(form.extraDeliverables || [])],
      ...(parsedDays !== undefined ? { timelineDays: parsedDays } : {}),
      commercials: {
        model: form.model,
        currency: 'INR',
        amount: parsedAmount,
        taxPercent: parsedTax,
      },
    };

    try {
      let savedProposal = null;
      if (builderMode === 'create') {
        const res = await proposalsApi.create({
          ...payload,
          clientId: form.clientId,
          services: form.services,
        });
        savedProposal = res?.data?.proposal;
      } else if (builderMode === 'edit') {
        const res = await proposalsApi.update(targetId, payload);
        savedProposal = res?.data?.proposal;
      } else {
        const res = await proposalsApi.revise(targetId, payload);
        savedProposal = res?.data?.proposal;
      }

      if (savedProposal?._id) {
        setTargetId(savedProposal._id);
        setBuilderMode('edit');
      }

      if (sendImmediately && savedProposal?._id) {
        try {
          await proposalsApi.send(savedProposal._id);
          toast.success('Proposal saved & sent to client');
        } catch (sendErr) {
          toast.error('Saved as draft, send failed', extractApiError(sendErr));
          load();
          return;
        }
      } else {
        toast.success(
          builderMode === 'create'
            ? 'Draft proposal created'
            : builderMode === 'edit'
            ? 'Draft proposal updated'
            : 'New proposal revision created'
        );
      }
      setBuilderOpen(false);
      load();
    } catch (err) {
      toast.error('Save failed', extractApiError(err));
    }
  };

  const handleOpenDetail = async (id) => {
    try {
      const res = await proposalsApi.get(id);
      setDetail(res.data?.proposal || res.data);
    } catch (err) {
      toast.error('Unable to fetch proposal', extractApiError(err));
    }
  };

  const handleClientDecision = async (id, decision, note = '') => {
    try {
      const res = await proposalsApi.respond(id, { decision, note: note || undefined });
      toast.success(
        decision === 'approve' ? 'Proposal Approved' : 'Response Recorded',
        decision === 'approve' ? 'A new Project workspace has been initialized.' : undefined
      );
      setRespondTarget(null);
      setClientNotes('');
      if (detail?._id === id) {
        setDetail(res?.data?.proposal || null);
      }
      load();
    } catch (err) {
      toast.error('Action failed', extractApiError(err));
    }
  };

  const handleSend = async (id) => {
    try {
      await proposalsApi.send(id);
      toast.success('Proposal sent to client');
      load();
    } catch (err) {
      toast.error('Failed to send', extractApiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        badge="COMMERCIALS & SCOPE"
        title="Proposals"
        description="Versioned scope, exclusions, deliverables, PDF exports, and milestone approvals."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-medium dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
            >
              <option value="">All Statuses</option>
              {!isClient && <option value="draft">Draft</option>}
              <option value="sent">Sent</option>
              <option value="approved">Approved</option>
              <option value="revision_requested">Revision Requested</option>
              <option value="rejected">Rejected</option>
            </select>
            {isStaff && (
              <Button variant="primary" size="sm" onClick={openCreateModal}>
                <Plus className="h-4 w-4" /> New Draft Proposal
              </Button>
            )}
          </div>
        }
      />

      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : proposals.length === 0 ? (
        <EmptyState icon={FileText} title="No proposals found" description="Proposals shared with your organisation will appear here." />
      ) : (
        <div className="space-y-4">
          {proposals.map((prp) => (
            <Card key={prp._id} className="p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <CodeBadge code={prp.code} />
                    <span className="font-mono text-[11px] text-slate-400">v{prp.version || 1}</span>
                    <StatusBadge status={prp.status} />
                  </div>
                  <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">{prp.title}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{prp.brief}</p>
                  <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-500">
                    <span>Client: <strong className="text-obsidian-800 dark:text-slate-200">{prp.clientId?.companyName || '—'}</strong></span>
                    <span>Timeline: <strong className="text-obsidian-800 dark:text-slate-200">{prp.timelineDays || 30} days</strong></span>
                    <span>Created: {formatDate(prp.createdAt)}</span>
                  </div>
                </div>

                <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
                  <div className="text-left lg:text-right">
                    <span className="text-[11px] font-mono uppercase text-slate-400">Commercials</span>
                    <p className="font-display text-xl font-bold text-obsidian-900 dark:text-white tabular-nums">
                      {formatCurrency(prp.commercials?.amount, prp.commercials?.currency)}
                    </p>
                    <span className="text-[11px] text-slate-500">
                      +{prp.commercials?.taxPercent ?? 18}% GST ({prp.commercials?.model || 'fixed'})
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => handleOpenDetail(prp._id)}>
                      <Eye className="h-3.5 w-3.5" /> Details
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        proposalsApi
                          .downloadPdf(prp._id, prp.code)
                          .catch((err) => toast.error('Download failed', extractApiError(err)))
                      }
                    >
                      <Download className="h-3.5 w-3.5" /> PDF
                    </Button>
                    {isStaff && prp.status === 'draft' && (
                      <>
                        <Button variant="secondary" size="sm" onClick={() => openEditOrReviseModal(prp, 'edit')}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button variant="primary" size="sm" onClick={() => handleSend(prp._id)}>
                          <Send className="h-3.5 w-3.5" /> Send to Client
                        </Button>
                      </>
                    )}
                    {isStaff && ['sent', 'revision_requested', 'rejected'].includes(prp.status) && (
                      <Button variant="secondary" size="sm" onClick={() => openEditOrReviseModal(prp, 'revise')}>
                        <GitBranch className="h-3.5 w-3.5" /> Revise
                      </Button>
                    )}
                    {isClient && prp.status === 'sent' && (
                      <>
                        <Button variant="primary" size="sm" onClick={() => handleClientDecision(prp._id, 'approve')}>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => setRespondTarget({ id: prp._id, decision: 'revision_requested' })}>
                          <RotateCcw className="h-3.5 w-3.5" /> Request Revision
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => setRespondTarget({ id: prp._id, decision: 'reject' })}>
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        title={
          builderMode === 'create'
            ? 'New Draft Proposal'
            : builderMode === 'edit'
            ? 'Edit Draft Proposal'
            : 'Create Proposal Revision'
        }
      >
        <form onSubmit={handleSaveProposal} className="space-y-3.5">
          {builderMode === 'create' && (
            <>
              <Select label="Client Organisation *" required value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
                <option value="">Select client</option>
                {clients.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.code} — {c.companyName}{c.contacts?.[0]?.email ? ` (${c.contacts[0].email})` : ''}
                  </option>
                ))}
              </Select>
              <div>
                <label className="block text-xs font-medium text-obsidian-700 dark:text-slate-300 mb-1.5">Services *</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {services.map((srv) => {
                    const active = form.services.includes(srv._id);
                    return (
                      <button
                        key={srv._id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            services: active
                              ? prev.services.filter((id) => id !== srv._id)
                              : [...prev.services, srv._id],
                          }))
                        }
                        className={`rounded-lg border px-2.5 py-1.5 text-left text-xs ${
                          active ? 'border-brand-cyan bg-brand-cyan/10 font-semibold dark:text-white' : 'border-surface-border text-slate-600 dark:border-white/10 dark:text-slate-300'
                        }`}
                      >
                        {srv.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <Input label="Proposal Title *" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Textarea label="Executive Brief *" required value={form.brief} onChange={(e) => setForm({ ...form, brief: e.target.value })} />
          <Textarea label="Scope Items (one per line) *" required value={form.scopeText} onChange={(e) => setForm({ ...form, scopeText: e.target.value })} />
          <Textarea label="Exclusions (one per line)" value={form.exclusionsText} onChange={(e) => setForm({ ...form, exclusionsText: e.target.value })} />

          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Primary Deliverable *" required value={form.deliverableTitle} onChange={(e) => setForm({ ...form, deliverableTitle: e.target.value })} />
            <Input label="Acceptance Criteria" value={form.deliverableCriteria} onChange={(e) => setForm({ ...form, deliverableCriteria: e.target.value })} />
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <Select label="Model" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })}>
              <option value="fixed">Fixed</option>
              <option value="retainer">Retainer</option>
              <option value="per_hire">Per Hire</option>
              <option value="hourly">Hourly</option>
            </Select>
            <Input label="Amount (INR)" type="number" min={0} step="any" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <Input label="GST %" type="number" min={0} max={100} step="any" value={form.taxPercent} onChange={(e) => setForm({ ...form, taxPercent: e.target.value })} />
            <Input label="Days *" type="number" min={1} max={1095} required value={form.timelineDays} onChange={(e) => setForm({ ...form, timelineDays: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Button
              type="submit"
              variant="secondary"
              className="w-full"
              onClick={() => {
                sendOnSaveRef.current = false;
              }}
            >
              {builderMode === 'revise' ? 'Create Revision' : 'Save Draft'}
            </Button>
            {(builderMode === 'create' || builderMode === 'edit') && (
              <Button
                type="submit"
                variant="primary"
                className="w-full"
                onClick={() => {
                  sendOnSaveRef.current = true;
                }}
              >
                <Send className="h-3.5 w-3.5" /> Save &amp; Send
              </Button>
            )}
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `${detail.code} (v${detail.version || 1})` : 'Proposal'}>
        {detail && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-surface-border pb-3 dark:border-white/10">
              <div>
                <h3 className="font-display text-base font-bold text-obsidian-900 dark:text-white">{detail.title}</h3>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{detail.brief}</p>
              </div>
              <StatusBadge status={detail.status} />
            </div>

            {detail.commercials && (
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-surface-canvas p-3 dark:bg-obsidian-950">
                <div>
                  <span className="font-mono text-[10px] uppercase text-slate-400">Commercials</span>
                  <p className="font-bold text-obsidian-900 dark:text-white tabular-nums">
                    {formatCurrency(detail.commercials.amount, detail.commercials.currency)}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase text-slate-400">Model &amp; Tax</span>
                  <p className="font-semibold text-obsidian-800 dark:text-slate-200 capitalize">
                    {detail.commercials.model?.replace('_', ' ')} (+{detail.commercials.taxPercent ?? 18}% GST)
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase text-slate-400">Timeline</span>
                  <p className="font-semibold text-obsidian-800 dark:text-slate-200">{detail.timelineDays || 30} days</p>
                </div>
              </div>
            )}

            <div>
              <p className="font-semibold uppercase text-slate-500 mb-1">Scope</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                {(detail.scope || []).map((item, idx) => <li key={idx}>{item}</li>)}
              </ul>
            </div>
            {detail.exclusions?.length > 0 && (
              <div>
                <p className="font-semibold uppercase text-slate-500 mb-1">Exclusions</p>
                <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400">
                  {detail.exclusions.map((ex, idx) => <li key={idx}>{ex}</li>)}
                </ul>
              </div>
            )}
            {detail.deliverables?.length > 0 && (
              <div>
                <p className="font-semibold uppercase text-slate-500 mb-1">Deliverables</p>
                <div className="space-y-1.5">
                  {detail.deliverables.map((d, i) => (
                    <div key={d._id || i} className="rounded border border-surface-border p-2 dark:border-white/10">
                      <p className="font-semibold text-obsidian-900 dark:text-white">{d.title}</p>
                      {d.acceptanceCriteria && <p className="text-slate-500">Acceptance: {d.acceptanceCriteria}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {detail.paymentMilestones?.length > 0 && (
              <div>
                <p className="font-semibold uppercase text-slate-500 mb-1">Payment Schedule</p>
                <div className="space-y-1">
                  {detail.paymentMilestones.map((pm, i) => (
                    <div key={pm._id || i} className="flex justify-between rounded border border-surface-border px-2.5 py-1.5 dark:border-white/10">
                      <span className="font-medium text-obsidian-800 dark:text-slate-200">{pm.title} {pm.dueOn ? `(${pm.dueOn})` : ''}</span>
                      <span className="font-mono font-semibold text-obsidian-900 dark:text-white">
                        {pm.amount ? formatCurrency(pm.amount, detail.commercials?.currency) : `${pm.percent ?? 0}%`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {detail.clientResponseNote && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
                <span className="font-semibold">Client Feedback Note: </span>{detail.clientResponseNote}
              </div>
            )}
            {detail.disclaimers?.length > 0 && (
              <div className="border-t border-surface-border pt-2.5 text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
                {detail.disclaimers.join(' ')}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(respondTarget)}
        onClose={() => {
          setRespondTarget(null);
          setClientNotes('');
        }}
        title={respondTarget?.decision === 'reject' ? 'Reject Proposal' : 'Request Proposal Revision'}
      >
        {respondTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleClientDecision(respondTarget.id, respondTarget.decision, clientNotes.trim());
            }}
            className="space-y-4"
          >
            <Textarea
              label="Notes / Feedback *"
              required
              minLength={2}
              maxLength={1500}
              value={clientNotes}
              onChange={(e) => setClientNotes(e.target.value)}
            />
            <Button type="submit" variant="primary" className="w-full">Submit Response</Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
