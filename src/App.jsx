import { Component, Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import { ThemeProvider } from './hooks/useTheme';
import { PublicLayout } from './components/layout/PublicLayout';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './features/public/LandingPage';
import { SeoHead } from './components/seo/SeoHead';
import { Skeleton } from './components/ui/Primitives';
import { INTERNAL_ROLES, ROLES, STAFF_ROLES } from './utils/constants';

const lazyNamed = (loader, name) => lazy(() => loader().then((m) => ({ default: m[name] })));

const ServicesPage = lazyNamed(() => import('./features/public/ServicesPage'), 'ServicesPage');
const ServiceDetailPage = lazyNamed(() => import('./features/public/ServiceDetailPage'), 'ServiceDetailPage');
const AboutPage = lazyNamed(() => import('./features/public/AboutPage'), 'AboutPage');
const CareerPage = lazyNamed(() => import('./features/public/CareerPage'), 'CareerPage');
const ContactPage = lazyNamed(() => import('./features/public/ContactPage'), 'ContactPage');
const PrivacyPolicyPage = lazyNamed(() => import('./features/public/LegalPages'), 'PrivacyPolicyPage');
const TermsPage = lazyNamed(() => import('./features/public/LegalPages'), 'TermsPage');
const NotFoundPage = lazyNamed(() => import('./features/public/NotFoundPage'), 'NotFoundPage');
const LocalServicePage = lazyNamed(() => import('./features/public/LocalServicePage'), 'LocalServicePage');
const InsightGuidePage = lazyNamed(() => import('./features/public/InsightGuidePage'), 'InsightGuidePage');

const WorkspaceOverviewPage = lazyNamed(() => import('./features/portal/WorkspacePages'), 'WorkspaceOverviewPage');
const WorkspaceServicesPage = lazyNamed(() => import('./features/portal/WorkspacePages'), 'WorkspaceServicesPage');
const WorkspaceServiceDetailPage = lazyNamed(() => import('./features/portal/WorkspacePages'), 'WorkspaceServiceDetailPage');
const WorkspaceAboutPage = lazyNamed(() => import('./features/portal/WorkspacePages'), 'WorkspaceAboutPage');
const WorkspaceConversationPage = lazyNamed(() => import('./features/portal/WorkspacePages'), 'WorkspaceConversationPage');

const LoginPage = lazyNamed(() => import('./features/auth/AuthPages'), 'LoginPage');
const AdminLoginPage = lazyNamed(() => import('./features/auth/AuthPages'), 'AdminLoginPage');
const SignupPage = lazyNamed(() => import('./features/auth/AuthPages'), 'SignupPage');
const VerifyEmailPage = lazyNamed(() => import('./features/auth/AuthPages'), 'VerifyEmailPage');
const AcceptInvitePage = lazyNamed(() => import('./features/auth/AuthPages'), 'AcceptInvitePage');
const ForgotPasswordPage = lazyNamed(() => import('./features/auth/AuthPages'), 'ForgotPasswordPage');
const ResetPasswordPage = lazyNamed(() => import('./features/auth/AuthPages'), 'ResetPasswordPage');

const DashboardPage = lazyNamed(() => import('./features/dashboard/DashboardPage'), 'DashboardPage');
const ProjectsPage = lazyNamed(() => import('./features/projects/ProjectsPage'), 'ProjectsPage');
const ProjectDetailPage = lazyNamed(() => import('./features/projects/ProjectDetailPage'), 'ProjectDetailPage');
const InquiriesPage = lazyNamed(() => import('./features/crm/CrmPages'), 'InquiriesPage');
const ClientsPage = lazyNamed(() => import('./features/crm/CrmPages'), 'ClientsPage');
const TasksPage = lazyNamed(() => import('./features/operations/OperationsPages'), 'TasksPage');
const ServicesAdminPage = lazyNamed(() => import('./features/operations/OperationsPages'), 'ServicesAdminPage');
const ReportsPage = lazyNamed(() => import('./features/operations/OperationsPages'), 'ReportsPage');
const InvoicesPage = lazyNamed(() => import('./features/billing/BillingAndTicketsPages'), 'InvoicesPage');
const TicketsPage = lazyNamed(() => import('./features/billing/BillingAndTicketsPages'), 'TicketsPage');
const AdminAuditLogsPage = lazyNamed(() => import('./features/admin/AdminPages'), 'AdminAuditLogsPage');
const AdminCareerPage = lazyNamed(() => import('./features/admin/AdminCareerPage'), 'AdminCareerPage');
const AdminSocialMediaPage = lazyNamed(() => import('./features/admin/AdminSocialMediaPage'), 'AdminSocialMediaPage');
const AdminPromotionsPage = lazyNamed(() => import('./features/admin/AdminPromotionsPage'), 'AdminPromotionsPage');
const AdminSettingsPage = lazyNamed(() => import('./features/admin/AdminPages'), 'AdminSettingsPage');
const AdminUsersPage = lazyNamed(() => import('./features/admin/AdminPages'), 'AdminUsersPage');
const NotificationsPage = lazyNamed(() => import('./features/admin/AdminPages'), 'NotificationsPage');
const ProfilePage = lazyNamed(() => import('./features/admin/AdminPages'), 'ProfilePage');

function RouteLoader() {
  return (
    <div className="mx-auto max-w-6xl p-6 sm:p-8 space-y-4">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || '' };
  }
  componentDidCatch(error, info) {
    console.error('[App ErrorBoundary]', error, info);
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
            {import.meta.env.DEV && this.state.errorMessage && (
              <p className="rounded-lg bg-rose-50 dark:bg-rose-950/40 p-2.5 font-mono text-[11px] text-rose-700 dark:text-rose-300 break-words">
                {this.state.errorMessage}
              </p>
            )}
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
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const timer = window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 80);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);
  return null;
}

