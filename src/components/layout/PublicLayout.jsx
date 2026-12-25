import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { LchLogo } from '../brand/LchLogo';
import { Avatar, Button } from '../ui/Primitives';
import { OfflineBanner } from './OfflineBanner';
import { ErrorBoundary } from './ErrorBoundary';
import { HamburgerButton } from './FullscreenMenu';
import { MobileQuickCta } from './MobileQuickCta';
import { SiteFooter } from './SiteFooter';

const FullscreenMenu = lazy(() =>
  import('./FullscreenMenu').then((m) => ({ default: m.FullscreenMenu }))
);
const PromotionalPopup = lazy(() =>
  import('../public/PromotionalPopup').then((m) => ({ default: m.PromotionalPopup }))
);
import { useAuth } from '../../hooks/useAuth';
import { ThemeToggle, useTheme } from '../../hooks/useTheme';
import { CommandPalette } from './CommandPalette';
import { publicApi } from '../../services/endpoints';
import { getAvatarUrl } from '../../utils/formatters';
import { sortServicesList } from '../../data/serviceCatalogMeta';
import { EASE_OUT_EXPO, PageTransition, ScrollProgressBar } from '../motion/MotionPrimitives';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services', end: false },
  { to: '/career', label: 'Careers', end: true },
  { to: '/about', label: 'About Us', end: true },
  { to: '/contact', label: 'Contact Us', end: true },
];

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [services, setServices] = useState([]);
  const [company, setCompany] = useState(null);
  const [socialChannels, setSocialChannels] = useState([]);
  const [hasPortfolio, setHasPortfolio] = useState(false);
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const isDark = theme === 'dark';
  const avatarSrc = getAvatarUrl(user);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const next = window.scrollY > 10;
        setScrolled((prev) => (prev === next ? prev : next));
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const loadPublicData = (event) => {
      if (Array.isArray(event?.detail?.channels)) {
        setSocialChannels(event.detail.channels);
      }
      publicApi
        .getServices()
        .then((res) => setServices(sortServicesList(res?.data?.services || [])))
        .catch(() => {});
      publicApi
        .getOverview(event ? { _v: Date.now() } : undefined)
        .then((res) => {
          const comp = res?.data?.company || null;
          const wc = res?.data?.websiteContent || {};
          setCompany(comp ? { ...comp, socialLinks: wc.socialLinks } : null);
          setSocialChannels(wc.socialChannels || []);
          const portfolioItems = (wc.portfolio || []).filter(
            (p) => !(p.thumbnail && p.thumbnail.sizeBytes != null && Number(p.thumbnail.sizeBytes) < 256)
          );
          setHasPortfolio(portfolioItems.length > 0);
        })
        .catch(() => {});
    };

    loadPublicData();
    window.addEventListener('lch:social-updated', loadPublicData);
    return () => window.removeEventListener('lch:social-updated', loadPublicData);
  }, []);

  const handleSignOut = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/login');
  };

  return (
    <div className="min-h-dvh flex flex-col overflow-x-clip bg-surface-canvas dark:bg-obsidian-950 transition-colors duration-300">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      <ScrollProgressBar />
      <OfflineBanner />

      <header
        className={`sticky top-0 z-40 border-b transition-all duration-200 backdrop-blur-xl ${
          scrolled
            ? 'border-slate-200/95 bg-white/95 shadow-card dark:border-white/15 dark:bg-obsidian-900/95'
            : 'border-slate-200/70 bg-white/85 dark:border-white/10 dark:bg-obsidian-900/85'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 sm:gap-3 lg:gap-4 xl:gap-6 px-3 sm:px-5 lg:px-6 xl:px-8">
          <LchLogo to="/" variant={isDark ? 'dark' : 'light'} className="shrink-0" />

          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1" aria-label="Primary">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative whitespace-nowrap rounded-lg px-2.5 xl:px-3 py-2 text-[13px] xl:text-sm font-medium transition-colors duration-200 ${
                    isActive
                      ? 'text-brand-azure font-semibold dark:text-brand-sky'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-obsidian-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="publicTopNavActive"
                        transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                        className="absolute inset-0 rounded-lg bg-brand-cyan/10 border border-brand-cyan/20 dark:bg-white/10 dark:border-white/15 pointer-events-none"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:block">
              <CommandPalette />
            </div>
            <div className="hidden lg:flex items-center gap-2">
              {user ? (
                <div className="flex items-center gap-1.5 xl:gap-2 pl-1">
                  <Link
                    to="/app/profile"
                    className="inline-flex items-center gap-2 rounded-xl border border-surface-border bg-surface-canvas/70 px-2 xl:px-2.5 py-1 text-xs font-medium text-obsidian-800 hover:border-brand-cyan/40 transition dark:border-white/10 dark:bg-obsidian-800 dark:text-slate-200"
                    title="Profile & Settings"
                  >
                    <Avatar src={avatarSrc} name={user.name} size="xs" rounded="rounded-lg" />
                    <span className="hidden xl:inline max-w-[90px] truncate">{user.name?.split(' ')[0] || 'Account'}</span>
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
                      Start Consultation
                    </Button>
                  </Link>
                </>
              )}
            </div>

            <ThemeToggle />

            <HamburgerButton
              open={menuOpen}
              onClick={() => {
                setMenuMounted(true);
                setMenuOpen((v) => !v);
              }}
            />
          </div>
        </div>
      </header>

      {menuMounted && (
        <Suspense fallback={null}>
          <FullscreenMenu
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            services={services}
            company={company}
            socialChannels={socialChannels}
            user={user}
            onSignOut={handleSignOut}
            hasPortfolio={hasPortfolio}
          />
        </Suspense>
      )}

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <ErrorBoundary>
          <PageTransition key={location.pathname}>
            <Outlet />
          </PageTransition>
        </ErrorBoundary>
      </main>

      <SiteFooter
        services={services}
        company={company}
        socialChannels={socialChannels}
        user={user}
      />
      <MobileQuickCta phone={company?.contact?.phone} />
      <Suspense fallback={null}>
        <PromotionalPopup />
      </Suspense>
    </div>
  );
}
