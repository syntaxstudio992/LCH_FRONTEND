import { Component, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import { ThemeProvider } from './hooks/useTheme';
import { PublicLayout } from './components/layout/PublicLayout';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './features/public/LandingPage';
import { ServicesPage } from './features/public/ServicesPage';
import { ServiceDetailPage } from './features/public/ServiceDetailPage';
import { AboutPage } from './features/public/AboutPage';
import { ContactPage } from './features/public/ContactPage';
import {
  AcceptInvitePage,
  AdminLoginPage,
  ForgotPasswordPage,
  LoginPage,
  ResetPasswordPage,
  SignupPage,
  VerifyEmailPage,
} from './features/auth/AuthPages';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { ProposalsPage } from './features/proposals/ProposalsPage';
import { ProjectsPage } from './features/projects/ProjectsPage';
import { ProjectDetailPage } from './features/projects/ProjectDetailPage';
import { ClientsPage, InquiriesPage } from './features/crm/CrmPages';
import {
  ReportsPage,
  ServicesAdminPage,
  SpecialistsPage,
  TasksPage,
} from './features/operations/OperationsPages';
import { RecruitmentPage } from './features/recruitment/RecruitmentPage';
import { InvoicesPage, TicketsPage } from './features/billing/BillingAndTicketsPages';
import {
  AdminAuditLogsPage,
  AdminSettingsPage,
  AdminUsersPage,
  NotificationsPage,
  ProfilePage,
} from './features/admin/AdminPages';
import { Skeleton } from './components/ui/Primitives';
import { INTERNAL_ROLES, ROLES } from './utils/constants';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-surface-canvas dark:bg-obsidian-950 p-6">
          <div className="max-w-md rounded-xl border border-surface-border bg-white dark:border-white/10 dark:bg-obsidian-900 p-6 text-center space-y-4">
            <h1 className="font-display text-xl font-bold text-obsidian-900 dark:text-white">
              Unable to render view
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              An unexpected error occurred. Reload the page to restore your session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-brand-navy px-4 py-2 text-xs font-semibold text-white dark:bg-brand-cyan"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function ProtectedRoute({ children, allowedRoles = null }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/app" replace />;
  }
  return children;
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <BrowserRouter>
                <ScrollToTop />
                <Routes>
                  <Route element={<PublicLayout />}>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/services" element={<ServicesPage />} />
                    <Route path="/services/:slug" element={<ServiceDetailPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                  </Route>

                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route path="/verify-email" element={<VerifyEmailPage />} />
                  <Route path="/accept-invite" element={<AcceptInvitePage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />

                  <Route
                    path="/app"
                    element={
                      <ProtectedRoute>
                        <AppShell />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<DashboardPage />} />
                    <Route
                      path="proposals"
                      element={
                        <ProtectedRoute allowedRoles={[...INTERNAL_ROLES, ROLES.CLIENT]}>
                          <ProposalsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="projects" element={<ProjectsPage />} />
                    <Route path="projects/:id" element={<ProjectDetailPage />} />
                    <Route
                      path="inquiries"
                      element={
                        <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.DELIVERY_LEAD]}>
                          <InquiriesPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="clients"
                      element={
                        <ProtectedRoute allowedRoles={[...INTERNAL_ROLES, ROLES.CLIENT]}>
                          <ClientsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="tasks"
                      element={
                        <ProtectedRoute allowedRoles={[...INTERNAL_ROLES, ROLES.SPECIALIST]}>
                          <TasksPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="specialists"
                      element={
                        <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.DELIVERY_LEAD]}>
                          <SpecialistsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="recruitment"
                      element={
                        <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.RECRUITER, ROLES.CLIENT]}>
                          <RecruitmentPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="services"
                      element={
                        <ProtectedRoute allowedRoles={INTERNAL_ROLES}>
                          <ServicesAdminPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="tickets"
                      element={
                        <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.DELIVERY_LEAD, ROLES.CLIENT]}>
                          <TicketsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="invoices"
                      element={
                        <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.CLIENT]}>
                          <InvoicesPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="reports"
                      element={
                        <ProtectedRoute allowedRoles={INTERNAL_ROLES}>
                          <ReportsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="notifications" element={<NotificationsPage />} />
                    <Route path="profile" element={<ProfilePage />} />
                    <Route
                      path="admin/users"
                      element={
                        <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                          <AdminUsersPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="admin/settings"
                      element={
                        <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                          <AdminSettingsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="admin/audit-logs"
                      element={
                        <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                          <AdminAuditLogsPage />
                        </ProtectedRoute>
                      }
                    />
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
