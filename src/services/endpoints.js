import { api, refreshAccessToken, rootClient, secureDownload } from './api';
import { env } from '../config/env';

const multipartHeaders = { headers: { 'Content-Type': 'multipart/form-data' } };

export const healthApi = {
  checkRoot: () => rootClient.get('/health').then((r) => r.data),
  checkV1: () => api.get('/health').then((r) => r.data),
};

export const publicApi = {
  getOverview: (params) => api.get('/public/overview', { params }).then((r) => r.data),
  getContent: (params) => api.get('/public/content', { params }).then((r) => r.data),
  getSocialLinks: (params) => api.get('/public/social-links', { params }).then((r) => r.data),
  getIndustries: () => api.get('/public/industries').then((r) => r.data),
  getServices: (vertical) =>
    api.get('/public/services', { params: vertical ? { vertical } : {} }).then((r) => r.data),
  getServiceBySlug: (slug) => api.get(`/public/services/${encodeURIComponent(slug)}`).then((r) => r.data),
  getActivePromotion: (params) => api.get('/public/promotions/active', { params }).then((r) => r.data),
  trackPromotion: (id, action) =>
    api.post(`/public/promotions/${encodeURIComponent(id)}/track`, { action }).then((r) => r.data),
  submitPromoCallback: (id, payload) =>
    api.post(`/public/promotions/${encodeURIComponent(id)}/callback`, payload).then((r) => r.data),
  submitInquiry: (payload, config = {}) => api.post('/public/inquiries', payload, config).then((r) => r.data),
  getSitemap: () => api.get('/public/sitemap.xml', { responseType: 'text' }).then((r) => r.data),
  getRobots: () => api.get('/public/robots.txt', { responseType: 'text' }).then((r) => r.data),
  sitemapUrl: `${env.apiBaseUrl}/public/sitemap.xml`,
  robotsUrl: `${env.apiBaseUrl}/public/robots.txt`,
};

