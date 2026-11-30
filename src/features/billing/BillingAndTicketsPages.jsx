import { Fragment, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Receipt, Download, LifeBuoy, Plus, Send, Eye, CreditCard, Pencil, ChevronDown } from 'lucide-react';
import { clientsApi, invoicesApi, projectsApi, ticketsApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { ROLES } from '../../utils/constants';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';
import { EASE_OUT_EXPO, StaggerContainer, StaggerItem } from '../../components/motion/MotionPrimitives';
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

export function InvoicesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [payOpen, setPayOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const [createForm, setCreateForm] = useState({
    clientId: '',
    projectId: '',
    description: '',
    quantity: 1,
    rate: '',
    taxPercent: 18,
    dueDate: '',
    notes: '',
  });
  const [payForm, setPayForm] = useState({ amount: 0, method: 'NEFT', reference: '' });
  const [editForm, setEditForm] = useState({ taxPercent: 18, dueDate: '', notes: '', status: 'sent' });
  const [backendRestricted, setBackendRestricted] = useState(false);
  const [expandedInvoiceId, setExpandedInvoiceId] = useState(null);

  const isAdmin = user?.role === ROLES.ADMIN;
  const isUser = user?.role === ROLES.USER;
  const canAccessInvoices = user?.role === ROLES.ADMIN || user?.role === ROLES.CLIENT;

  const load = () => {
    if (!canAccessInvoices) {
      setBackendRestricted(true);
      setInvoices([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setBackendRestricted(false);
    const reqs = [invoicesApi.list()];
    if (isAdmin) reqs.push(invoicesApi.summary());
    Promise.all(reqs)
      .then(([listRes, sumRes]) => {
        const list = listRes.data?.invoices ?? listRes.data;
        setInvoices(Array.isArray(list) ? list : []);
        if (sumRes) setSummary(sumRes.data);
      })
      .catch((err) => {
        if (err?.response?.status === 403) {
          setBackendRestricted(true);
          setInvoices([]);
          if (isUser) {
            toast.error('This feature is currently unavailable.', 'Invoices & billing access requires a Client organisation account on the backend API.');
          }
        } else {
          toast.error('Failed to load invoices', extractApiError(err));
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    if (isAdmin) {
      clientsApi.list({ limit: 50 }).then((res) => setClients(Array.isArray(res.data?.clients) ? res.data.clients : [])).catch(() => {});
      projectsApi.list({ limit: 50 }).then((res) => setProjects(Array.isArray(res.data?.projects) ? res.data.projects : [])).catch(() => {});
    }
  }, [isAdmin, canAccessInvoices]);

  const openDetail = async (id) => {
    try {
      const res = await invoicesApi.get(id);
      const inv = res.data?.invoice || res.data;
      setDetail(inv);
      const balance = Math.max(0, Number(inv.total || 0) - Number(inv.amountPaid || 0));
      setPayForm({ amount: balance, method: 'NEFT', reference: '' });
      setEditForm({
        taxPercent: inv.taxPercent ?? 18,
        dueDate: inv.dueDate ? String(inv.dueDate).slice(0, 10) : '',
        notes: inv.notes || '',
        status: inv.status || 'draft',
      });
    } catch (err) {
      toast.error('Unable to inspect invoice', extractApiError(err));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!createForm.clientId || !createForm.projectId) {
      toast.error('Selection required', 'Select both client organisation and project.');
      return;
    }
    const cleanDesc = createForm.description.trim();
    if (cleanDesc.length < 2 || cleanDesc.length > 300) {
      toast.error('Invalid description', 'Line item description must be between 2 and 300 characters.');
      return;
    }
    const dueTs = Date.parse(createForm.dueDate);
    if (!createForm.dueDate || Number.isNaN(dueTs)) {
      toast.error('Invalid due date', 'Provide a valid invoice due date.');
      return;
    }
    try {
      await invoicesApi.create({
        clientId: createForm.clientId,
        projectId: createForm.projectId,
        items: [
          {
            description: cleanDesc,
            quantity: Number(createForm.quantity),
            rate: Number(createForm.rate),
          },
        ],
        taxPercent: createForm.taxPercent === '' ? 18 : Number(createForm.taxPercent),
        dueDate: new Date(dueTs).toISOString(),
        notes: createForm.notes.trim() || undefined,
      });
      toast.success('Invoice created as draft');
      setCreateOpen(false);
      setCreateForm({
        clientId: '',
        projectId: '',
        description: '',
        quantity: 1,
        rate: '',
        taxPercent: 18,
        dueDate: '',
        notes: '',
      });
      load();
    } catch (err) {
      toast.error('Create failed', extractApiError(err));
    }
  };

  const handleUpdateInvoice = async (e) => {
    e.preventDefault();
    if (!detail) return;
    const nextTax = editForm.taxPercent === '' ? (detail.taxPercent ?? 18) : Number(editForm.taxPercent);
    const nextNotes = editForm.notes.trim();
    const origDue = detail.dueDate ? String(detail.dueDate).slice(0, 10) : '';
    let nextDueIso;
    if (editForm.dueDate) {
      const ts = Date.parse(editForm.dueDate);
      if (Number.isNaN(ts)) {
        toast.error('Invalid due date', 'Provide a valid invoice due date.');
        return;
      }
      if (editForm.dueDate !== origDue) {
        nextDueIso = new Date(ts).toISOString();
      }
    }
    const metadataChanged =
      nextTax !== Number(detail.taxPercent ?? 18) ||
      Boolean(nextDueIso) ||
      nextNotes !== (detail.notes || '').trim();
    const statusChanged = editForm.status !== detail.status;
    if (!metadataChanged && !statusChanged) {
      setEditOpen(false);
      return;
    }
    try {
      if (metadataChanged) {
        await invoicesApi.update(detail._id, {
          taxPercent: nextTax,
          ...(nextDueIso ? { dueDate: nextDueIso } : {}),
          notes: nextNotes,
        });
      }
      if (statusChanged) {
        await invoicesApi.updateStatus(detail._id, { status: editForm.status });
      }
      toast.success('Invoice updated');
      setEditOpen(false);
      openDetail(detail._id);
      load();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!detail) return;
    const remainingBalance = Math.max(0, Number(detail.total || 0) - Number(detail.amountPaid || 0));
    const amt = Number(payForm.amount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > remainingBalance + 0.001) {
      toast.error('Invalid amount', `Amount must be between 0.01 and ${remainingBalance.toFixed(2)}.`);
      return;
    }
    const method = payForm.method.trim();
    const reference = payForm.reference.trim();
    if (method.length < 2 || reference.length < 2) {
      toast.error('Incomplete payment details', 'Method and UTR/reference must be at least 2 characters.');
      return;
    }
    try {
      await invoicesApi.recordPayment(detail._id, {
        amount: amt,
        method,
        reference,
      });
      toast.success('Payment recorded');
      setPayOpen(false);
      openDetail(detail._id);
      load();
    } catch (err) {
      toast.error('Payment failed', extractApiError(err));
    }
  };

  const handleSendDraft = async (inv) => {
    try {
      await invoicesApi.updateStatus(inv._id, { status: 'sent' });
      toast.success('Invoice marked sent & visible to client');
      load();
    } catch (err) {
      toast.error('Action failed', extractApiError(err));
    }
  };

  const filteredProjects = createForm.clientId
    ? projects.filter((p) => (p.clientId?._id || p.clientId) === createForm.clientId)
    : projects;

  return (
    <div>
      <PageHeader
        badge="BILLING & COMMERCIALS"
        title="Invoices"
        description="Server-calculated milestone invoices, verified payment ledgers, and downloadable PDFs."
        actions={
          isAdmin && (
            <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Create Invoice
            </Button>
          )
        }
      />

      {isAdmin && summary && (
        <StaggerContainer className="mb-6 grid gap-4 sm:grid-cols-4">
          {[
            { label: 'Total Billed', val: formatCurrency(summary.totalBilled) },
            { label: 'Collected', val: formatCurrency(summary.totalCollected), cls: 'text-emerald-600' },
            { label: 'Pending', val: formatCurrency(summary.pendingAmount), cls: 'text-amber-600' },
            { label: 'Overdue', val: formatCurrency(summary.overdueAmount), cls: 'text-rose-600' },
          ].map((s) => (
            <StaggerItem key={s.label}>
              <Card className="p-4">
                <p className="text-xs font-semibold text-slate-500">{s.label}</p>
                <p className={`mt-2 font-display text-xl font-bold tabular-nums ${s.cls || 'text-obsidian-900 dark:text-white'}`}>
                  {s.val}
                </p>
              </Card>
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}

      {!isAdmin && !loading && invoices.length > 0 && (() => {
        const activeInvoices = invoices.filter((inv) => inv.status !== 'cancelled');
        const totalBilled = activeInvoices.reduce((acc, inv) => acc + Number(inv.total || 0), 0);
        const totalPaid = activeInvoices.reduce((acc, inv) => acc + Number(inv.amountPaid || 0), 0);
        const outstanding = Math.max(0, totalBilled - totalPaid);
        const currency = activeInvoices[0]?.currency || 'INR';
        return (
          <StaggerContainer className="mb-6 grid gap-4 sm:grid-cols-3">
            {[
              { label: 'Total Billed', val: formatCurrency(totalBilled, currency) },
              { label: 'Amount Paid', val: formatCurrency(totalPaid, currency), cls: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Outstanding Balance', val: formatCurrency(outstanding, currency), cls: outstanding > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-obsidian-900 dark:text-white' },
            ].map((s) => (
              <StaggerItem key={s.label}>
                <Card className="p-4">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{s.label}</p>
                  <p className={`mt-2 font-display text-xl font-bold tabular-nums ${s.cls || 'text-obsidian-900 dark:text-white'}`}>
                    {s.val}
                  </p>
                </Card>
              </StaggerItem>
            ))}
          </StaggerContainer>
        );
      })()}

      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : invoices.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={backendRestricted ? 'This feature is currently unavailable.' : 'No invoices yet'}
          description={
            backendRestricted
              ? 'Invoices & billing become available once your account is linked to a Client organisation by an administrator.'
              : 'Milestone invoices will appear here once issued.'
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border bg-surface-canvas text-xs font-semibold uppercase text-slate-500 dark:border-white/10 dark:bg-obsidian-950">
                <tr>
                  <th className="px-5 py-3.5">Invoice</th>
                  <th className="px-5 py-3.5">Client / Project</th>
                  <th className="px-5 py-3.5">Due Date</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border dark:divide-white/10">
                {invoices.map((inv) => {
                  const isExpanded = expandedInvoiceId === inv._id;
                  const balance = Math.max(0, Number(inv.total || 0) - Number(inv.amountPaid || 0));
                  return (
                    <Fragment key={inv._id}>
                      <tr className="hover:bg-surface-canvas/60 dark:hover:bg-white/5 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setExpandedInvoiceId(isExpanded ? null : inv._id)}
                              aria-expanded={isExpanded}
                              aria-label={`${isExpanded ? 'Collapse' : 'Expand'} invoice ${inv.number || inv.code || ''}`}
                              className="rounded-md p-1 text-slate-400 hover:bg-surface-muted hover:text-obsidian-900 dark:hover:bg-white/10 dark:hover:text-white transition"
                            >
                              <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-brand-cyan' : ''}`} />
                            </button>
                            <CodeBadge code={inv.number || inv.code} />
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-obsidian-900 dark:text-white">{inv.clientId?.companyName || 'Client'}</p>
                          <p className="text-xs text-slate-500">{inv.projectId?.title || 'Project'}</p>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">{formatDate(inv.dueDate)}</td>
                        <td className="px-5 py-4 font-semibold text-obsidian-900 dark:text-white tabular-nums">
                          {formatCurrency(inv.total, inv.currency)}
                        </td>
                        <td className="px-5 py-4"><StatusBadge status={inv.status} /></td>
                        <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                          <Button size="sm" variant="secondary" onClick={() => openDetail(inv._id)}>
                            <Eye className="h-3.5 w-3.5" /> Inspect
                          </Button>
                          {isAdmin && inv.status === 'draft' && (
                            <Button size="sm" variant="primary" onClick={() => handleSendDraft(inv)}>
                              Send
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              invoicesApi
                                .downloadPdf(inv._id, inv.number || inv.code)
                                .catch((err) => toast.error('Download failed', extractApiError(err)))
                            }
                          >
                            <Download className="h-3.5 w-3.5" /> PDF
                          </Button>
                        </td>
                      </tr>
                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <tr>
                            <td colSpan={6} className="p-0 bg-surface-canvas/50 dark:bg-obsidian-950/60">
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                                className="overflow-hidden"
                              >
                                <div className="px-6 py-4 grid gap-4 sm:grid-cols-3 text-xs border-t border-surface-border/60 dark:border-white/5">
                                  <div>
                                    <span className="font-mono text-[10px] uppercase text-slate-400">Line Items ({inv.items?.length || 0})</span>
                                    <ul className="mt-1.5 space-y-1">
                                      {(inv.items || []).length === 0 ? (
                                        <li className="text-slate-400">Open Inspect to load line-item breakdown.</li>
                                      ) : (
                                        inv.items.map((it, idx) => (
                                          <li key={it._id || idx} className="flex justify-between gap-2 text-obsidian-800 dark:text-slate-200">
                                            <span className="truncate">{it.description} × {it.quantity}</span>
                                            <span className="font-mono shrink-0">{formatCurrency(it.amount, inv.currency)}</span>
                                          </li>
                                        ))
                                      )}
                                    </ul>
                                  </div>
                                  <div>
                                    <span className="font-mono text-[10px] uppercase text-slate-400">Payment Summary</span>
                                    <div className="mt-1.5 space-y-1">
                                      <div className="flex justify-between">
                                        <span className="text-slate-500">Paid</span>
                                        <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">{formatCurrency(inv.amountPaid || 0, inv.currency)}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-slate-500">Remaining</span>
                                        <span className="font-mono font-semibold text-obsidian-900 dark:text-white">{formatCurrency(balance, inv.currency)}</span>
                                      </div>
                                    </div>
                                  </div>
                                  <div>
                                    <span className="font-mono text-[10px] uppercase text-slate-400">Issued &amp; Notes</span>
                                    <p className="mt-1.5 text-slate-600 dark:text-slate-300">
                                      Issued: {formatDate(inv.issuedAt || inv.createdAt)}
                                    </p>
                                    {inv.notes && <p className="mt-1 text-slate-500 line-clamp-2">{inv.notes}</p>}
                                  </div>
                                </div>
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Milestone Invoice">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Select label="Client Organisation *" required value={createForm.clientId} onChange={(e) => setCreateForm({ ...createForm, clientId: e.target.value, projectId: '' })}>
            <option value="">Select client</option>
            {clients.map((c) => <option key={c._id} value={c._id}>{c.code} — {c.companyName}</option>)}
          </Select>
          <Select label="Project *" required value={createForm.projectId} onChange={(e) => setCreateForm({ ...createForm, projectId: e.target.value })}>
            <option value="">Select project</option>
            {filteredProjects.map((p) => <option key={p._id} value={p._id}>{p.code} — {p.title}</option>)}
          </Select>
          <Input label="Line Item Description *" required minLength={2} maxLength={300} value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Qty *" type="number" min={1} step="1" required value={createForm.quantity} onChange={(e) => setCreateForm({ ...createForm, quantity: e.target.value })} />
            <Input label="Rate (INR) *" type="number" min={0} step="any" required value={createForm.rate} onChange={(e) => setCreateForm({ ...createForm, rate: e.target.value })} />
            <Input label="GST %" type="number" min={0} max={100} step="any" value={createForm.taxPercent} onChange={(e) => setCreateForm({ ...createForm, taxPercent: e.target.value })} />
          </div>
          <Input label="Due Date *" type="date" required value={createForm.dueDate} onChange={(e) => setCreateForm({ ...createForm, dueDate: e.target.value })} />
          <Input label="Notes" value={createForm.notes} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} />
          <Button type="submit" variant="primary" className="w-full">Generate Draft Invoice</Button>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `Invoice ${detail.number || detail.code || ''}` : 'Invoice'}>
        {detail && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-surface-border pb-3 dark:border-white/10">
              <div>
                <p className="font-bold text-sm text-obsidian-900 dark:text-white">{detail.clientId?.companyName}</p>
                <p className="text-slate-500">Total: {formatCurrency(detail.total, detail.currency)} • Paid: {formatCurrency(detail.amountPaid || 0, detail.currency)}</p>
              </div>
              <StatusBadge status={detail.status} />
            </div>

            <div className="space-y-1.5">
              {(detail.items || []).map((it, idx) => (
                <div key={it._id || idx} className="flex justify-between rounded border border-surface-border p-2 dark:border-white/10">
                  <span>{it.description} (x{it.quantity})</span>
                  <span className="font-mono font-semibold">{formatCurrency(it.amount, detail.currency)}</span>
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-surface-canvas p-3 space-y-1 dark:bg-obsidian-950">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Subtotal</span>
                <span className="font-mono">{formatCurrency(detail.subtotal ?? detail.total, detail.currency)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Tax ({detail.taxPercent ?? 18}% GST)</span>
                <span className="font-mono">{formatCurrency(detail.taxAmount ?? 0, detail.currency)}</span>
              </div>
              <div className="flex justify-between border-t border-surface-border pt-1.5 font-bold text-obsidian-900 dark:border-white/10 dark:text-white">
                <span>Remaining Balance</span>
                <span className="font-mono">{formatCurrency(Math.max(0, Number(detail.total || 0) - Number(detail.amountPaid || 0)), detail.currency)}</span>
              </div>
              {detail.notes && <p className="pt-1 text-[11px] text-slate-500">Notes: {detail.notes}</p>}
            </div>

            {detail.paymentHistory?.length > 0 && (
              <div className="border-t border-surface-border pt-3 dark:border-white/10 space-y-1.5">
                <p className="font-semibold uppercase text-slate-500">Payment History</p>
                {detail.paymentHistory.map((ph, idx) => (
                  <div key={ph._id || idx} className="flex justify-between text-emerald-700 dark:text-emerald-300">
                    <span>{ph.method} ({ph.reference})</span>
                    <span className="font-mono">{formatCurrency(ph.amount, detail.currency)}</span>
                  </div>
                ))}
              </div>
            )}

            {isAdmin && detail.status !== 'paid' && detail.status !== 'cancelled' && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-surface-border dark:border-white/10">
                <Button size="sm" variant="primary" onClick={() => setPayOpen(true)}>
                  <CreditCard className="h-3.5 w-3.5" /> Record Payment
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setEditOpen(true)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit / Status
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Record Verified Payment">
        <form onSubmit={handleRecordPayment} className="space-y-3.5">
          <Input label="Amount (INR) *" type="number" min={1} required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
          <Input label="Payment Method *" required value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })} />
          <Input label="UTR / Reference *" required value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} />
          <Button type="submit" variant="primary" className="w-full">Record Payment</Button>
        </form>
      </Modal>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Invoice / Status">
        <form onSubmit={handleUpdateInvoice} className="space-y-3.5">
          <Select label="Status" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="partially_paid">Partially Paid</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
            <option value="cancelled">Cancelled</option>
          </Select>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="GST %" type="number" min={0} max={100} value={editForm.taxPercent} onChange={(e) => setEditForm({ ...editForm, taxPercent: e.target.value })} />
            <Input label="Due Date" type="date" value={editForm.dueDate} onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })} />
          </div>
          <Textarea label="Notes" value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
          <Button type="submit" variant="primary" className="w-full">Save Invoice</Button>
        </form>
      </Modal>
    </div>
  );
}

export function TicketsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [tickets, setTickets] = useState([]);
  const [projects, setProjects] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [replyText, setReplyText] = useState({});
  const [internalFlag, setInternalFlag] = useState({});
  const [form, setForm] = useState({ projectId: '', subject: '', description: '', priority: 'medium' });
  const isStaff = [ROLES.ADMIN, ROLES.DELIVERY_LEAD].includes(user?.role);

  const load = () => {
    setLoading(true);
    const params = statusFilter ? { status: statusFilter } : {};
    Promise.all([ticketsApi.list(params), projectsApi.list({ limit: 50 })])
      .then(([tRes, pRes]) => {
        const tList = tRes.data?.tickets ?? tRes.data;
        const pListRaw = pRes.data?.projects ?? pRes.data;
        const pList = Array.isArray(pListRaw) ? pListRaw : [];
        setTickets(Array.isArray(tList) ? tList : []);
        setProjects(pList);
        setForm((f) => (f.projectId || !pList[0]?._id ? f : { ...f, projectId: pList[0]._id }));
      })
      .catch((err) => toast.error('Failed to load tickets', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const openTicket = async (id) => {
    try {
      const res = await ticketsApi.get(id);
      setDetail(res.data?.ticket || res.data);
    } catch (err) {
      toast.error('Failed to load ticket', extractApiError(err));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.projectId) {
      toast.error('Project required', 'A linked active project is required to raise a ticket.');
      return;
    }
    const subject = form.subject.trim();
    const description = form.description.trim();
    if (subject.length < 3 || subject.length > 200) {
      toast.error('Invalid subject', 'Subject must be between 3 and 200 characters.');
      return;
    }
    if (description.length < 10 || description.length > 4000) {
      toast.error('Invalid description', 'Description must be between 10 and 4000 characters.');
      return;
    }
    try {
      await ticketsApi.create({
        projectId: form.projectId || undefined,
        subject,
        description,
        priority: form.priority,
      });
      toast.success('Support ticket raised');
      setOpen(false);
      setForm((f) => ({ ...f, subject: '', description: '' }));
      load();
    } catch (err) {
      toast.error('Failed to raise ticket', extractApiError(err));
    }
  };

  const handleStatusChange = async (ticketId, status) => {
    try {
      await ticketsApi.update(ticketId, { status });
      toast.success(`Ticket marked ${status.replace('_', ' ')}`);
      if (detail?._id === ticketId) openTicket(ticketId);
      load();
    } catch (err) {
      toast.error('Status update failed', extractApiError(err));
    }
  };

  const handleReply = async (ticketId) => {
    const text = (replyText[ticketId] || '').trim();
    if (!text) return;
    if (text.length > 3000) {
      toast.error('Reply too long', 'Reply cannot exceed 3000 characters.');
      return;
    }
    try {
      await ticketsApi.reply(ticketId, { text, internal: Boolean(isStaff && internalFlag[ticketId]) });
      setReplyText((prev) => ({ ...prev, [ticketId]: '' }));
      toast.success('Reply added');
      if (detail?._id === ticketId) openTicket(ticketId);
      load();
    } catch (err) {
      toast.error('Reply failed', extractApiError(err));
    }
  };

  return (
    <div>
      <PageHeader
        badge="CLIENT SUPPORT"
        title="Support Tickets"
        description="Raise technical or operational requests linked directly to your project."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-medium dark:bg-obsidian-900 dark:border-white/15 dark:text-white"
            >
              <option value="">All Statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="waiting_client">Waiting Client</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> Raise Ticket
            </Button>
          </div>
        }
      />

      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : tickets.length === 0 ? (
        <EmptyState icon={LifeBuoy} title="No support tickets" description="Need assistance with a deliverable? Raise a ticket anytime." />
      ) : (
        <div className="space-y-4">
          {tickets.map((t) => (
            <Card key={t._id} className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CodeBadge code={t.code} />
                  <StatusBadge status={t.status} />
                  <span className="font-mono text-[11px] uppercase text-slate-400">{t.priority}</span>
                  {t.projectId?.title && (
                    <span className="text-xs text-slate-500">• {t.projectId.title}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">{formatDateTime(t.createdAt)}</span>
                  <Button size="sm" variant="secondary" onClick={() => openTicket(t._id)}>
                    <Eye className="h-3.5 w-3.5" /> Inspect
                  </Button>
                </div>
              </div>
              <h3 className="mt-2 font-display text-base font-bold text-obsidian-900 dark:text-white">{t.subject}</h3>
              {t.description && (
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{t.description}</p>
              )}

              <div className="mt-4 space-y-2 border-t border-surface-border pt-3 dark:border-white/10">
                {(t.replies || []).map((r) => (
                  <div key={r._id} className="rounded-xl bg-surface-canvas dark:bg-obsidian-950 px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-obsidian-900 dark:text-white">
                      {r.internal ? '[Internal] ' : ''}
                      {r.authorId?.name || r.authorName || (r.authorRole === 'client' ? 'Client' : 'Reply')}:{' '}
                    </span>
                    <span className="text-slate-700 dark:text-slate-300">{r.text}</span>
                  </div>
                ))}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <input
                    type="text"
                    maxLength={3000}
                    aria-label="Reply text"
                    value={replyText[t._id] || ''}
                    onChange={(e) => setReplyText({ ...replyText, [t._id]: e.target.value })}
                    className="flex-1 min-w-[200px] rounded-xl border border-surface-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-cyan/30 dark:bg-obsidian-950 dark:border-white/15 dark:text-white"
                  />
                  {isStaff && (
                    <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={Boolean(internalFlag[t._id])}
                        onChange={(e) => setInternalFlag({ ...internalFlag, [t._id]: e.target.checked })}
                      />
                      Internal
                    </label>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => handleReply(t._id)}>
                    <Send className="h-3.5 w-3.5" /> Reply
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Raise Support Ticket">
        <form onSubmit={handleCreate} className="space-y-4">
          {projects.length === 0 && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-300">
              A linked active project is required before raising a support ticket.
            </p>
          )}
          <Select label="Project *" required value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
            <option value="">Select project</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.code} — {p.title}</option>)}
          </Select>
          <Input label="Subject *" required minLength={3} maxLength={200} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          <Select label="Priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </Select>
          <Textarea label="Description *" required minLength={10} maxLength={4000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Button type="submit" variant="primary" disabled={projects.length === 0} className="w-full">
            Submit Ticket
          </Button>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail ? `${detail.code} — ${detail.subject}` : 'Ticket'}>
        {detail && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <StatusBadge status={detail.status} />
              <span className="font-mono uppercase text-slate-400">{detail.priority} priority</span>
            </div>
            <p className="rounded-lg bg-surface-canvas p-3 text-slate-700 dark:bg-obsidian-950 dark:text-slate-300">
              {detail.description}
            </p>
            {isStaff && (
              <div className="flex flex-wrap gap-1.5 border-t border-surface-border pt-3 dark:border-white/10">
                {['open', 'in_progress', 'waiting_client', 'resolved', 'closed'].map((st) => (
                  <Button key={st} size="sm" variant={detail.status === st ? 'primary' : 'secondary'} onClick={() => handleStatusChange(detail._id, st)}>
                    {st.replace('_', ' ')}
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
