import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, ArrowRight, ShieldCheck } from 'lucide-react';
import { LchLogo } from '../brand/LchLogo';
import { Button } from '../ui/Primitives';
import { OfflineBanner } from './OfflineBanner';
import { useAuth } from '../../hooks/useAuth';
import { ThemeToggle, useTheme } from '../../hooks/useTheme';
import { CommandPalette } from './CommandPalette';
import { healthApi, publicApi } from '../../services/endpoints';
import { EASE_OUT_EXPO, PageTransition, ScrollProgressBar } from '../motion/MotionPrimitives';

const NAV_LINKS = [
  { to: '/', label: 'Overview' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About & Model' },
  { to: '/contact', label: 'Start a Conversation' },
];

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [services, setServices] = useState([]);
  const [healthStatus, setHealthStatus] = useState('checking');
  const { user } = useAuth();
  const { theme } = useTheme();
  const location = useLocation();
  const isDark = theme === 'dark';

  useEffect(() => {
    publicApi
      .getServices()
      .then((res) => setServices(res?.data?.services || []))
      .catch(() => {});
    healthApi
      .checkRoot()
      .then((res) => setHealthStatus(res?.data?.status || 'healthy'))
      .catch(() => setHealthStatus('degraded'));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas dark:bg-obsidian-950 transition-colors duration-300">
      <ScrollProgressBar />
      <OfflineBanner />
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-white/10 dark:bg-obsidian-900/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <LchLogo to="/" variant={isDark ? 'dark' : 'light'} />

          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'text-brand-azure bg-brand-cyan/10 dark:text-brand-sky dark:bg-white/10'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-obsidian-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <CommandPalette />
            <ThemeToggle />
            {user ? (
              <Link to="/app">
                <Button variant="primary" size="sm">
                  Open Workspace <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-600 hover:text-obsidian-900 dark:text-slate-300 dark:hover:text-white transition px-2 py-1.5"
                >
                  Login
                </Link>
                <Link to="/contact">
                  <Button variant="primary" size="sm">
                    Get Proposal
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
              aria-label="Toggle navigation menu"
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
              className="md:hidden overflow-hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 dark:border-white/10 dark:bg-obsidian-900"
            >
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-brand-cyan/15 text-brand-azure dark:text-brand-sky'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex flex-col gap-2">
                <Link to={user ? '/app' : '/login'} onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    {user ? 'Open Workspace' : 'Client / Staff Login'}
                  </Button>
                </Link>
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
                Lakshya Corporate Hub (LCH) — A multi-service corporate-solutions venture bringing HR & Recruitment,
                IT & Software Development, Digital Marketing, and E-Commerce support under one accountable identity.
              </p>
              <p className="font-mono text-xs text-slate-500">
                Greater Noida / Noida, Uttar Pradesh • Pre-Launch Service Portfolio (2026)
              </p>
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
                    <li><Link to="/services/hr-recruitment-solutions" className="hover:text-brand-sky transition">01 HR & Recruitment</Link></li>
                    <li><Link to="/services/it-software-development" className="hover:text-brand-sky transition">02 IT & Software</Link></li>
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
                <li><Link to="/login" className="hover:text-brand-sky transition">Client & Staff Portal</Link></li>
                <li><Link to="/signup" className="hover:text-brand-sky transition">Register Organisation</Link></li>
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
            <p>© 2026 Lakshya Corporate Hub (LCH). Founder: Lakshya Sharma.</p>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                <span className={`h-2 w-2 rounded-full ${healthStatus === 'healthy' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                API {healthStatus}
              </span>
              <p>Your Business. Our Solutions.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
