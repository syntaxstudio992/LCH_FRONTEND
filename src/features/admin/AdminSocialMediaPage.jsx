import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
} from 'lucide-react';
import { adminApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import { sanitizeText } from '../../utils/security';
import {
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  Textarea,
} from '../../components/ui/Primitives';
import {
  SocialLinksGroup,
  SocialPlatformIcon,
  isSafeHttpUrl,
} from '../../components/public/SocialLinksGroup';
import { EASE_OUT_EXPO } from '../../components/motion/MotionPrimitives';

const PLATFORM_OPTIONS = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'x', label: 'X (Twitter)' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'threads', label: 'Threads' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'github', label: 'GitHub' },
  { value: 'website', label: 'Website' },
  { value: 'other', label: 'Other' },
];

const EMPTY_CHANNEL_FORM = {
  platform: 'instagram',
  label: 'Instagram',
  handle: '',
  url: '',
  contentReference: '',
  enabled: true,
};

function notifyPublicSocialUpdated(channels) {
  window.dispatchEvent(new CustomEvent('lch:social-updated', { detail: { channels } }));
}

export function AdminSocialMediaPage() {
  const toast = useToast();
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [reordering, setReordering] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingChannel, setEditingChannel] = useState(null);
  const [form, setForm] = useState(EMPTY_CHANNEL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const loadChannels = useCallback(() => {
    setLoading(true);
    adminApi
      .listSocialLinks()
      .then((res) => {
        setChannels(res?.data?.socialChannels || []);
      })
      .catch((err) => {
        toast.error('Failed to load social channels', extractApiError(err));
      })
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => {
    loadChannels();
    const onRefresh = () => loadChannels();
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, [loadChannels]);

  const openCreateModal = () => {
    setEditingChannel(null);
    setForm(EMPTY_CHANNEL_FORM);
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditModal = (ch) => {
    setEditingChannel(ch);
    setForm({
      platform: ch.platform || 'other',
      label: ch.label || '',
      handle: ch.handle || '',
      url: ch.url || '',
      contentReference: ch.contentReference || '',
      enabled: ch.enabled !== false,
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const validateForm = (candidate) => {
    const errs = {};
    const label = sanitizeText(candidate.label, 80);
    const url = String(candidate.url || '').trim();
    if (!label) errs.label = 'Channel label is required.';
    if (!isSafeHttpUrl(url)) errs.url = 'Enter a valid http:// or https:// URL.';
    return errs;
  };

  const handleSaveChannel = async (e) => {
    e.preventDefault();
    if (saving) return;

    const errs = validateForm(form);
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    const payload = {
      platform: form.platform,
      label: sanitizeText(form.label, 80),
      handle: sanitizeText(form.handle, 120),
      url: String(form.url).trim(),
      contentReference: sanitizeText(form.contentReference, 300),
      enabled: Boolean(form.enabled),
    };

    setSaving(true);
    try {
      const res = editingChannel
        ? await adminApi.updateSocialLink(editingChannel._id, payload)
        : await adminApi.createSocialLink(payload);
      const nextChannels = res?.data?.socialChannels || [];
      setChannels(nextChannels);
      notifyPublicSocialUpdated(nextChannels);
      toast.success(
        editingChannel ? 'Social channel updated' : 'Social channel added',
        `${payload.label} saved and synced.`
      );
      setFormOpen(false);
      setEditingChannel(null);
    } catch (err) {
      toast.error('Unable to save channel', extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (ch) => {
    if (busyId === ch._id) return;
    setBusyId(ch._id);
    const nextEnabled = ch.enabled === false;
    try {
      const res = await adminApi.updateSocialLink(ch._id, { enabled: nextEnabled });
      const nextChannels = res?.data?.socialChannels || [];
      setChannels(nextChannels);
      notifyPublicSocialUpdated(nextChannels);
      toast.success(
        nextEnabled ? `${ch.label} enabled` : `${ch.label} hidden`,
        nextEnabled
          ? 'Now visible on public header, footer, and contact page.'
          : 'Removed from public display until re-enabled.'
      );
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index, direction) => {
    if (reordering) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= channels.length) return;

    const previous = [...channels];
    const next = [...channels];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    const reindexed = next.map((item, idx) => ({ ...item, displayOrder: idx }));
    setChannels(reindexed);
    setLiveStatus(`${moved.label} moved to position ${targetIndex + 1} of ${reindexed.length}`);

    setReordering(true);
    try {
      const res = await adminApi.reorderSocialLinks(reindexed.map((c) => c._id));
      const nextChannels = res?.data?.socialChannels || reindexed;
      setChannels(nextChannels);
      notifyPublicSocialUpdated(nextChannels);
      toast.success('Order updated', `${moved.label} moved to position ${targetIndex + 1}.`);
    } catch (err) {
      setChannels(previous);
      toast.error('Reorder failed', extractApiError(err));
    } finally {
      setReordering(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || busyId === deleteTarget._id) return;
    setBusyId(deleteTarget._id);
    try {
      const res = await adminApi.deleteSocialLink(deleteTarget._id);
      const nextChannels = res?.data?.socialChannels || [];
      setChannels(nextChannels);
      notifyPublicSocialUpdated(nextChannels);
      toast.success('Channel deleted', `${deleteTarget.label} has been removed.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedDefaults = async (mode) => {
    if (seeding) return;
    setSeeding(true);
    try {
      const res = await adminApi.seedDefaultSocialLinks(mode);
      const nextChannels = res?.data?.socialChannels || [];
      setChannels(nextChannels);
      notifyPublicSocialUpdated(nextChannels);
      toast.success(
        mode === 'reset' ? 'Official channels restored' : 'Official defaults synced',
        'Instagram, Facebook, LinkedIn, X, and YouTube links are up to date.'
      );
      setConfirmResetOpen(false);
    } catch (err) {
      toast.error('Sync failed', extractApiError(err));
    } finally {
      setSeeding(false);
    }
  };

  const enabledCount = channels.filter((c) => c.enabled !== false).length;
  const hiddenCount = channels.length - enabledCount;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="ADMIN GOVERNANCE"
        title="Social Media Management"
        description="Manage official Lakshya Corporate Hub social channels, campaign content references, visibility, and display order across public pages."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              loading={seeding}
              onClick={() => setConfirmResetOpen(true)}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restore Official Links
            </Button>
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              <Plus className="h-4 w-4" /> Add Social Channel
            </Button>
          </div>
        }
      />

      <p role="status" aria-live="polite" className="sr-only">
        {liveStatus}
      </p>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Configured Channels</p>
          <p className="mt-1 font-display text-2xl font-bold text-obsidian-900 dark:text-white">
            {loading ? '—' : channels.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Active Publicly
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {loading ? '—' : enabledCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">Disabled / Draft</p>
          <p className="mt-1 font-display text-2xl font-bold text-obsidian-900 dark:text-white">
            {loading ? '—' : hiddenCount}
          </p>
        </Card>
      </div>

      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surface-border pb-4 dark:border-white/10">
          <div>
            <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">
              Social Channel Directory
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Use the Up and Down controls to reorder channels. Disabled channels are preserved in the database and hidden from visitors.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            loading={seeding}
            onClick={() => handleSeedDefaults('merge')}
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-brand-cyan" /> Sync Missing Defaults
          </Button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : channels.length === 0 ? (
          <EmptyState
            icon={Share2}
            title="No social channels configured"
            description="Add a social media profile or sync the 5 official Lakshya Corporate Hub channels."
            action={
              <Button variant="primary" size="sm" onClick={() => handleSeedDefaults('reset')} loading={seeding}>
                Load 5 Official Channels
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {channels.map((ch, idx) => {
              const isEnabled = ch.enabled !== false;
              const isBusy = busyId === ch._id;
              return (
                <motion.div
                  key={ch._id || `${ch.platform}-${idx}`}
                  layout
                  transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-xl border p-4 transition-colors ${
                    isEnabled
                      ? 'border-surface-border bg-white dark:border-white/10 dark:bg-obsidian-950/60'
                      : 'border-slate-200/70 bg-slate-50/70 opacity-80 dark:border-white/5 dark:bg-obsidian-900/40'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-cyan/10 text-brand-azure dark:bg-white/10 dark:text-brand-sky">
                      <SocialPlatformIcon platform={ch.platform} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          #{idx + 1} · {ch.platform}
                        </span>
                        <h3 className="font-display text-sm font-bold text-obsidian-900 dark:text-white">
                          {ch.label}
                        </h3>
                        {ch.handle && (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
                            {ch.handle}
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            isEnabled
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                              : 'bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-400'
                          }`}
                        >
                          {isEnabled ? 'Visible' : 'Disabled'}
                        </span>
                      </div>

                      <a
                        href={ch.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand-azure hover:underline dark:text-brand-sky break-all"
                      >
                        <span>{ch.url}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>

                      {ch.contentReference && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          <span className="font-medium text-obsidian-700 dark:text-slate-300">Content ref:</span>{' '}
                          {ch.contentReference}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="inline-flex items-center rounded-lg border border-surface-border bg-surface-canvas p-0.5 dark:border-white/10 dark:bg-obsidian-900">
                      <button
                        type="button"
                        disabled={idx === 0 || reordering}
                        onClick={() => handleMove(idx, -1)}
                        aria-label={`Move ${ch.label} up`}
                        title="Move up"
                        className="rounded-md p-1.5 text-slate-600 hover:bg-white hover:text-obsidian-900 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === channels.length - 1 || reordering}
                        onClick={() => handleMove(idx, 1)}
                        aria-label={`Move ${ch.label} down`}
                        title="Move down"
                        className="rounded-md p-1.5 text-slate-600 hover:bg-white hover:text-obsidian-900 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isEnabled}
                      disabled={isBusy}
                      onClick={() => handleToggleEnabled(ch)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        isEnabled
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-obsidian-900 dark:text-slate-200'
                      }`}
                    >
                      {isBusy ? 'Updating...' : isEnabled ? 'Enabled' : 'Disabled'}
                    </button>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEditModal(ch)}
                      aria-label={`Edit ${ch.label}`}
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(ch)}
                      aria-label={`Delete ${ch.label}`}
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </Card>

      <Card className="p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white">
            Live Public Display Preview
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Preview of enabled social links currently rendered in the header drawer, footer, and contact page.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-surface-border bg-obsidian-950 p-4 space-y-2.5 text-white">
            <p className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
              Footer &amp; Contact Card Style
            </p>
            <SocialLinksGroup channels={channels} variant="pill" tone="dark" />
          </div>
          <div className="rounded-xl border border-surface-border bg-surface-canvas p-4 space-y-2.5 dark:border-white/10 dark:bg-obsidian-900">
            <p className="font-mono text-[10px] uppercase tracking-wider text-brand-cyan dark:text-brand-sky">
              Detailed Channel Showcase
            </p>
            <SocialLinksGroup channels={channels} variant="card" tone="light" showReference />
          </div>
        </div>
      </Card>

      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title={editingChannel ? `Edit ${editingChannel.label}` : 'Add Social Media Channel'}
      >
        <form onSubmit={handleSaveChannel} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Platform *"
              value={form.platform}
              onChange={(e) => {
                const nextPlatform = e.target.value;
                const matchedOption = PLATFORM_OPTIONS.find((o) => o.value === nextPlatform);
                setForm((prev) => ({
                  ...prev,
                  platform: nextPlatform,
                  label:
                    !editingChannel &&
                    (!prev.label || PLATFORM_OPTIONS.some((o) => o.label.startsWith(prev.label)))
                      ? matchedOption?.label.split(' ')[0] || prev.label
                      : prev.label,
                }));
              }}
            >
              {PLATFORM_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>

            <Input
              label="Display Label *"
              required
              maxLength={80}
              error={formErrors.label}
              value={form.label}
              onChange={(e) => {
                setForm({ ...form, label: e.target.value });
                setFormErrors((prev) => ({ ...prev, label: undefined }));
              }}
            />
          </div>

          <Input
            label="Profile URL *"
            type="url"
            required
            maxLength={500}
            error={formErrors.url}
            value={form.url}
            onChange={(e) => {
              setForm({ ...form, url: e.target.value });
              setFormErrors((prev) => ({ ...prev, url: undefined }));
            }}
          />

          <Input
            label="Handle / Account Name"
            maxLength={120}
            value={form.handle}
            onChange={(e) => setForm({ ...form, handle: e.target.value })}
          />

          <Textarea
            label="Content / Campaign Reference"
            maxLength={300}
            rows={2}
            value={form.contentReference}
            onChange={(e) => setForm({ ...form, contentReference: e.target.value })}
          />

          <label className="flex items-center gap-2.5 text-xs font-medium text-obsidian-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
              className="rounded border-slate-300 text-brand-cyan focus:ring-brand-cyan"
            />
            <span>Show this channel publicly on website header, footer, and contact page</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" disabled={saving} onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={saving}>
              {editingChannel ? 'Save Changes' : 'Add Channel'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Social Media Channel"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Are you sure you want to delete{' '}
            <span className="font-semibold text-obsidian-900 dark:text-white">{deleteTarget?.label}</span>? You can always disable it instead if you only want to hide it temporarily.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={busyId === deleteTarget?._id}
              onClick={handleDeleteConfirm}
            >
              Delete Channel
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={confirmResetOpen}
        onClose={() => !seeding && setConfirmResetOpen(false)}
        title="Restore Official Social Links"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Choose whether to add any missing official channels (Instagram, Facebook, LinkedIn, X, YouTube) while keeping your custom channels, or reset the entire list back to the 5 official defaults.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmResetOpen(false)} disabled={seeding}>
              Cancel
            </Button>
            <Button variant="secondary" loading={seeding} onClick={() => handleSeedDefaults('merge')}>
              Add Missing Defaults
            </Button>
            <Button variant="primary" loading={seeding} onClick={() => handleSeedDefaults('reset')}>
              Reset All to 5 Official Links
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
