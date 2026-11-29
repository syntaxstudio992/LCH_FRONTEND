import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  MessageSquare,
  Users,
  Paperclip,
  Download,
  Trash2,
  Upload,
  Calendar,
  BarChart2,
  UserPlus,
  Handshake,
  Settings2,
} from 'lucide-react';
import { adminApi, projectsApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { INTERNAL_ROLES, ROLES, STAFF_ROLES } from '../../utils/constants';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';
import { isRenderableMedia, isSafeDownloadUrl, isSafeHttpUrl, sanitizeText, validateUploadFile } from '../../utils/security';
import { EASE_OUT_EXPO } from '../../components/motion/MotionPrimitives';
import {
  Button,
  Card,
  CodeBadge,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge,
  Textarea,
} from '../../components/ui/Primitives';

export function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [updateText, setUpdateText] = useState('');
  const [staffUsers, setStaffUsers] = useState([]);

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ status: 'in_progress', health: 'on_track', supportTerms: '' });

  const [teamOpen, setTeamOpen] = useState(false);
  const [teamForm, setTeamForm] = useState({ userId: '', roleOnProject: '' });

  const [milestoneModal, setMilestoneModal] = useState(null);
  const [milestoneFeedback, setMilestoneFeedback] = useState('');

  const [handoverNotes, setHandoverNotes] = useState('');
  const [handoverOpen, setHandoverOpen] = useState(false);

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackForm, setFeedbackForm] = useState({ rating: 5, comment: '', acceptHandover: true });

  const [calendarItems, setCalendarItems] = useState([]);
  const [calendarForm, setCalendarForm] = useState({
    title: '',
    platform: 'LinkedIn',
    contentType: 'post',
    scheduledFor: '',
    captionOrBrief: '',
  });

  const [opsReports, setOpsReports] = useState([]);
  const [opsForm, setOpsForm] = useState({
    category: 'marketing_campaign',
    periodLabel: '',
    summaryText: '',
    metricKey: '',
    metricVal: '',
  });

  const isClient = user?.role === ROLES.CLIENT;
  const isInternal = INTERNAL_ROLES.includes(user?.role);
  const isStaff = STAFF_ROLES.includes(user?.role);
  const isAdmin = user?.role === ROLES.ADMIN;

  const load = () => {
    setLoading(true);
    projectsApi
      .get(id)
      .then((res) => {
        const p = res.data?.project || res.data;
        setProject(p);
        setEditForm({ status: p.status || 'in_progress', health: p.health || 'on_track', supportTerms: p.supportTerms || '' });
      })
      .catch((err) => toast.error('Failed to load project', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  const loadCalendar = () => {
    projectsApi
      .getContentCalendar(id)
      .then((res) => setCalendarItems(Array.isArray(res.data?.items) ? res.data.items : []))
      .catch(() => {});
  };

  const loadOpsReports = () => {
    projectsApi
      .getOpsReports(id)
      .then((res) => setOpsReports(Array.isArray(res.data?.reports) ? res.data.reports : []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
    loadCalendar();
    loadOpsReports();
    if (isAdmin) {
      adminApi.listUsers({ limit: 100 }).then((res) => setStaffUsers(Array.isArray(res.data?.users) ? res.data.users : [])).catch(() => {});
    }
  }, [id, user?.role, isAdmin]);

  const handleMilestone = async (milestoneId, status, clientFeedback) => {
    try {
      await projectsApi.updateMilestone(id, milestoneId, {
        status,
        clientFeedback: clientFeedback?.trim() || undefined,
      });
      toast.success(`Milestone ${status.replace('_', ' ')}`);
      setMilestoneModal(null);
      setMilestoneFeedback('');
      load();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const handlePostUpdate = async (e) => {
    e.preventDefault();
    const cleanText = sanitizeText(updateText, 3000);
    if (cleanText.length < 2) {
      toast.error('Invalid update', 'Update text must be at least 2 characters.');
      return;
    }
    try {
      await projectsApi.addUpdate(id, { text: cleanText, visibleToClient: true });
      setUpdateText('');
      toast.success('Update posted');
      load();
    } catch (err) {
      toast.error('Failed to post', extractApiError(err));
    }
  };

  const handleUpdateProject = async (e) => {
    e.preventDefault();
    try {
      await projectsApi.update(id, {
        ...editForm,
        supportTerms: editForm.supportTerms.trim(),
      });
      toast.success('Project metadata updated');
      setEditOpen(false);
      load();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const handleArchiveProject = async () => {
    try {
      await projectsApi.remove(id);
      toast.success('Project archived');
      navigate('/app/projects');
    } catch (err) {
      toast.error('Archive failed', extractApiError(err));
    }
  };

  const handleAssignTeam = async (e) => {
    e.preventDefault();
    if (!teamForm.userId.trim() || teamForm.roleOnProject.trim().length < 2) {
      toast.error('Incomplete assignment', 'User ID and role on project (min 2 chars) are required.');
      return;
    }
    try {
      await projectsApi.assignTeam(id, {
        userId: teamForm.userId.trim(),
        roleOnProject: teamForm.roleOnProject.trim(),
      });
      toast.success('Team member assigned');
      setTeamOpen(false);
      setTeamForm({ userId: '', roleOnProject: '' });
      load();
    } catch (err) {
      toast.error('Assignment failed', extractApiError(err));
    }
  };

  const handleHandover = async (e) => {
    e.preventDefault();
    if (handoverNotes.trim().length < 5) {
      toast.error('Notes too short', 'Provide handover summary notes (min 5 characters).');
      return;
    }
    try {
      await projectsApi.handover(id, handoverNotes.trim());
      toast.success('Project handover initiated');
      setHandoverOpen(false);
      setHandoverNotes('');
      load();
    } catch (err) {
      toast.error('Handover failed', extractApiError(err));
    }
  };

  const handleFeedback = async (e) => {
    e.preventDefault();
    try {
      await projectsApi.submitFeedback(id, {
        rating: Number(feedbackForm.rating),
        comment: feedbackForm.comment.trim() || undefined,
        acceptHandover: Boolean(feedbackForm.acceptHandover),
      });
      toast.success(feedbackForm.acceptHandover ? 'Feedback recorded & handover accepted' : 'Feedback recorded');
      setFeedbackOpen(false);
      load();
    } catch (err) {
      toast.error('Submission failed', extractApiError(err));
    }
  };

  const handleUploadAttachment = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = await validateUploadFile(file, 'attachment');
    if (!check.valid) {
      toast.error('Invalid file', check.error);
      return;
    }
    try {
      await projectsApi.uploadAttachment(id, file, sanitizeText(file.name, 150));
      toast.success('File uploaded');
      load();
    } catch (err) {
      toast.error('Upload failed', extractApiError(err));
    }
  };

  const handleDownloadAttachment = async (attId) => {
    try {
      const res = await projectsApi.getAttachmentDownload(id, attId);
      const url = res.data?.downloadUrl;
      if (url && isSafeDownloadUrl(url)) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        toast.error('Blocked unsafe redirect', 'Download URL invalid or unavailable.');
      }
    } catch (err) {
      toast.error('Download failed', extractApiError(err));
    }
  };

  const handleDeleteAttachment = async (attId) => {
    try {
      await projectsApi.deleteAttachment(id, attId);
      toast.success('Attachment removed');
      load();
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    }
  };

  const handleAddCalendarItem = async (e) => {
    e.preventDefault();
    if (calendarForm.title.trim().length < 2 || calendarForm.platform.trim().length < 2) {
      toast.error('Invalid calendar entry', 'Title and platform must be at least 2 characters.');
      return;
    }
    const ts = Date.parse(calendarForm.scheduledFor);
    if (!calendarForm.scheduledFor || Number.isNaN(ts)) {
      toast.error('Invalid scheduled date', 'Provide a valid date and time.');
      return;
    }
    try {
      await projectsApi.addContentCalendar(id, {
        title: calendarForm.title.trim(),
        platform: calendarForm.platform.trim(),
        contentType: calendarForm.contentType,
        scheduledFor: new Date(ts).toISOString(),
        captionOrBrief: calendarForm.captionOrBrief.trim() || undefined,
      });
      toast.success('Content calendar item added');
      setCalendarForm({ title: '', platform: 'LinkedIn', contentType: 'post', scheduledFor: '', captionOrBrief: '' });
      loadCalendar();
    } catch (err) {
      toast.error('Create failed', extractApiError(err));
    }
  };

  const handleCalendarStatus = async (itemId, status) => {
    try {
      await projectsApi.updateContentCalendar(id, itemId, { status });
      toast.success('Calendar item updated');
      loadCalendar();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const handleCalendarCreative = async (itemId, file) => {
    if (!file) return;
    const check = await validateUploadFile(file, 'image');
    if (!check.valid) {
      toast.error('Invalid image', check.error);
      return;
    }
    try {
      await projectsApi.uploadContentCreative(id, itemId, file);
      toast.success('Creative uploaded');
      loadCalendar();
    } catch (err) {
      toast.error('Creative upload failed', extractApiError(err));
    }
  };

  const handleDeleteCalendar = async (itemId) => {
    try {
      await projectsApi.deleteContentCalendar(id, itemId);
      toast.success('Calendar item deleted');
      loadCalendar();
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    }
  };

  const handleAddOpsReport = async (e) => {
    e.preventDefault();
    if (opsForm.periodLabel.trim().length < 2 || opsForm.summaryText.trim().length < 5) {
      toast.error('Incomplete summary', 'Period label (min 2 chars) and summary (min 5 chars) are required.');
      return;
    }
    try {
      const mKey = opsForm.metricKey.trim();
      const metrics = mKey && String(opsForm.metricVal).trim() !== '' ? { [mKey]: String(opsForm.metricVal).trim() } : {};
      await projectsApi.addOpsReport(id, {
        category: opsForm.category,
        periodLabel: opsForm.periodLabel.trim(),
        summaryText: opsForm.summaryText.trim(),
        metrics,
        visibleToClient: true,
      });
      toast.success('Operational summary recorded');
      setOpsForm({ category: 'marketing_campaign', periodLabel: '', summaryText: '', metricKey: '', metricVal: '' });
      loadOpsReports();
    } catch (err) {
      toast.error('Report creation failed', extractApiError(err));
    }
  };

  if (loading) return <Skeleton className="h-64 w-full" />;
  if (!project) return <p className="text-sm text-slate-500">Project not found.</p>;

  return (
    <div>
      <Link to="/app/projects" className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-obsidian-900 dark:hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Projects
      </Link>

      <PageHeader
        badge={project.code}
        title={project.title}
        description={project.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={project.health} />
            <StatusBadge status={project.status} />
            {isInternal && (
              <>
                <Button size="sm" variant="secondary" onClick={() => setEditOpen(true)}>
                  <Settings2 className="h-3.5 w-3.5" /> Manage
                </Button>
                <Button size="sm" variant="primary" onClick={() => setHandoverOpen(true)}>
                  <Handshake className="h-3.5 w-3.5" /> Handover
                </Button>
              </>
            )}
            {isClient && project.handover?.completedAt && !project.handover?.acceptedByClient && (
              <Button size="sm" variant="primary" onClick={() => setFeedbackOpen(true)}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Accept Handover & Rate
              </Button>
            )}
          </div>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2 border-b border-surface-border pb-3 dark:border-white/10">
        {[
          { key: 'overview', label: 'Milestones, Team & Feed' },
          { key: 'calendar', label: `Content Calendar (${calendarItems.length})`, icon: Calendar },
          { key: 'ops', label: `Operational Reports (${opsReports.length})`, icon: BarChart2 },
        ].map((tab) => {
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`relative rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                isSelected
                  ? 'text-white'
                  : 'bg-white border border-surface-border text-slate-600 hover:bg-surface-muted dark:bg-obsidian-900 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5'
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="projectDetailTab"
                  transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  className="absolute inset-0 rounded-lg bg-brand-navy dark:bg-brand-cyan pointer-events-none"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
      {activeTab === 'overview' && (
        <motion.div
          key="overview"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="grid gap-6 lg:grid-cols-3"
        >
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white mb-5">Project Milestones</h2>
              {(project.milestones || []).length === 0 ? (
                <p className="text-xs text-slate-500">No milestones defined yet.</p>
              ) : (
                <ol className="relative ml-3 border-l border-surface-border pl-6 space-y-5 dark:border-white/10">
                  {(project.milestones || []).map((ms) => {
                    const isDone = ms.status === 'approved';
                    const isActive = ms.status === 'in_progress' || ms.status === 'submitted';
                    const isChanges = ms.status === 'changes_requested';
                    return (
                      <li key={ms._id} className="relative rounded-xl border border-surface-border/70 bg-surface-canvas/40 p-4 transition-colors hover:border-brand-cyan/35 hover:bg-white dark:border-white/10 dark:bg-obsidian-950/40 dark:hover:bg-obsidian-950">
                        <span
                          aria-hidden="true"
                          className={`absolute -left-[31px] top-5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white dark:border-obsidian-900 ${
                            isDone
                              ? 'bg-emerald-500'
                              : isActive
                              ? 'bg-brand-cyan ring-4 ring-brand-cyan/20'
                              : isChanges
                              ? 'bg-amber-500'
                              : 'bg-slate-300 dark:bg-slate-600'
                          }`}
                        />
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-obsidian-900 dark:text-white">{ms.title}</p>
                            <p className="text-xs text-slate-500">
                              Due: {formatDate(ms.dueDate)}
                              {ms.amount > 0 ? ` • ${formatCurrency(ms.amount)}` : ''}
                            </p>
                            {ms.acceptanceCriteria && (
                              <p className="mt-0.5 text-[11px] text-slate-400">Criteria: {ms.acceptanceCriteria}</p>
                            )}
                            {ms.clientFeedback && (
                              <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-300">Feedback: {ms.clientFeedback}</p>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <StatusBadge status={ms.status} />
                            {isClient && ms.status === 'submitted' && (
                              <>
                                <Button size="sm" variant="primary" onClick={() => handleMilestone(ms._id, 'approved')}>
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                                </Button>
                                <Button size="sm" variant="secondary" onClick={() => setMilestoneModal({ id: ms._id, title: ms.title })}>
                                  Changes
                                </Button>
                              </>
                            )}
                            {isInternal && ms.status === 'pending' && (
                              <Button size="sm" variant="secondary" onClick={() => handleMilestone(ms._id, 'in_progress')}>
                                Start
                              </Button>
                            )}
                            {isInternal && ['pending', 'in_progress', 'changes_requested'].includes(ms.status) && (
                              <Button size="sm" variant="primary" onClick={() => handleMilestone(ms._id, 'submitted')}>
                                Submit for Review
                              </Button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Card>

            <Card className="p-6">
              <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white mb-4 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-brand-cyan" /> Delivery Updates
              </h2>
              <form onSubmit={handlePostUpdate} className="mb-5 space-y-2.5">
                <Textarea
                  rows={2}
                  aria-label="Progress update"
                  value={updateText}
                  onChange={(e) => setUpdateText(e.target.value)}
                />
                <Button type="submit" size="sm" variant="primary">Post Update</Button>
              </form>
              <div className="space-y-3">
                {(project.updates || []).map((u) => (
                  <div key={u._id} className="rounded-xl bg-surface-canvas dark:bg-obsidian-950 p-3.5 border border-surface-border dark:border-white/10">
                    <p className="text-sm text-obsidian-800 dark:text-slate-200">{u.text}</p>
                    <p className="mt-1 font-mono text-[10px] text-slate-400">{formatDateTime(u.at || u.createdAt)}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-6 h-fit">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white flex items-center gap-2">
                  <Users className="h-4 w-4 text-brand-cyan" /> Assigned Team
                </h2>
                {isInternal && (
                  <Button size="sm" variant="secondary" onClick={() => setTeamOpen(true)}>
                    <UserPlus className="h-3.5 w-3.5" /> Assign
                  </Button>
                )}
              </div>
              <div className="space-y-3">
                {(project.team || []).map((member, idx) => {
                  const verStatus = member.specialistId?.verificationStatus;
                  return (
                    <div key={idx} className="flex items-center justify-between rounded-xl border border-surface-border dark:border-white/10 p-3">
                      <div>
                        <p className="text-sm font-semibold text-obsidian-900 dark:text-white">{member.userId?.name || 'Specialist'}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{member.roleOnProject}</p>
                      </div>
                      <CodeBadge code={verStatus === 'verified' ? 'VERIFIED' : (verStatus || 'STAFF').toUpperCase()} />
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-6 h-fit">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white flex items-center gap-2">
                  <Paperclip className="h-4 w-4 text-brand-cyan" /> Project Files
                </h2>
                {(isStaff || isClient) && (
                  <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg bg-brand-cyan/10 px-2.5 py-1.5 text-xs font-semibold text-brand-azure dark:text-brand-sky hover:bg-brand-cyan/20 transition">
                    <Upload className="h-3.5 w-3.5" /> Upload
                    <input type="file" className="hidden" onChange={handleUploadAttachment} />
                  </label>
                )}
              </div>
              {(project.attachments || []).length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No files uploaded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {project.attachments.map((att) => {
                    const canDeleteAtt = isStaff || (isClient && String(att.uploadedBy?._id || att.uploadedBy || '') === String(user?._id || user?.id || ''));
                    return (
                      <div key={att._id} className="flex items-center justify-between rounded-xl border border-surface-border dark:border-white/10 p-2.5 text-xs">
                        <span className="truncate font-medium text-obsidian-800 dark:text-slate-200">{att.label || att.originalName || 'Attachment'}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => handleDownloadAttachment(att._id)} className="p-1 text-brand-cyan hover:opacity-80" aria-label="Download">
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          {canDeleteAtt && (
                            <button type="button" onClick={() => handleDeleteAttachment(att._id)} className="p-1 text-rose-500 hover:opacity-80" aria-label="Delete">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        </motion.div>
      )}

      {activeTab === 'calendar' && (
        <motion.div
          key="calendar"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="grid gap-6 lg:grid-cols-3"
        >
          {isStaff && (
            <Card className="p-6 h-fit">
              <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white mb-4">Add Scheduled Content</h2>
              <form onSubmit={handleAddCalendarItem} className="space-y-3">
                <Input label="Title *" required minLength={2} maxLength={200} value={calendarForm.title} onChange={(e) => setCalendarForm({ ...calendarForm, title: e.target.value })} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Platform *" required minLength={2} maxLength={100} value={calendarForm.platform} onChange={(e) => setCalendarForm({ ...calendarForm, platform: e.target.value })} />
                  <Select label="Type" value={calendarForm.contentType} onChange={(e) => setCalendarForm({ ...calendarForm, contentType: e.target.value })}>
                    <option value="post">Post</option>
                    <option value="reel">Reel</option>
                    <option value="article">Article</option>
                    <option value="ad">Ad</option>
                    <option value="email">Email</option>
                    <option value="landing_page">Landing Page</option>
                    <option value="other">Other</option>
                  </Select>
                </div>
                <Input label="Scheduled Date *" type="datetime-local" required value={calendarForm.scheduledFor} onChange={(e) => setCalendarForm({ ...calendarForm, scheduledFor: e.target.value })} />
                <Textarea label="Caption / Brief" maxLength={2000} value={calendarForm.captionOrBrief} onChange={(e) => setCalendarForm({ ...calendarForm, captionOrBrief: e.target.value })} />
                <Button type="submit" variant="primary" className="w-full">Add Calendar Item</Button>
              </form>
            </Card>
          )}
          <div className={isStaff ? 'lg:col-span-2 space-y-3' : 'lg:col-span-3 space-y-3'}>
            {calendarItems.length === 0 ? (
              <Card className="p-6 text-xs text-slate-500">No content calendar items scheduled.</Card>
            ) : (
              calendarItems.map((item) => (
                <Card key={item._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] uppercase text-brand-cyan">{item.platform} • {item.contentType?.replace(/_/g, ' ')}</span>
                      <StatusBadge status={item.status} />
                    </div>
                    <h3 className="font-display font-bold text-obsidian-900 dark:text-white">{item.title}</h3>
                    <p className="text-xs text-slate-500">Scheduled: {formatDateTime(item.scheduledFor)}</p>
                    {item.captionOrBrief && <p className="text-xs text-slate-600 dark:text-slate-300">{item.captionOrBrief}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isRenderableMedia(item.creativeAsset || item.creativeUrl) && (
                      <a href={item.creativeAsset?.url || item.creativeUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand-cyan underline">Creative</a>
                    )}
                    {isClient && item.status !== 'approved' && (
                      <>
                        <Button size="sm" variant="primary" onClick={() => handleCalendarStatus(item._id, 'approved')}>Approve</Button>
                        <Button size="sm" variant="secondary" onClick={() => handleCalendarStatus(item._id, 'changes_requested')}>Changes</Button>
                      </>
                    )}
                    {isStaff && (
                      <>
                        <label className="cursor-pointer rounded-lg border border-surface-border px-2.5 py-1.5 text-xs font-semibold dark:border-white/15 dark:text-white">
                          Upload Creative
                          <input
                            type="file"
                            className="hidden"
                            accept="image/*"
                            onChange={(e) => {
                              handleCalendarCreative(item._id, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {isInternal && (
                          <Button size="sm" variant="danger" onClick={() => handleDeleteCalendar(item._id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>
        </motion.div>
      )}

      {activeTab === 'ops' && (
        <motion.div
          key="ops"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="grid gap-6 lg:grid-cols-3"
        >
          {isStaff && (
            <Card className="p-6 h-fit">
              <h2 className="font-display text-base font-bold text-obsidian-900 dark:text-white mb-4">Add Operational Summary</h2>
              <form onSubmit={handleAddOpsReport} className="space-y-3">
                <Select label="Category" value={opsForm.category} onChange={(e) => setOpsForm({ ...opsForm, category: e.target.value })}>
                  <option value="marketing_campaign">Marketing Campaign</option>
                  <option value="ecommerce_catalogue">E-Commerce Catalogue</option>
                  <option value="ecommerce_orders">E-Commerce Orders</option>
                  <option value="hr_pipeline">HR Pipeline</option>
                </Select>
                <Input label="Period Label *" required minLength={2} maxLength={120} value={opsForm.periodLabel} onChange={(e) => setOpsForm({ ...opsForm, periodLabel: e.target.value })} />
                <div className="grid gap-2 grid-cols-2">
                  <Input label="Metric Name" value={opsForm.metricKey} onChange={(e) => setOpsForm({ ...opsForm, metricKey: e.target.value })} />
                  <Input label="Metric Value" value={opsForm.metricVal} onChange={(e) => setOpsForm({ ...opsForm, metricVal: e.target.value })} />
                </div>
                <Textarea label="Executive Summary *" required minLength={5} maxLength={3000} value={opsForm.summaryText} onChange={(e) => setOpsForm({ ...opsForm, summaryText: e.target.value })} />
                <Button type="submit" variant="primary" className="w-full">Publish Summary</Button>
              </form>
            </Card>
          )}
          <div className={isStaff ? 'lg:col-span-2 space-y-3' : 'lg:col-span-3 space-y-3'}>
            {opsReports.length === 0 ? (
              <Card className="p-6 text-xs text-slate-500">No operational summaries published yet.</Card>
            ) : (
              opsReports.map((rep) => (
                <Card key={rep._id} className="p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase text-brand-cyan">{rep.category?.replace(/_/g, ' ')}</span>
                    <span className="font-mono text-xs text-slate-400">{rep.periodLabel}</span>
                  </div>
                  <p className="text-sm text-obsidian-800 dark:text-slate-200">{rep.summaryText}</p>
                  {rep.metrics && Object.keys(rep.metrics).length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {Object.entries(rep.metrics).map(([k, v]) => (
                        <span key={k} className="rounded bg-surface-muted px-2.5 py-1 font-mono text-xs dark:bg-obsidian-800">
                          {k}: <strong>{String(v)}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Update Project Status & Health">
        <form onSubmit={handleUpdateProject} className="space-y-4">
          <Select label="Status" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
            <option value="planning">Planning</option>
            <option value="in_progress">In Progress</option>
            <option value="in_review">In Review</option>
            <option value="on_hold">On Hold</option>
            <option value="completed">Completed</option>
            <option value="closed">Closed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
          <Select label="Health" value={editForm.health} onChange={(e) => setEditForm({ ...editForm, health: e.target.value })}>
            <option value="on_track">On Track</option>
            <option value="at_risk">At Risk</option>
            <option value="delayed">Delayed</option>
          </Select>
          <Textarea label="Support Terms" value={editForm.supportTerms} onChange={(e) => setEditForm({ ...editForm, supportTerms: e.target.value })} />
          <div className="flex justify-between gap-2">
            {isAdmin && (
              <Button type="button" variant="danger" size="sm" onClick={handleArchiveProject}>Archive Project</Button>
            )}
            <Button type="submit" variant="primary" size="sm">Save Changes</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={teamOpen}
        onClose={() => {
          setTeamOpen(false);
          setTeamForm({ userId: '', roleOnProject: '' });
        }}
        title="Assign Team Member"
      >
        <form onSubmit={handleAssignTeam} className="space-y-3.5">
          {staffUsers.length > 0 && (
            <Select
              label="Select Staff User"
              value={teamForm.userId}
              onChange={(e) => setTeamForm({ ...teamForm, userId: e.target.value })}
            >
              <option value="">Select user account...</option>
              {staffUsers
                .filter((u) => u.role !== 'client' && u.role !== 'user')
                .map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role?.replace(/_/g, ' ')})
                  </option>
                ))}
            </Select>
          )}
          <Input label="User ID *" required value={teamForm.userId} onChange={(e) => setTeamForm({ ...teamForm, userId: e.target.value })} />
          <Input label="Role on Project *" required minLength={2} maxLength={120} value={teamForm.roleOnProject} onChange={(e) => setTeamForm({ ...teamForm, roleOnProject: e.target.value })} />
          <Button type="submit" variant="primary" className="w-full">Assign Member</Button>
        </form>
      </Modal>

      <Modal
        open={Boolean(milestoneModal)}
        onClose={() => {
          setMilestoneModal(null);
          setMilestoneFeedback('');
        }}
        title={milestoneModal ? `Request Changes — ${milestoneModal.title}` : 'Request Changes'}
      >
        {milestoneModal && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleMilestone(milestoneModal.id, 'changes_requested', milestoneFeedback);
            }}
            className="space-y-4"
          >
            <Textarea
              label="Feedback / Change Request *"
              required
              minLength={2}
              value={milestoneFeedback}
              onChange={(e) => setMilestoneFeedback(e.target.value)}
            />
            <Button type="submit" variant="primary" className="w-full">Send Change Request</Button>
          </form>
        )}
      </Modal>

      <Modal
        open={handoverOpen}
        onClose={() => {
          setHandoverOpen(false);
          setHandoverNotes('');
        }}
        title="Complete Project Handover"
      >
        <form onSubmit={handleHandover} className="space-y-4">
          <Textarea
            label="Handover Notes *"
            required
            minLength={5}
            value={handoverNotes}
            onChange={(e) => setHandoverNotes(e.target.value)}
          />
          <Button type="submit" variant="primary" className="w-full">Confirm Handover</Button>
        </form>
      </Modal>

      <Modal
        open={feedbackOpen}
        onClose={() => {
          setFeedbackOpen(false);
          setFeedbackForm({ rating: 5, comment: '', acceptHandover: true });
        }}
        title="Client Feedback & Handover Acceptance"
      >
        <form onSubmit={handleFeedback} className="space-y-4">
          <Select label="Engagement Rating *" value={feedbackForm.rating} onChange={(e) => setFeedbackForm({ ...feedbackForm, rating: Number(e.target.value) })}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5 Stars</option>)}
          </Select>
          <Textarea label="Feedback Comment" value={feedbackForm.comment} onChange={(e) => setFeedbackForm({ ...feedbackForm, comment: e.target.value })} />
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={feedbackForm.acceptHandover}
              onChange={(e) => setFeedbackForm({ ...feedbackForm, acceptHandover: e.target.checked })}
            />
            Accept final project handover and close engagement
          </label>
          <Button type="submit" variant="primary" className="w-full">Submit Feedback</Button>
        </form>
      </Modal>
    </div>
  );
}