export const authApi = {
  signup: (payload) => api.post('/auth/signup', payload).then((r) => r.data),
  verifyEmail: (payload) => api.post('/auth/verify-email', payload).then((r) => r.data),
  resendVerification: (payload) => api.post('/auth/resend-verification', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  refresh: () => refreshAccessToken('user'),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  inviteUser: (payload) => api.post('/auth/invite', payload).then((r) => r.data),
  acceptInvite: (payload) => api.post('/auth/accept-invite', payload).then((r) => r.data),
  forgotPassword: (payload) => api.post('/auth/forgot-password', payload).then((r) => r.data),
  resetPassword: (payload) => api.post('/auth/reset-password', payload).then((r) => r.data),
  me: (config) => api.get('/auth/me', config).then((r) => r.data),
  changePassword: (payload) => api.patch('/auth/me/password', payload).then((r) => r.data),
};

export const usersApi = {
  getMe: () => api.get('/users/me').then((r) => r.data),
  updateMe: (payload) => {
    if (payload instanceof FormData) {
      return api.patch('/users/me', payload, multipartHeaders).then((r) => r.data);
    }
    return api.patch('/users/me', payload).then((r) => r.data);
  },
  uploadAvatar: (file) => {
    const fd = new FormData();
    fd.append('avatar', file);
    return api.post('/users/me/avatar', fd, multipartHeaders).then((r) => r.data);
  },
  deleteAvatar: () => api.delete('/users/me/avatar').then((r) => r.data),
  getMyInquiries: (params) => api.get('/users/me/inquiries', { params }).then((r) => r.data),
};

export const uploadsApi = {
  getAuth: () => api.get('/uploads/auth').then((r) => r.data),
  list: (params) => api.get('/uploads', { params }).then((r) => r.data),
  uploadImage: (file, folder, category) => {
    const fd = new FormData();
    fd.append('image', file);
    if (folder) fd.append('folder', folder);
    if (category) fd.append('category', category);
    return api.post('/uploads/image', fd, multipartHeaders).then((r) => r.data);
  },
  getMeta: (fileId) => api.get(`/uploads/${fileId}`).then((r) => r.data),
  remove: (fileId) => api.delete(`/uploads/${fileId}`).then((r) => r.data),
};

export const adminAuthApi = {
  login: (payload) => api.post('/admin/auth/login', payload).then((r) => r.data),
  refresh: () => refreshAccessToken('admin'),
  logout: () => api.post('/admin/auth/logout').then((r) => r.data),
  me: (config) => api.get('/admin/auth/me', config).then((r) => r.data),
  changePassword: (payload) => api.patch('/admin/auth/password', payload).then((r) => r.data),
};

export const adminApi = {
  dashboard: () => api.get('/admin/dashboard').then((r) => r.data),
  listUsers: (params) => api.get('/admin/users', { params }).then((r) => r.data),
  getUser: (id) => api.get(`/admin/users/${id}`).then((r) => r.data),
  updateUser: (id, payload) => api.patch(`/admin/users/${id}`, payload).then((r) => r.data),
  updateUserStatus: (id, payload) => api.patch(`/admin/users/${id}/status`, payload).then((r) => r.data),
  uploadUserAvatar: (id, file) => {
    const fd = new FormData();
    fd.append('avatar', file);
    return api.post(`/admin/users/${id}/avatar`, fd, multipartHeaders).then((r) => r.data);
  },
  deleteUserAvatar: (id) => api.delete(`/admin/users/${id}/avatar`).then((r) => r.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((r) => r.data),
  getSettings: () => api.get('/admin/settings').then((r) => r.data),
  updateSettings: (payload) => api.patch('/admin/settings', payload).then((r) => r.data),
  getContent: () => api.get('/admin/content').then((r) => r.data),
  updateContent: (payload) => api.patch('/admin/content', payload).then((r) => r.data),
  uploadContentMedia: (file, section, itemId, mode) => {
    const fd = new FormData();
    fd.append('image', file);
    fd.append('section', section);
    if (itemId) fd.append('itemId', itemId);
    if (mode) fd.append('mode', mode);
    return api.post('/admin/content/media', fd, multipartHeaders).then((r) => r.data);
  },
  broadcastNotification: (payload) => api.post('/admin/notifications', payload).then((r) => r.data),
  listSocialLinks: () => api.get('/admin/social-links').then((r) => r.data),
  createSocialLink: (payload) => api.post('/admin/social-links', payload).then((r) => r.data),
  updateSocialLink: (id, payload) => api.patch(`/admin/social-links/${id}`, payload).then((r) => r.data),
  deleteSocialLink: (id) => api.delete(`/admin/social-links/${id}`).then((r) => r.data),
  reorderSocialLinks: (orderedIds) =>
    api.patch('/admin/social-links/reorder', { orderedIds }).then((r) => r.data),
  seedDefaultSocialLinks: (mode = 'merge') =>
    api.post('/admin/social-links/seed-defaults', { mode }).then((r) => r.data),
  auditLogs: (params) => api.get('/admin/audit-logs', { params }).then((r) => r.data),
};

export const servicesApi = {
  list: () => api.get('/services').then((r) => r.data),
  get: (id) => api.get(`/services/${id}`).then((r) => r.data),
  create: (payload) => api.post('/services', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/services/${id}`, payload).then((r) => r.data),
  toggle: (id, isActive) => api.patch(`/services/${id}/toggle`, { isActive }).then((r) => r.data),
  uploadImage: (id, file) => {
    const fd = new FormData();
    fd.append('image', file);
    return api.post(`/services/${id}/image`, fd, multipartHeaders).then((r) => r.data);
  },
  deleteImage: (id) => api.delete(`/services/${id}/image`).then((r) => r.data),
  remove: (id) => api.delete(`/services/${id}`).then((r) => r.data),
};

export const inquiriesApi = {
  list: (params) => api.get('/inquiries', { params }).then((r) => r.data),
  get: (id) => api.get(`/inquiries/${id}`).then((r) => r.data),
  create: (payload) => api.post('/inquiries', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/inquiries/${id}`, payload).then((r) => r.data),
  addNote: (id, text) => api.post(`/inquiries/${id}/notes`, { text }).then((r) => r.data),
  deleteNote: (id, noteId) => api.delete(`/inquiries/${id}/notes/${noteId}`).then((r) => r.data),
  exportCsv: (params) => secureDownload('/inquiries/export', 'lch-inquiries.csv', { params }),
  convert: (id, payload) => api.post(`/inquiries/${id}/convert`, payload).then((r) => r.data),
  archive: (id) => api.delete(`/inquiries/${id}`).then((r) => r.data),
};

export const clientsApi = {
  list: (params) => api.get('/clients', { params }).then((r) => r.data),
  get: (id) => api.get(`/clients/${id}`).then((r) => r.data),
  create: (payload) => api.post('/clients', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/clients/${id}`, payload).then((r) => r.data),
  uploadLogo: (id, file) => {
    const fd = new FormData();
    fd.append('logo', file);
    return api.post(`/clients/${id}/logo`, fd, multipartHeaders).then((r) => r.data);
  },
  deleteLogo: (id) => api.delete(`/clients/${id}/logo`).then((r) => r.data),
  remove: (id) => api.delete(`/clients/${id}`).then((r) => r.data),
};

export const proposalsApi = {
  list: (params) => api.get('/proposals', { params }).then((r) => r.data),
  get: (id) => api.get(`/proposals/${id}`).then((r) => r.data),
  downloadPdf: (id, code) => secureDownload(`/proposals/${id}/pdf`, `${code || 'proposal'}.pdf`),
  create: (payload) => api.post('/proposals', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/proposals/${id}`, payload).then((r) => r.data),
  revise: (id, payload = {}) => api.post(`/proposals/${id}/revise`, payload).then((r) => r.data),
  send: (id) => api.post(`/proposals/${id}/send`).then((r) => r.data),
  respond: (id, payload) => api.post(`/proposals/${id}/respond`, payload).then((r) => r.data),
};

export const projectsApi = {
  list: (params) => api.get('/projects', { params }).then((r) => r.data),
  create: (payload) => api.post('/projects', payload).then((r) => r.data),
  get: (id) => api.get(`/projects/${id}`).then((r) => r.data),
  update: (id, payload) => api.patch(`/projects/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/projects/${id}`).then((r) => r.data),
  assignTeam: (id, payload) => api.post(`/projects/${id}/team`, payload).then((r) => r.data),
  updateMilestone: (id, milestoneId, payload) =>
    api.patch(`/projects/${id}/milestones/${milestoneId}`, payload).then((r) => r.data),
  addUpdate: (id, payload) => api.post(`/projects/${id}/updates`, payload).then((r) => r.data),
  handover: (id, notes) => api.post(`/projects/${id}/handover`, { notes }).then((r) => r.data),
  submitFeedback: (id, payload) => api.post(`/projects/${id}/feedback`, payload).then((r) => r.data),
  uploadAttachment: (id, file, label) => {
    const fd = new FormData();
    fd.append('file', file);
    if (label) fd.append('label', label);
    return api.post(`/projects/${id}/attachments`, fd, multipartHeaders).then((r) => r.data);
  },
  getAttachmentDownload: (id, attachmentId) =>
    api.get(`/projects/${id}/attachments/${attachmentId}`).then((r) => r.data),
  deleteAttachment: (id, attachmentId) =>
    api.delete(`/projects/${id}/attachments/${attachmentId}`).then((r) => r.data),
  getContentCalendar: (id, params) =>
    api.get(`/projects/${id}/content-calendar`, { params }).then((r) => r.data),
  addContentCalendar: (id, payload) =>
    api.post(`/projects/${id}/content-calendar`, payload).then((r) => r.data),
  updateContentCalendar: (id, itemId, payload) =>
    api.patch(`/projects/${id}/content-calendar/${itemId}`, payload).then((r) => r.data),
  uploadContentCreative: (id, itemId, file) => {
    const fd = new FormData();
    fd.append('creative', file);
    return api.post(`/projects/${id}/content-calendar/${itemId}/creative`, fd, multipartHeaders).then((r) => r.data);
  },
  deleteContentCalendar: (id, itemId) =>
    api.delete(`/projects/${id}/content-calendar/${itemId}`).then((r) => r.data),
  getOpsReports: (id, params) => api.get(`/projects/${id}/ops-reports`, { params }).then((r) => r.data),
  addOpsReport: (id, payload) => api.post(`/projects/${id}/ops-reports`, payload).then((r) => r.data),
};

export const tasksApi = {
  list: (params) => api.get('/tasks', { params }).then((r) => r.data),
  get: (id) => api.get(`/tasks/${id}`).then((r) => r.data),
  create: (payload) => api.post('/tasks', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/tasks/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/tasks/${id}`).then((r) => r.data),
  addComment: (id, text) => api.post(`/tasks/${id}/comments`, { text }).then((r) => r.data),
};

export const ticketsApi = {
  list: (params) => api.get('/tickets', { params }).then((r) => r.data),
  get: (id) => api.get(`/tickets/${id}`).then((r) => r.data),
  create: (payload) => api.post('/tickets', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/tickets/${id}`, payload).then((r) => r.data),
  reply: (id, payload) => api.post(`/tickets/${id}/replies`, payload).then((r) => r.data),
};

export const specialistsApi = {
  list: (params) => api.get('/specialists', { params }).then((r) => r.data),
  get: (id) => api.get(`/specialists/${id}`).then((r) => r.data),
  create: (payload) => api.post('/specialists', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/specialists/${id}`, payload).then((r) => r.data),
  uploadPhoto: (id, file) => {
    const fd = new FormData();
    fd.append('photo', file);
    return api.post(`/specialists/${id}/photo`, fd, multipartHeaders).then((r) => r.data);
  },
  deletePhoto: (id) => api.delete(`/specialists/${id}/photo`).then((r) => r.data),
  evaluate: (id, payload) => api.post(`/specialists/${id}/evaluate`, payload).then((r) => r.data),
  updatePerformance: (id, payload) =>
    api.patch(`/specialists/${id}/performance`, payload).then((r) => r.data),
};

export const recruitmentApi = {
  listJobs: (params) => api.get('/recruitment/jobs', { params }).then((r) => r.data),
  getJob: (id) => api.get(`/recruitment/jobs/${id}`).then((r) => r.data),
  getJobReport: (id) => api.get(`/recruitment/jobs/${id}/report`).then((r) => r.data),
  createJob: (payload) => api.post('/recruitment/jobs', payload).then((r) => r.data),
  updateJob: (id, payload) => api.patch(`/recruitment/jobs/${id}`, payload).then((r) => r.data),
  listCandidates: (params) => api.get('/recruitment/candidates', { params }).then((r) => r.data),
  getCandidate: (id) => api.get(`/recruitment/candidates/${id}`).then((r) => r.data),
  createCandidate: (payload) => api.post('/recruitment/candidates', payload).then((r) => r.data),
  updateCandidate: (id, payload) => api.patch(`/recruitment/candidates/${id}`, payload).then((r) => r.data),
  deleteCandidate: (id) => api.delete(`/recruitment/candidates/${id}`).then((r) => r.data),
  uploadResume: (id, file) => {
    const fd = new FormData();
    fd.append('resume', file);
    return api.post(`/recruitment/candidates/${id}/resume`, fd, multipartHeaders).then((r) => r.data);
  },
  getResumeDownload: (id) => api.get(`/recruitment/candidates/${id}/resume`).then((r) => r.data),
  listApplications: (params) => api.get('/recruitment/applications', { params }).then((r) => r.data),
  getApplication: (id) => api.get(`/recruitment/applications/${id}`).then((r) => r.data),
  createApplication: (payload) => api.post('/recruitment/applications', payload).then((r) => r.data),
  updateApplicationStage: (id, payload) =>
    api.patch(`/recruitment/applications/${id}/stage`, payload).then((r) => r.data),
  submitClientFeedback: (id, clientFeedback) =>
    api.post(`/recruitment/applications/${id}/client-feedback`, { clientFeedback }).then((r) => r.data),
  listInterviews: (params) => api.get('/recruitment/interviews', { params }).then((r) => r.data),
  getInterview: (id) => api.get(`/recruitment/interviews/${id}`).then((r) => r.data),
  scheduleInterview: (payload) => api.post('/recruitment/interviews', payload).then((r) => r.data),
  updateInterview: (id, payload) => api.patch(`/recruitment/interviews/${id}`, payload).then((r) => r.data),
};

export const invoicesApi = {
  summary: () => api.get('/invoices/summary').then((r) => r.data),
  list: (params) => api.get('/invoices', { params }).then((r) => r.data),
  get: (id) => api.get(`/invoices/${id}`).then((r) => r.data),
  downloadPdf: (id, number) => secureDownload(`/invoices/${id}/pdf`, `${number || 'invoice'}.pdf`),
  create: (payload) => api.post('/invoices', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/invoices/${id}`, payload).then((r) => r.data),
  recordPayment: (id, payload) => api.post(`/invoices/${id}/payments`, payload).then((r) => r.data),
  updateStatus: (id, payload) => api.patch(`/invoices/${id}/status`, payload).then((r) => r.data),
};

export const reportsApi = {
  mySummary: () => api.get('/reports/my-summary').then((r) => r.data),
  summary: () => api.get('/reports/summary').then((r) => r.data),
  downloadInquiriesCsv: (params) =>
    secureDownload('/reports/inquiries.csv', 'lch-inquiries.csv', { params }),
};

export const notificationsApi = {
  list: (params) => api.get('/notifications', { params }).then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.post('/notifications/read-all').then((r) => r.data),
};

export const careerApi = {
  listDomains: () => api.get('/career').then((r) => r.data),
  getDomain: (id) => api.get(`/career/${id}`).then((r) => r.data),
  updateDomain: (id, payload) => api.put(`/career/${id}`, payload).then((r) => r.data),
  deleteDomain: (id) => api.delete(`/career/${id}`).then((r) => r.data),
  apply: (payload) => api.post('/career/apply', payload).then((r) => r.data),
  listApplications: (params) => api.get('/career/applications', { params }).then((r) => r.data),
  getApplication: (id) => api.get(`/career/applications/${id}`).then((r) => r.data),
  updateApplicationStatus: (id, status) =>
    api.patch(`/career/applications/${id}/status`, { status }).then((r) => r.data),
};

export const promotionsApi = {
  list: (params) => api.get('/admin/promotions', { params }).then((r) => r.data),
  create: (payload) => api.post('/admin/promotions', payload).then((r) => r.data),
  update: (id, payload) =>
    api.patch(`/admin/promotions/${encodeURIComponent(id)}`, payload).then((r) => r.data),
  updateStatus: (id, status) =>
    api.patch(`/admin/promotions/${encodeURIComponent(id)}/status`, { status }).then((r) => r.data),
  remove: (id) => api.delete(`/admin/promotions/${encodeURIComponent(id)}`).then((r) => r.data),
  uploadBanner: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return api.post('/admin/promotions/upload-banner', fd, multipartHeaders).then((r) => r.data);
  },
  generateBanner: (payload) =>
    api.post('/admin/promotions/generate-banner', payload).then((r) => r.data),
};
