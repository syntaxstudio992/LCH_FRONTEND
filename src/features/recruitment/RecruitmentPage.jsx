import { useEffect, useState } from 'react';
import {
  Briefcase,
  ShieldCheck,
  Plus,
  Eye,
  Upload,
  Download,
  Trash2,
  Calendar,
  MessageSquare,
  BarChart3,
  UserPlus,
  RefreshCw,
} from 'lucide-react';
import { clientsApi, recruitmentApi } from '../../services/endpoints';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { ROLES } from '../../utils/constants';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';
import { isSafeDownloadUrl, isSafeHttpUrl, validatePhoneNumber, validateUploadFile } from '../../utils/security';
import {
  Button,
  Card,
  CodeBadge,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  PhoneInput,
  Select,
  StatusBadge,
  TableSkeleton,
  Textarea,
} from '../../components/ui/Primitives';

const APP_STAGES = ['sourced', 'screened', 'shortlisted', 'interview', 'offered', 'hired', 'rejected', 'withdrawn'];

export function RecruitmentPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isClient = user?.role === ROLES.CLIENT;
  const isStaff = [ROLES.ADMIN, ROLES.RECRUITER].includes(user?.role);

  const [tab, setTab] = useState('jobs');
  const [jobs, setJobs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [jobDetail, setJobDetail] = useState(null);
  const [jobReport, setJobReport] = useState(null);
  const [jobForm, setJobForm] = useState({
    clientId: '',
    title: '',
    department: '',
    jobDescription: '',
    criteriaText: '',
    skillsText: '',
    location: '',
    minComp: '',
    maxComp: '',
    openings: 1,
    targetCloseDate: '',
    status: 'open',
  });

  const [candModalOpen, setCandModalOpen] = useState(false);
  const [candDetail, setCandDetail] = useState(null);
  const [candForm, setCandForm] = useState({
    name: '',
    email: '',
    phone: '',
    currentLocation: '',
    currentTitle: '',
    totalExperienceYears: '',
    expectedCTC: '',
    noticePeriodDays: '',
    skillsText: '',
    source: 'linkedin',
    consentGiven: true,
  });

  const [appModalOpen, setAppModalOpen] = useState(false);
  const [appForm, setAppForm] = useState({ requisitionId: '', candidateId: '', matchScore: '', screeningNotes: '' });
  const [appDetail, setAppDetail] = useState(null);
  const [stageForm, setStageForm] = useState({ stage: 'shortlisted', sharedWithClient: true, note: '' });
  const [clientFbText, setClientFbText] = useState('');

  const [intModalOpen, setIntModalOpen] = useState(false);
  const [intDetail, setIntDetail] = useState(null);
  const [intForm, setIntForm] = useState({
    applicationId: '',
    round: 1,
    mode: 'video',
    scheduledAt: '',
    durationMinutes: 45,
    meetingLink: '',
    interviewerName: '',
    interviewerEmail: '',
  });
  const [intUpdateForm, setIntUpdateForm] = useState({
    status: 'completed',
    rating: 5,
    recommendation: 'proceed',
    comments: '',
  });

  const load = () => {
    setLoading(true);
    const reqs = [recruitmentApi.listJobs(), recruitmentApi.listApplications()];
    if (!isClient) {
      reqs.push(recruitmentApi.listCandidates());
      reqs.push(recruitmentApi.listInterviews());
    }
    Promise.all(reqs)
      .then(([jRes, aRes, cRes, iRes]) => {
        const jList = jRes.data?.jobs ?? jRes.data;
        const aList = aRes.data?.applications ?? aRes.data;
        setJobs(Array.isArray(jList) ? jList : []);
        setApplications(Array.isArray(aList) ? aList : []);
        if (cRes) {
          const cList = cRes.data?.candidates ?? cRes.data;
          setCandidates(Array.isArray(cList) ? cList : []);
        }
        if (iRes) {
          const iList = iRes.data?.interviews ?? iRes.data;
          setInterviews(Array.isArray(iList) ? iList : []);
        }
      })
      .catch((err) => toast.error('Failed to load recruitment data', extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    if (isStaff) {
      clientsApi.list({ limit: 50 }).then((res) => setClients(Array.isArray(res.data?.clients) ? res.data.clients : [])).catch(() => {});
    }
  }, [isClient, isStaff]);

  useEffect(() => {
    const onRefresh = () => load();
    window.addEventListener('lch:admin-refresh', onRefresh);
    return () => window.removeEventListener('lch:admin-refresh', onRefresh);
  }, [isClient]);

  const openJob = async (id) => {
    try {
      const [jRes, rRes] = await Promise.all([
        recruitmentApi.getJob(id),
        !isClient ? recruitmentApi.getJobReport(id).catch(() => null) : Promise.resolve(null),
      ]);
      setJobDetail(jRes.data?.job || jRes.data);
      setJobReport(rRes?.data || null);
    } catch (err) {
      toast.error('Unable to inspect job', extractApiError(err));
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!jobForm.clientId) {
      toast.error('Select client', 'Choose a client organisation for this requisition.');
      return;
    }
    if (jobForm.title.trim().length < 3 || jobForm.location.trim().length < 2 || jobForm.jobDescription.trim().length < 10) {
      toast.error('Incomplete job details', 'Title (min 3), location (min 2), and description (min 10) are required.');
      return;
    }
    const criteria = jobForm.criteriaText.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!criteria.length) {
      toast.error('Criteria required', 'Enter at least one selection criterion.');
      return;
    }
    const minComp = Number(jobForm.minComp);
    const maxComp = Number(jobForm.maxComp);
    if (!Number.isFinite(minComp) || minComp < 0 || !Number.isFinite(maxComp) || maxComp < minComp) {
      toast.error('Invalid compensation range', 'Max CTC must be greater than or equal to Min CTC.');
      return;
    }
    const targetTs = Date.parse(jobForm.targetCloseDate);
    if (!jobForm.targetCloseDate || Number.isNaN(targetTs)) {
      toast.error('Invalid target date', 'Provide a valid target closing date.');
      return;
    }
    try {
      await recruitmentApi.createJob({
        clientId: jobForm.clientId,
        title: jobForm.title.trim(),
        department: jobForm.department.trim() || undefined,
        jobDescription: jobForm.jobDescription.trim(),
        selectionCriteria: criteria,
        skills: jobForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        location: jobForm.location.trim(),
        compensation: { min: minComp, max: maxComp, currency: 'INR', period: 'annual' },
        openings: Number(jobForm.openings || 1),
        targetCloseDate: new Date(targetTs).toISOString(),
        status: jobForm.status,
        clientVisible: true,
      });
      toast.success('Job requisition created');
      setJobModalOpen(false);
      setJobForm({
        clientId: '',
        title: '',
        department: '',
        jobDescription: '',
        criteriaText: '',
        skillsText: '',
        location: '',
        minComp: '',
        maxComp: '',
        openings: 1,
        targetCloseDate: '',
        status: 'open',
      });
      load();
    } catch (err) {
      toast.error('Create job failed', extractApiError(err));
    }
  };

  const handleUpdateJobStatus = async (job, status) => {
    try {
      await recruitmentApi.updateJob(job._id, { status });
      toast.success(`Requisition marked ${status}`);
      openJob(job._id);
      load();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const openCandidate = async (id) => {
    try {
      const res = await recruitmentApi.getCandidate(id);
      setCandDetail(res.data?.candidate || res.data);
    } catch (err) {
      toast.error('Unable to load candidate', extractApiError(err));
    }
  };

  const handleCreateCandidate = async (e) => {
    e.preventDefault();
    if (candForm.name.trim().length < 2) {
      toast.error('Invalid name', 'Candidate full name must be at least 2 characters.');
      return;
    }
    const phoneCheck = validatePhoneNumber(candForm.phone, { required: true });
    if (!phoneCheck.valid) {
      toast.error('Invalid phone number', phoneCheck.error);
      return;
    }
    try {
      await recruitmentApi.createCandidate({
        name: candForm.name.trim(),
        email: candForm.email.trim() || undefined,
        phone: phoneCheck.normalized,
        currentLocation: candForm.currentLocation.trim() || undefined,
        currentTitle: candForm.currentTitle.trim() || undefined,
        totalExperienceYears: candForm.totalExperienceYears === '' ? 0 : Number(candForm.totalExperienceYears),
        expectedCTC: candForm.expectedCTC === '' ? 0 : Number(candForm.expectedCTC),
        noticePeriodDays: candForm.noticePeriodDays === '' ? 30 : Number(candForm.noticePeriodDays),
        skills: candForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        source: candForm.source,
        consent: { given: Boolean(candForm.consentGiven), method: 'recruiter_recorded' },
      });
      toast.success('Candidate added');
      setCandModalOpen(false);
      setCandForm({
        name: '',
        email: '',
        phone: '',
        currentLocation: '',
        currentTitle: '',
        totalExperienceYears: '',
        expectedCTC: '',
        noticePeriodDays: '',
        skillsText: '',
        source: 'linkedin',
        consentGiven: true,
      });
      load();
    } catch (err) {
      toast.error('Create failed', extractApiError(err));
    }
  };

  const handleUpdateCandidateCtc = async (e) => {
    e.preventDefault();
    if (!candDetail) return;
    try {
      const res = await recruitmentApi.updateCandidate(candDetail._id, {
        expectedCTC: Number(candDetail.expectedCTC || 0),
        noticePeriodDays: Number(candDetail.noticePeriodDays || 0),
      });
      setCandDetail((prev) => ({ ...(prev || {}), ...(res.data?.candidate || {}) }));
      toast.success('Candidate updated');
      load();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const handleDeleteCandidate = async (id) => {
    try {
      await recruitmentApi.deleteCandidate(id);
      toast.success('DPDP anonymization completed');
      setCandDetail(null);
      load();
    } catch (err) {
      toast.error('Anonymization failed', extractApiError(err));
    }
  };

  const handleUploadResume = async (id, file) => {
    if (!file) return;
    const check = await validateUploadFile(file, 'document');
    if (!check.valid) {
      toast.error('Invalid resume file', check.error);
      return;
    }
    try {
      await recruitmentApi.uploadResume(id, file);
      toast.success('Private resume uploaded');
      openCandidate(id);
      load();
    } catch (err) {
      toast.error('Resume upload failed', extractApiError(err));
    }
  };

  const handleDownloadResume = async (id) => {
    try {
      const res = await recruitmentApi.getResumeDownload(id);
      const url = res.data?.downloadUrl;
      if (url && isSafeDownloadUrl(url)) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        toast.error('Blocked unsafe link', 'Signed URL unavailable.');
      }
    } catch (err) {
      toast.error('Resume download failed', extractApiError(err));
    }
  };

  const openApplication = async (id) => {
    try {
      const res = await recruitmentApi.getApplication(id);
      const app = res.data?.application || res.data;
      setAppDetail(app);
      setStageForm({
        stage: app.stage || 'shortlisted',
        sharedWithClient: Boolean(app.sharedWithClient),
        note: '',
      });
      setClientFbText(app.clientFeedback || '');
    } catch (err) {
      toast.error('Failed to open application', extractApiError(err));
    }
  };

  const handleAddApplication = async (e) => {
    e.preventDefault();
    if (!appForm.requisitionId || !appForm.candidateId) {
      toast.error('Selection required', 'Choose both job requisition and candidate.');
      return;
    }
    try {
      await recruitmentApi.createApplication({
        requisitionId: appForm.requisitionId,
        candidateId: appForm.candidateId,
        matchScore: appForm.matchScore === '' ? 80 : Number(appForm.matchScore),
        screeningNotes: appForm.screeningNotes.trim() || undefined,
      });
      toast.success('Candidate added to pipeline');
      setAppModalOpen(false);
      setAppForm({ requisitionId: '', candidateId: '', matchScore: '', screeningNotes: '' });
      load();
    } catch (err) {
      toast.error('Pipeline add failed', extractApiError(err));
    }
  };

  const handleStageUpdate = async (e) => {
    e.preventDefault();
    if (!appDetail) return;
    try {
      const res = await recruitmentApi.updateApplicationStage(appDetail._id, {
        stage: stageForm.stage,
        sharedWithClient: Boolean(stageForm.sharedWithClient),
        note: stageForm.note.trim() || undefined,
      });
      const updated = res.data?.application;
      setAppDetail((prev) => {
        if (!updated) return prev;
        return {
          ...(prev || {}),
          ...updated,
          candidateId: typeof updated.candidateId === 'string' ? prev?.candidateId : updated.candidateId,
          requisitionId: typeof updated.requisitionId === 'string' ? prev?.requisitionId : updated.requisitionId,
        };
      });
      toast.success('Stage updated');
      load();
    } catch (err) {
      toast.error('Stage update failed', extractApiError(err));
    }
  };

  const handleClientFeedback = async (e) => {
    e.preventDefault();
    if (!appDetail) return;
    if (clientFbText.trim().length < 2) {
      toast.error('Feedback required', 'Provide feedback notes (min 2 characters).');
      return;
    }
    try {
      const res = await recruitmentApi.submitClientFeedback(appDetail._id, clientFbText.trim());
      const updated = res.data?.application;
      setAppDetail((prev) => {
        if (!updated) return prev;
        return {
          ...(prev || {}),
          ...updated,
          candidateId: typeof updated.candidateId === 'string' ? prev?.candidateId : updated.candidateId,
          requisitionId: typeof updated.requisitionId === 'string' ? prev?.requisitionId : updated.requisitionId,
        };
      });
      toast.success('Feedback sent to recruiter');
      load();
    } catch (err) {
      toast.error('Feedback failed', extractApiError(err));
    }
  };

  const openInterview = async (id) => {
    try {
      const res = await recruitmentApi.getInterview(id);
      const iv = res.data?.interview || res.data;
      setIntDetail(iv);
      setIntUpdateForm({
        status: iv.status === 'scheduled' ? 'completed' : iv.status,
        rating: iv.feedback?.rating ?? 5,
        recommendation: iv.feedback?.recommendation || 'proceed',
        comments: iv.feedback?.comments || '',
      });
    } catch (err) {
      toast.error('Unable to inspect interview', extractApiError(err));
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    if (!intForm.applicationId) {
      toast.error('Application required', 'Choose a candidate pipeline application.');
      return;
    }
    const ts = Date.parse(intForm.scheduledAt);
    if (!intForm.scheduledAt || Number.isNaN(ts)) {
      toast.error('Invalid date/time', 'Provide a valid interview schedule time.');
      return;
    }
    const cleanLink = intForm.meetingLink.trim();
    if (cleanLink && !isSafeHttpUrl(cleanLink)) {
      toast.error('Invalid meeting URL', 'Use a valid https:// or http:// link.');
      return;
    }
    try {
      await recruitmentApi.scheduleInterview({
        applicationId: intForm.applicationId,
        round: Number(intForm.round || 1),
        mode: intForm.mode,
        scheduledAt: new Date(ts).toISOString(),
        durationMinutes: Number(intForm.durationMinutes || 45),
        meetingLink: cleanLink || undefined,
        interviewers: intForm.interviewerName.trim()
          ? [{ name: intForm.interviewerName.trim(), email: intForm.interviewerEmail.trim() || undefined }]
          : [],
      });
      toast.success('Interview scheduled & invites sent');
      setIntModalOpen(false);
      setIntForm({
        applicationId: '',
        round: 1,
        mode: 'video',
        scheduledAt: '',
        durationMinutes: 45,
        meetingLink: '',
        interviewerName: '',
        interviewerEmail: '',
      });
      load();
    } catch (err) {
      toast.error('Schedule failed', extractApiError(err));
    }
  };

  const handleUpdateInterview = async (e) => {
    e.preventDefault();
    if (!intDetail) return;
    try {
      await recruitmentApi.updateInterview(intDetail._id, {
        status: intUpdateForm.status,
        feedback: {
          rating: Number(intUpdateForm.rating),
          recommendation: intUpdateForm.recommendation,
          comments: intUpdateForm.comments.trim() || undefined,
        },
      });
      toast.success('Interview feedback saved');
      setIntDetail(null);
      load();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const tabs = [
    { key: 'jobs', label: `Job Requisitions (${jobs.length})` },
    { key: 'applications', label: `Pipeline (${applications.length})` },
    ...(!isClient
      ? [
          { key: 'candidates', label: `Talent Pool (${candidates.length})` },
          { key: 'interviews', label: `Interviews (${interviews.length})` },
        ]
      : []),
  ];

  return (
    <div>
      <PageHeader
        badge="SERVICE LINE 01 • ATS-LITE"
        title="Recruitment Operations"
        description={
          isClient
            ? 'View your open job requisitions and shortlisted candidates shared for review.'
            : 'Manage job requisitions, DPDP-consent candidates, shortlists, and interviews.'
        }
        actions={
          isStaff && (
            <div className="flex flex-wrap gap-2">
              {user?.role === ROLES.ADMIN && (
                <Button size="sm" variant="secondary" onClick={load} disabled={loading}>
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => setAppModalOpen(true)}>
                <UserPlus className="h-3.5 w-3.5" /> Add to Pipeline
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setCandModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> Candidate
              </Button>
              <Button size="sm" variant="primary" onClick={() => setJobModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> Job Requisition
              </Button>
            </div>
          )
        }
      />

      <div className="mb-6 flex flex-wrap gap-2 border-b border-surface-border pb-3 dark:border-white/10">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === t.key
                ? 'bg-brand-navy text-white dark:bg-brand-cyan'
                : 'bg-white border border-surface-border text-slate-600 hover:bg-slate-50 dark:bg-obsidian-900 dark:border-white/10 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Card><TableSkeleton /></Card>
      ) : tab === 'jobs' ? (
        jobs.length === 0 ? (
          <EmptyState icon={Briefcase} title="No job requisitions" />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {jobs.map((j) => (
              <Card key={j._id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <CodeBadge code={j.code} />
                    <StatusBadge status={j.status} />
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-obsidian-900 dark:text-white">{j.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {j.clientId?.companyName} • {j.location} • {j.openings} openings
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-surface-border dark:border-white/10 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>
                    {formatCurrency(j.compensation?.min)} – {formatCurrency(j.compensation?.max)} / yr
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => openJob(j._id)}>
                    <Eye className="h-3.5 w-3.5" /> Inspect
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : tab === 'applications' ? (
        applications.length === 0 ? (
          <EmptyState icon={UserPlus} title="Pipeline is empty" />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-surface-border bg-surface-canvas text-xs font-semibold uppercase text-slate-500 dark:border-white/10 dark:bg-obsidian-950">
                  <tr>
                    <th className="px-5 py-3.5">Candidate</th>
                    <th className="px-5 py-3.5">Requisition</th>
                    <th className="px-5 py-3.5">Stage</th>
                    <th className="px-5 py-3.5">Updated</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border dark:divide-white/10">
                  {applications.map((a) => (
                    <tr key={a._id} className="hover:bg-surface-canvas/50 dark:hover:bg-white/5">
                      <td className="px-5 py-4 font-semibold text-obsidian-900 dark:text-white">{a.candidateId?.name || 'Candidate'}</td>
                      <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">{a.requisitionId?.title}</td>
                      <td className="px-5 py-4"><StatusBadge status={a.stage} /></td>
                      <td className="px-5 py-4 text-xs text-slate-500">{formatDate(a.updatedAt)}</td>
                      <td className="px-5 py-4 text-right space-x-2">
                        <Button size="sm" variant="secondary" onClick={() => openApplication(a._id)}>
                          <Eye className="h-3.5 w-3.5" /> Manage
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : tab === 'candidates' ? (
        <div className="grid gap-4 md:grid-cols-2">
          {candidates.map((c) => (
            <Card key={c._id} className="p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-obsidian-900 dark:text-white">{c.name}</h3>
                  <p className="text-xs text-slate-500">{c.currentTitle} • {c.currentLocation} • {c.totalExperienceYears} yrs exp</p>
                </div>
                {c.consent?.given && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> DPDP Consent
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(c.skills || []).map((sk) => (
                  <span key={sk} className="rounded-md bg-slate-100 dark:bg-obsidian-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">{sk}</span>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-surface-border dark:border-white/10">
                <span className="text-xs text-slate-500">Notice: {c.noticePeriodDays} days</span>
                <Button size="sm" variant="secondary" onClick={() => openCandidate(c._id)}>
                  <Eye className="h-3.5 w-3.5" /> Profile & CV
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" variant="primary" onClick={() => setIntModalOpen(true)}>
              <Calendar className="h-3.5 w-3.5" /> Schedule Interview
            </Button>
          </div>
          {interviews.length === 0 ? (
            <EmptyState icon={Calendar} title="No interviews scheduled" />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {interviews.map((iv) => (
                <Card key={iv._id} className="p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-brand-cyan">Round {iv.round} • {iv.mode}</span>
                    <StatusBadge status={iv.status} />
                  </div>
                  <h3 className="font-display font-bold text-obsidian-900 dark:text-white">
                    {iv.applicationId?.candidateId?.name || 'Candidate'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {iv.applicationId?.requisitionId?.title} • {formatDateTime(iv.scheduledAt)} ({iv.durationMinutes} min)
                  </p>
                  <div className="pt-2 flex items-center justify-between">
                    {iv.meetingLink && isSafeHttpUrl(iv.meetingLink) ? (
                      <a href={iv.meetingLink} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand-cyan underline">Join Meeting</a>
                    ) : <span />}
                    <Button size="sm" variant="secondary" onClick={() => openInterview(iv._id)}>
                      <Eye className="h-3.5 w-3.5" /> Log Feedback
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal open={jobModalOpen} onClose={() => setJobModalOpen(false)} title="Create Job Requisition">
        <form onSubmit={handleCreateJob} className="space-y-3">
          <Select label="Client *" required value={jobForm.clientId} onChange={(e) => setJobForm({ ...jobForm, clientId: e.target.value })}>
            <option value="">Select client</option>
            {clients.map((c) => <option key={c._id} value={c._id}>{c.code} — {c.companyName}</option>)}
          </Select>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Job Title *" required minLength={3} maxLength={160} value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} />
            <Input label="Location *" required minLength={2} maxLength={150} value={jobForm.location} onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })} />
          </div>
          <Textarea label="Job Description *" required minLength={10} value={jobForm.jobDescription} onChange={(e) => setJobForm({ ...jobForm, jobDescription: e.target.value })} />
          <Textarea label="Selection Criteria (one per line) *" required value={jobForm.criteriaText} onChange={(e) => setJobForm({ ...jobForm, criteriaText: e.target.value })} />
          <Input label="Skills (comma-separated)" value={jobForm.skillsText} onChange={(e) => setJobForm({ ...jobForm, skillsText: e.target.value })} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Min CTC *" type="number" min={0} required value={jobForm.minComp} onChange={(e) => setJobForm({ ...jobForm, minComp: e.target.value })} />
            <Input label="Max CTC *" type="number" min={0} required value={jobForm.maxComp} onChange={(e) => setJobForm({ ...jobForm, maxComp: e.target.value })} />
            <Input label="Target Date *" type="date" required value={jobForm.targetCloseDate} onChange={(e) => setJobForm({ ...jobForm, targetCloseDate: e.target.value })} />
          </div>
          <Button type="submit" variant="primary" className="w-full">Publish Requisition</Button>
        </form>
      </Modal>

      <Modal open={Boolean(jobDetail)} onClose={() => setJobDetail(null)} title={jobDetail ? `${jobDetail.code} — ${jobDetail.title}` : 'Job Detail'}>
        {jobDetail && (
          <div className="space-y-4 text-xs">
            <p className="text-slate-600 dark:text-slate-300">{jobDetail.jobDescription}</p>
            {jobReport && (
              <div className="rounded-lg border border-surface-border p-3 dark:border-white/10 space-y-2">
                <p className="font-semibold uppercase text-brand-cyan flex items-center gap-1"><BarChart3 className="h-3.5 w-3.5" /> Pipeline Conversion</p>
                <p>Total Applicants: <strong>{jobReport.totalApplications ?? jobReport.totalApplicants ?? 0}</strong> • Scheduled Interviews: <strong>{jobReport.scheduledInterviews ?? jobReport.upcomingInterviews ?? 0}</strong></p>
                <div className="flex flex-wrap gap-2">
                  {(jobReport.stageBreakdown || jobReport.byStage || []).map((s) => (
                    <span key={s._id} className="rounded bg-surface-muted px-2 py-0.5 font-mono dark:bg-obsidian-800">{s._id}: {s.count}</span>
                  ))}
                </div>
              </div>
            )}
            {isStaff && (
              <div className="flex flex-wrap gap-2">
                {['open', 'on_hold', 'filled', 'closed'].map((st) => (
                  <Button key={st} size="sm" variant={jobDetail.status === st ? 'primary' : 'secondary'} onClick={() => handleUpdateJobStatus(jobDetail, st)}>
                    {st.replace('_', ' ')}
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={candModalOpen} onClose={() => setCandModalOpen(false)} title="Add Candidate (DPDP Compliant)">
        <form onSubmit={handleCreateCandidate} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Full Name *" required minLength={2} maxLength={120} value={candForm.name} onChange={(e) => setCandForm({ ...candForm, name: e.target.value })} />
            <Input label="Email *" type="email" required value={candForm.email} onChange={(e) => setCandForm({ ...candForm, email: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <PhoneInput label="Phone *" required value={candForm.phone} onChange={(e) => setCandForm({ ...candForm, phone: e.target.value })} />
            <Input label="Current Title" value={candForm.currentTitle} onChange={(e) => setCandForm({ ...candForm, currentTitle: e.target.value })} />
          </div>
          <Input label="Skills (comma-separated)" value={candForm.skillsText} onChange={(e) => setCandForm({ ...candForm, skillsText: e.target.value })} />
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={candForm.consentGiven} onChange={(e) => setCandForm({ ...candForm, consentGiven: e.target.checked })} />
            Candidate provided explicit DPDP consent
          </label>
          <Button type="submit" variant="primary" className="w-full">Save Candidate</Button>
        </form>
      </Modal>

      <Modal open={Boolean(candDetail)} onClose={() => setCandDetail(null)} title={candDetail ? candDetail.name : 'Candidate'}>
        {candDetail && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-surface-border p-3 dark:border-white/10 space-y-2">
              <p className="font-semibold">Resume File</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer rounded-lg border border-surface-border px-2.5 py-1.5 font-semibold dark:border-white/15 dark:text-white">
                  <Upload className="inline h-3.5 w-3.5 mr-1" /> Upload CV
                  <input
                    type="file"
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadResume(candDetail._id, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                {candDetail.resumeFile && (
                  <Button size="sm" variant="secondary" onClick={() => handleDownloadResume(candDetail._id)}>
                    <Download className="h-3.5 w-3.5" /> Signed CV Download
                  </Button>
                )}
              </div>
            </div>

            <form onSubmit={handleUpdateCandidateCtc} className="grid gap-3 sm:grid-cols-2">
              <Input label="Expected CTC" type="number" min={0} step="any" value={candDetail.expectedCTC ?? 0} onChange={(e) => setCandDetail({ ...candDetail, expectedCTC: e.target.value })} />
              <Input label="Notice (days)" type="number" min={0} max={365} step="1" value={candDetail.noticePeriodDays ?? 0} onChange={(e) => setCandDetail({ ...candDetail, noticePeriodDays: e.target.value })} />
              <div className="sm:col-span-2 flex justify-between gap-2">
                <Button type="button" size="sm" variant="danger" onClick={() => handleDeleteCandidate(candDetail._id)}>
                  <Trash2 className="h-3.5 w-3.5" /> DPDP Anonymize
                </Button>
                <Button type="submit" size="sm" variant="primary">Save Details</Button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      <Modal open={appModalOpen} onClose={() => setAppModalOpen(false)} title="Add Candidate to Requisition">
        <form onSubmit={handleAddApplication} className="space-y-3">
          <Select label="Job Requisition *" required value={appForm.requisitionId} onChange={(e) => setAppForm({ ...appForm, requisitionId: e.target.value })}>
            <option value="">Select requisition</option>
            {jobs.map((j) => <option key={j._id} value={j._id}>{j.code} — {j.title}</option>)}
          </Select>
          <Select label="Candidate *" required value={appForm.candidateId} onChange={(e) => setAppForm({ ...appForm, candidateId: e.target.value })}>
            <option value="">Select candidate</option>
            {candidates.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>
          <Input label="Match Score (0-100)" type="number" min={0} max={100} value={appForm.matchScore} onChange={(e) => setAppForm({ ...appForm, matchScore: e.target.value })} />
          <Textarea label="Screening Notes" value={appForm.screeningNotes} onChange={(e) => setAppForm({ ...appForm, screeningNotes: e.target.value })} />
          <Button type="submit" variant="primary" className="w-full">Add to Pipeline</Button>
        </form>
      </Modal>

      <Modal open={Boolean(appDetail)} onClose={() => { setAppDetail(null); setClientFbText(''); }} title="Application Pipeline Stage">
        {appDetail && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-sm text-obsidian-900 dark:text-white">{appDetail.candidateId?.name}</p>
                {appDetail.candidateId?.currentTitle && (
                  <p className="text-slate-500">
                    {appDetail.candidateId.currentTitle} • {appDetail.candidateId.totalExperienceYears ?? 0} yrs exp
                  </p>
                )}
              </div>
              <StatusBadge status={appDetail.stage} />
            </div>
            {appDetail.candidateId?.skills?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {appDetail.candidateId.skills.map((sk) => (
                  <span key={sk} className="rounded bg-surface-muted px-2 py-0.5 text-[11px] dark:bg-obsidian-800">{sk}</span>
                ))}
              </div>
            )}
            {appDetail.candidateId?._id && (
              <div>
                <Button size="sm" variant="secondary" onClick={() => handleDownloadResume(appDetail.candidateId._id)}>
                  <Download className="h-3.5 w-3.5" /> Download Candidate CV
                </Button>
              </div>
            )}
            {isStaff && (
              <form onSubmit={handleStageUpdate} className="space-y-3">
                <Select label="Advance Stage" value={stageForm.stage} onChange={(e) => setStageForm({ ...stageForm, stage: e.target.value })}>
                  {APP_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                </Select>
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input type="checkbox" checked={stageForm.sharedWithClient} onChange={(e) => setStageForm({ ...stageForm, sharedWithClient: e.target.checked })} />
                  Share candidate shortlist with Client
                </label>
                <Input label="Stage Note" value={stageForm.note} onChange={(e) => setStageForm({ ...stageForm, note: e.target.value })} />
                <Button type="submit" variant="primary" className="w-full">Update Stage</Button>
              </form>
            )}
            {isClient && (
              <form onSubmit={handleClientFeedback} className="space-y-3">
                <Textarea label="Shortlist Feedback *" required minLength={2} value={clientFbText} onChange={(e) => setClientFbText(e.target.value)} />
                <Button type="submit" variant="primary" className="w-full">
                  <MessageSquare className="h-3.5 w-3.5" /> Submit Client Feedback
                </Button>
              </form>
            )}
          </div>
        )}
      </Modal>

      <Modal open={intModalOpen} onClose={() => setIntModalOpen(false)} title="Schedule Interview">
        <form onSubmit={handleScheduleInterview} className="space-y-3">
          <Select label="Pipeline Application *" required value={intForm.applicationId} onChange={(e) => setIntForm({ ...intForm, applicationId: e.target.value })}>
            <option value="">Select application</option>
            {applications.map((a) => (
              <option key={a._id} value={a._id}>{a.candidateId?.name} — {a.requisitionId?.title}</option>
            ))}
          </Select>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Round" type="number" min={1} max={10} step="1" value={intForm.round} onChange={(e) => setIntForm({ ...intForm, round: e.target.value })} />
            <Select label="Mode" value={intForm.mode} onChange={(e) => setIntForm({ ...intForm, mode: e.target.value })}>
              <option value="video">Video</option>
              <option value="phone">Phone</option>
              <option value="in_person">In Person</option>
            </Select>
            <Input label="Minutes" type="number" min={5} max={480} step="5" value={intForm.durationMinutes} onChange={(e) => setIntForm({ ...intForm, durationMinutes: e.target.value })} />
          </div>
          <Input label="Scheduled Date & Time *" type="datetime-local" required value={intForm.scheduledAt} onChange={(e) => setIntForm({ ...intForm, scheduledAt: e.target.value })} />
          <Input label="Meeting Link" type="url" value={intForm.meetingLink} onChange={(e) => setIntForm({ ...intForm, meetingLink: e.target.value })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Interviewer Name" value={intForm.interviewerName} onChange={(e) => setIntForm({ ...intForm, interviewerName: e.target.value })} />
            <Input label="Interviewer Email" type="email" value={intForm.interviewerEmail} onChange={(e) => setIntForm({ ...intForm, interviewerEmail: e.target.value })} />
          </div>
          <Button type="submit" variant="primary" className="w-full">Send Interview Invite</Button>
        </form>
      </Modal>

      <Modal open={Boolean(intDetail)} onClose={() => setIntDetail(null)} title="Update Interview & Log Feedback">
        {intDetail && (
          <form onSubmit={handleUpdateInterview} className="space-y-3">
            <Select label="Status" value={intUpdateForm.status} onChange={(e) => setIntUpdateForm({ ...intUpdateForm, status: e.target.value })}>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="rescheduled">Rescheduled</option>
              <option value="cancelled">Cancelled</option>
              <option value="no_show">No Show</option>
            </Select>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Rating (1-5)" type="number" min={1} max={5} value={intUpdateForm.rating} onChange={(e) => setIntUpdateForm({ ...intUpdateForm, rating: e.target.value })} />
              <Select label="Recommendation" value={intUpdateForm.recommendation} onChange={(e) => setIntUpdateForm({ ...intUpdateForm, recommendation: e.target.value })}>
                <option value="proceed">Proceed</option>
                <option value="hold">Hold</option>
                <option value="reject">Reject</option>
              </Select>
            </div>
            <Textarea label="Panel Comments" value={intUpdateForm.comments} onChange={(e) => setIntUpdateForm({ ...intUpdateForm, comments: e.target.value })} />
            <Button type="submit" variant="primary" className="w-full">Save Evaluation</Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