function ProtectedRoute({ children, allowedRoles = null }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <RouteLoader />;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/app" replace />;
  }
  return children;
}

function NoIndexRoute({ children }) {
  return (
    <>
      <SeoHead noindex />
      {children}
    </>
  );
}

function RoleServicesRoute() {
  const { user } = useAuth();
  if (INTERNAL_ROLES.includes(user?.role)) {
    return <ServicesAdminPage />;
  }
  return <WorkspaceServicesPage />;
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
                <Suspense fallback={<RouteLoader />}>
                  <Routes>
                    <Route element={<PublicLayout />}>
                      <Route path="/" element={<LandingPage />} />
                      <Route path="/services" element={<ServicesPage />} />
                      <Route
                        path="/services/website-development"
                        element={<LocalServicePage slug="website-development" />}
                      />
                      <Route path="/services/:slug" element={<ServiceDetailPage />} />
                      <Route
                        path="/hr-consultancy-meerut"
                        element={<LocalServicePage slug="hr-consultancy-meerut" />}
                      />
                      <Route
                        path="/recruitment-agency-meerut"
                        element={<LocalServicePage slug="recruitment-agency-meerut" />}
                      />
                      <Route
                        path="/website-development-meerut"
                        element={<LocalServicePage slug="website-development-meerut" />}
                      />
                      <Route
                        path="/it-company-meerut"
                        element={<LocalServicePage slug="it-company-meerut" />}
                      />
                      <Route
                        path="/insights/affordable-hr-recruitment-services-india"
                        element={<InsightGuidePage slug="affordable-hr-recruitment-services-india" />}
                      />
                      <Route
                        path="/insights/business-it-solutions-small-businesses-india"
                        element={<InsightGuidePage slug="business-it-solutions-small-businesses-india" />}
                      />
                      <Route path="/about" element={<AboutPage />} />
                      <Route path="/career" element={<CareerPage />} />
                      <Route path="/contact" element={<ContactPage />} />
                      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                      <Route path="/terms-and-conditions" element={<TermsPage />} />
                    </Route>

                    <Route path="/login" element={<NoIndexRoute><LoginPage /></NoIndexRoute>} />
                    <Route path="/admin/login" element={<NoIndexRoute><AdminLoginPage /></NoIndexRoute>} />
                    <Route path="/signup" element={<NoIndexRoute><SignupPage /></NoIndexRoute>} />
                    <Route path="/verify-email" element={<NoIndexRoute><VerifyEmailPage /></NoIndexRoute>} />
                    <Route path="/accept-invite" element={<NoIndexRoute><AcceptInvitePage /></NoIndexRoute>} />
                    <Route path="/forgot-password" element={<NoIndexRoute><ForgotPasswordPage /></NoIndexRoute>} />
                    <Route path="/reset-password" element={<NoIndexRoute><ResetPasswordPage /></NoIndexRoute>} />

                    <Route
                      path="/app"
                      element={
                        <NoIndexRoute>
                          <ProtectedRoute>
                            <AppShell />
                          </ProtectedRoute>
                        </NoIndexRoute>
                      }
                    >
                      <Route index element={<DashboardPage />} />
                      <Route path="overview" element={<WorkspaceOverviewPage />} />
                      <Route path="explore-services" element={<WorkspaceServicesPage />} />
                      <Route path="explore-services/:slug" element={<WorkspaceServiceDetailPage />} />
                      <Route path="about" element={<WorkspaceAboutPage />} />
                      <Route path="conversation" element={<WorkspaceConversationPage />} />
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
                          <ProtectedRoute allowedRoles={STAFF_ROLES.filter((r) => r !== ROLES.ADMIN)}>
                            <TasksPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="services" element={<RoleServicesRoute />} />
                      <Route
                        path="tickets"
                        element={
                          <ProtectedRoute allowedRoles={[ROLES.DELIVERY_LEAD, ROLES.CLIENT]}>
                            <TicketsPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="invoices"
                        element={
                          <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.CLIENT, ROLES.USER]}>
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
                      <Route
                        path="admin/career"
                        element={
                          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                            <AdminCareerPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="admin/social-media"
                        element={
                          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                            <AdminSocialMediaPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="admin/promotions"
                        element={
                          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                            <AdminPromotionsPage />
                          </ProtectedRoute>
                        }
                      />
                    </Route>

                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
