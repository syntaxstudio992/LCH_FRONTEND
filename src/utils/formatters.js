export function formatCurrency(amount = 0, currency = 'INR') {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateInput, options = { day: '2-digit', month: 'short', year: 'numeric' }) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', options);
}

export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const STATUS_VARIANTS = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  won: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  done: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  hired: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  on_track: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  in_progress: 'bg-sky-50 text-sky-700 border-sky-200',
  sent: 'bg-sky-50 text-sky-700 border-sky-200',
  submitted: 'bg-sky-50 text-sky-700 border-sky-200',
  shortlisted: 'bg-sky-50 text-sky-700 border-sky-200',
  interview: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  open: 'bg-sky-50 text-sky-700 border-sky-200',
  new: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  partially_paid: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  offered: 'bg-indigo-50 text-indigo-700 border-indigo-200',

  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  screened: 'bg-amber-50 text-amber-700 border-amber-200',
  revision_requested: 'bg-amber-50 text-amber-700 border-amber-200',
  changes_requested: 'bg-amber-50 text-amber-700 border-amber-200',
  at_risk: 'bg-amber-50 text-amber-700 border-amber-200',
  contacted: 'bg-amber-50 text-amber-700 border-amber-200',
  under_review: 'bg-amber-50 text-amber-700 border-amber-200',

  overdue: 'bg-rose-50 text-rose-700 border-rose-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  suspended: 'bg-rose-50 text-rose-700 border-rose-200',
  delayed: 'bg-rose-50 text-rose-700 border-rose-200',
  lost: 'bg-rose-50 text-rose-700 border-rose-200',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function getStatusStyle(status) {
  if (!status) return 'bg-slate-100 text-slate-700 border-slate-200';
  const normalized = String(status).toLowerCase().replace(/\s+/g, '_');
  return STATUS_VARIANTS[normalized] || 'bg-slate-100 text-slate-700 border-slate-200';
}

export function formatStatusLabel(status) {
  if (!status) return 'Unknown';
  return String(status)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'LC';
}
