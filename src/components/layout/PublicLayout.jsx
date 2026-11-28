import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, ArrowRight, ShieldCheck, LogOut, LayoutDashboard } from 'lucide-react';
import { LchLogo } from '../brand/LchLogo';
import { Avatar, Button } from '../ui/Primitives';
import { OfflineBanner } from './OfflineBanner';
import { useAuth } from '../../hooks/useAuth';
import { ThemeToggle, useTheme } from '../../hooks/useTheme';
import { CommandPalette } from './CommandPalette';
import { healthApi, publicApi } from '../../services/endpoints';
import { getAvatarUrl } from '../../utils/formatters';
import { sortServicesList } from '../../data/serviceCatalogMeta';
import { EASE_OUT_EXPO, PageTransition, ScrollProgressBar } from '../motion/MotionPrimitives';

const NAV_LINKS = [
  { to: '/', label: 'Overview', end: true },
  { to: '/services', label: 'Services', end: false },
  { to: '/about', label: 'About & Model', end: true },
  { to: '/contact', label: 'Start a Conversation', end: true },
];

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [services, setServices] = useState([]);
  const [company, setCompany] = useState(null);
  const [healthStatus, setHealthStatus] = useState('checking');
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const isDark = theme === 'dark';
  const avatarSrc = getAvatarUrl(user);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    publicApi
      .getServices()
      .then((res) => setServices(sortServicesList(res?.data?.services || [])))
      .catch(() => {});
    publicApi
      .getOverview()
      .then((res) => setCompany(res?.data?.company || null))
      .catch(() => {});
    healthApi
      .checkRoot()
      .then((res) => setHealthStatus(res?.data?.status || 'healthy'))
      .catch(() => setHealthStatus('degraded'));
  }, []);

  const handleSignOut = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas dark:bg-obsidian-950 transition-colors duration-300">
      <ScrollProgressBar />
      <OfflineBanner />

      <header
        className={`sticky top-0 z-40 border-b transition-all duration-200 backdrop-blur-xl ${
          scrolled
            ? 'border-slate-200/95 bg-white/95 shadow-card dark:border-white/15 dark:bg-obsidian-900/95'
            : 'border-slate-200/70 bg-white/85 dark:border-white/10 dark:bg-obsidian-900/85'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 lg:gap-6 px-4 sm:px-6 lg:px-8">
          <LchLogo to="/" variant={isDark ? 'dark' : 'light'} className="shrink-0" />

          <nav className="hidden lg:flex items-center gap-1" aria-label="Public navigation">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative whitespace-nowrap rounded-lg px-2.5 xl:px-3.5 py-2 text-[13px] xl:text-sm font-medium transition ${
                    isActive
                      ? 'text-brand-azure bg-brand-cyan/10 font-semibold dark:text-brand-sky dark:bg-white/10'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-obsidian-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <CommandPalette />
            <ThemeToggle />
            {user ? (
              <div className="flex items-center gap-2 pl-1">
                <Link
                  to="/app/profile"
                  className="inline-flex items-center gap-2 rounded-xl border border-surface-border bg-surface-canvas/70 px-2.5 py-1 text-xs font-medium text-obsidian-800 hover:border-brand-cyan/40 transition dark:border-white/10 dark:bg-obsidian-800 dark:text-slate-200"
                  title="Profile & Settings"
                >
                  <Avatar src={avatarSrc} name={user.name} size="xs" rounded="rounded-lg" />
                  <span className="max-w-[90px] truncate">{user.name?.split(' ')[0] || 'Account'}</span>
                </Link>
                <Link to="/app">
                  <Button variant="primary" size="sm" className="whitespace-nowrap">
                    Workspace <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] xl:text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-obsidian-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white transition"
                >
                  Sign In
                </Link>
                <Link to="/contact" className="shrink-0">
                  <Button variant="primary" size="sm" className="whitespace-nowrap">
                    Get Proposal
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="lg:hidden overflow-hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 dark:border-white/10 dark:bg-obsidian-900"
            >
              {user && (
                <div className="mb-3 flex items-center gap-3 rounded-xl border border-surface-border bg-surface-canvas p-3 dark:border-white/10 dark:bg-obsidian-950">
                  <Avatar src={avatarSrc} name={user.name} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-obsidian-900 dark:text-white">{user.name}</p>
                    <p className="truncate font-mono text-[10px] uppercase text-slate-400">
                      {user.role?.replace('_', ' ')}
                    </p>
                  </div>
                </div>
              )}

              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-brand-cyan/15 text-brand-azure font-semibold dark:text-brand-sky'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-col gap-2">
                {user ? (
                  <>
                    <Link to="/app" onClick={() => setMobileOpen(false)}>
                      <Button variant="primary" className="w-full">
                        <LayoutDashboard className="h-4 w-4" /> Open Workspace
                      </Button>
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex items-center justify-center gap-2 rounded-lg border border-rose-200 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-500/20 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Sign Out
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      <Button variant="secondary" className="w-full">Sign In</Button>
                    </Link>
                    <Link to="/contact" onClick={() => setMobileOpen(false)}>
                      <Button variant="primary" className="w-full">Get Proposal</Button>
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        <PageTransition key={location.pathname}>
          <Outlet />
        </PageTransition>
      </main>

      <footer className="border-t border-slate-200 bg-obsidian-950 text-slate-300 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2 space-y-4">
              <LchLogo to="/" variant="dark" />
              <p className="max-w-md text-sm text-slate-400 leading-relaxed">
                Lakshya Corporate Hub (LCH) — A multi-service corporate-solutions venture bringing HR &amp; Recruitment,
                IT &amp; Software Development, Digital Marketing, and E-Commerce support under one accountable identity.
              </p>
              <div className="space-y-1 font-mono text-xs text-slate-500">
                <p>{company?.operatingRegion || 'Greater Noida / Noida, Uttar Pradesh'} • {company?.profileStatus || 'Service Portfolio (2026)'}</p>
                {company?.contact?.email && <p className="text-slate-400">Email: {company.contact.email}</p>}
                {company?.contact?.phone && <p className="text-slate-400">Phone: {company.contact.phone}</p>}
              </div>
            </div>

            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white mb-3">
                Service Verticals
              </h3>
              <ul className="space-y-2 text-sm text-slate-400">
                {services.length > 0 ? (
                  services.slice(0, 6).map((svc, idx) => (
                    <li key={svc._id || svc.id || svc.slug}>
                      <Link to={`/services/${svc.slug}`} className="hover:text-brand-sky transition">
                        {String(idx + 1).padStart(2, '0')} {svc.name}
                      </Link>
                    </li>
                  ))
                ) : (
                  <>
                    <li><Link to="/services/hr-recruitment-solutions" className="hover:text-brand-sky transition">01 HR &amp; Recruitment</Link></li>
                    <li><Link to="/services/it-software-development" className="hover:text-brand-sky transition">02 IT &amp; Software</Link></li>
                    <li><Link to="/services/digital-marketing-creative" className="hover:text-brand-sky transition">03 Digital Marketing</Link></li>
                    <li><Link to="/services/ecommerce-solutions" className="hover:text-brand-sky transition">04 E-Commerce</Link></li>
                  </>
                )}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white mb-3">
                Platform Access
              </h3>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to={user ? '/app' : '/login'} className="hover:text-brand-sky transition">{user ? 'Open Workspace' : 'Client & Staff Portal'}</Link></li>
                <li><Link to="/signup" className="hover:text-brand-sky transition">Register Organisation</Link></li>
                <li><Link to="/about" className="hover:text-brand-sky transition">About &amp; Operating Model</Link></li>
                <li><Link to="/contact" className="hover:text-brand-sky transition">Submit Business Inquiry</Link></li>
                <li>
                  <Link to="/admin/login" className="inline-flex items-center gap-1.5 hover:text-brand-sky transition">
                    <ShieldCheck className="h-3.5 w-3.5 text-brand-cyan" /> Admin Console
                  </Link>
                </li>
                <li className="pt-1 flex items-center gap-3 text-xs text-slate-500">
                  <a href={publicApi.sitemapUrl} target="_blank" rel="noopener noreferrer" className="hover:text-brand-sky transition">
                    sitemap.xml
                  </a>
                  <a href={publicApi.robotsUrl} target="_blank" rel="noopener noreferrer" className="hover:text-brand-sky transition">
                    robots.txt
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500">
            <p>© 2026 Lakshya Corporate Hub (LCH). Founder: {company?.founderName || 'Lakshya Sharma'}.</p>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                <span className={`h-2 w-2 rounded-full ${healthStatus === 'healthy' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                API {healthStatus}
              </span>
              <p>{company?.tagline || 'Your Business. Our Solutions.'}</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
