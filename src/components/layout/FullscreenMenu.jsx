import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Instagram,
  LayoutDashboard,
  Linkedin,
  LogOut,
  Mail,
  Phone,
  X,
} from 'lucide-react';
import { LchLogo } from '../brand/LchLogo';
import { Avatar, Button } from '../ui/Primitives';
import { INTERNAL_ROLES, ROLES, STAFF_ROLES, VERTICALS } from '../../utils/constants';
import { getAvatarUrl } from '../../utils/formatters';
import { OFFICIAL_CONTACT } from '../../data/companyInfo';

export function HamburgerButton({ open, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-8 w-8 min-[380px]:h-9 min-[380px]:w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white/80 text-obsidian-900 transition-colors hover:border-brand-cyan/50 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan dark:border-white/15 dark:bg-obsidian-800/80 dark:text-slate-100 dark:hover:bg-white/10 ${className}`}
      aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
      aria-expanded={open}
    >
      <span className="relative flex h-3.5 w-4 min-[380px]:h-4 min-[380px]:w-5 flex-col justify-between" aria-hidden="true">
        <span
          className={`block h-[2px] w-full rounded-full bg-current transition-all duration-200 origin-center ${
            open ? 'translate-y-[6px] min-[380px]:translate-y-[7px] rotate-45' : ''
          }`}
        />
        <span
          className={`block h-[2px] w-full rounded-full bg-current transition-opacity duration-150 ${
            open ? 'opacity-0' : 'opacity-100'
          }`}
        />
        <span
          className={`block h-[2px] w-full rounded-full bg-current transition-all duration-200 origin-center ${
            open ? '-translate-y-[6px] min-[380px]:-translate-y-[7px] -rotate-45' : ''
          }`}
        />
      </span>
    </button>
  );
}

function supportsTopLayerExit() {
  if (typeof window === 'undefined' || !document.body) return false;
  if (!window.CSS?.supports?.('overlay', 'auto')) return false;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete')) return false;
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  const supported = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supported;
}

export function FullscreenMenu({
  open,
  onClose,
  services = [],
  user = null,
  onSignOut,
  hasPortfolio = false,
}) {
  const dialogRef = useRef(null);
  const headerBarRef = useRef(null);
  const contentGridRef = useRef(null);
  const closingRef = useRef(false);
  const [expandedGroup, setExpandedGroup] = useState('services');
  const location = useLocation();
  const titleId = useId();
  const servicesPanelId = useId();
  const aboutPanelId = useId();
  const workspacePanelId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      closingRef.current = false;
      dialog.removeAttribute('data-closing');
      setExpandedGroup(location.pathname.startsWith('/app') && user ? 'workspace' : 'services');
      if (!dialog.open) {
        dialog.showModal();
      }
      return;
    }

    if (dialog.open && !closingRef.current) {
      closingRef.current = true;
      if (!supportsTopLayerExit()) {
        dialog.setAttribute('data-closing', '');
        const animations = dialog.getAnimations({ subtree: true });
        if (animations.length > 0) {
          Promise.race([
            Promise.allSettled(animations.map((a) => a.finished)),
            new Promise((r) => setTimeout(r, 400)),
          ]).then(() => {
            if (closingRef.current && dialog.open) {
              dialog.removeAttribute('data-closing');
              dialog.close();
            }
          });
          return;
        }
        dialog.removeAttribute('data-closing');
      }
      dialog.close();
    }
  }, [open, location.pathname, user]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e) => {
      e.preventDefault();
      onClose?.();
    };

    const isOutsideMenuContent = (target) => {
      const inHeader = headerBarRef.current?.contains(target);
      const inContent = contentGridRef.current?.contains(target);
      return !inHeader && !inContent;
    };

    let pressedOutside = false;
    const handlePointerDown = (e) => {
      pressedOutside = isOutsideMenuContent(e.target);
    };
    const handlePointerUp = (e) => {
      if (pressedOutside && isOutsideMenuContent(e.target)) {
        onClose?.();
      }
      pressedOutside = false;
    };

    const handleWheel = (e) => {
      const canScroll = dialog.scrollHeight > dialog.clientHeight;
      if (!canScroll) {
        e.preventDefault();
        return;
      }
      const atTop = dialog.scrollTop <= 0 && e.deltaY < 0;
      const atBottom = dialog.scrollTop + dialog.clientHeight >= dialog.scrollHeight - 1 && e.deltaY > 0;
      if (atTop || atBottom) {
        e.preventDefault();
      }
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    dialog.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
      dialog.removeEventListener('wheel', handleWheel);
    };
  }, [onClose]);

  const serviceItems =
    services.length > 0
      ? services.slice(0, 6).map((s) => ({
          label: s.name,
          to: `/services/${s.slug}`,
          code: VERTICALS[s.vertical]?.number || '•',
        }))
      : [
          { label: 'HR & Recruitment Solutions', to: '/services/hr-recruitment-solutions', code: '01' },
          { label: 'IT & Software Development', to: '/services/it-software-development', code: '02' },
          { label: 'Digital Marketing & Creative', to: '/services/digital-marketing-creative', code: '03' },
          { label: 'E-Commerce Solutions', to: '/services/ecommerce-solutions', code: '04' },
        ];

  const role = String(user?.role || ROLES.CLIENT).toLowerCase();
  const isAdmin = role === ROLES.ADMIN;
  const isInternal = INTERNAL_ROLES.includes(role);
  const isClientOrg = role === ROLES.CLIENT;

  const workspaceItems = user
    ? [
        { label: 'Dashboard', to: '/app', show: true },
        { label: 'Proposals', to: '/app/proposals', show: isInternal || isClientOrg },
        { label: 'Projects', to: '/app/projects', show: true },
        { label: 'Support Tickets', to: '/app/tickets', show: isAdmin || role === ROLES.DELIVERY_LEAD || isClientOrg },
        { label: 'Invoices & Billing', to: '/app/invoices', show: isAdmin || isClientOrg },
        { label: 'My Organisation', to: '/app/clients', show: isClientOrg },
        { label: 'Inquiries CRM', to: '/app/inquiries', show: isAdmin || role === ROLES.DELIVERY_LEAD },
        { label: 'Clients', to: '/app/clients', show: isInternal && role !== ROLES.SPECIALIST },
        { label: 'Tasks', to: '/app/tasks', show: STAFF_ROLES.includes(role) },
        { label: 'Specialists', to: '/app/specialists', show: isAdmin || role === ROLES.DELIVERY_LEAD },
        { label: 'Recruitment ATS', to: '/app/recruitment', show: isAdmin },
        { label: 'Service Catalogue', to: '/app/services', show: isInternal && role !== ROLES.SPECIALIST },
        { label: 'Reports & Export', to: '/app/reports', show: isInternal },
        { label: 'User Lifecycle', to: '/app/admin/users', show: isAdmin },
        { label: 'Site Settings & CMS', to: '/app/admin/settings', show: isAdmin },
        { label: 'Audit Logs', to: '/app/admin/audit-logs', show: isAdmin },
        { label: 'Notifications', to: '/app/notifications', show: true },
        { label: 'Profile & Settings', to: '/app/profile', show: true },
      ].filter((item) => item.show)
    : [];

  const isActivePath = (to) => {
    const [path] = to.split('#');
    if (path === '/') return location.pathname === '/' && !location.hash;
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const toggleGroup = (key) => {
    setExpandedGroup((prev) => (prev === key ? '' : key));
  };

  const avatarSrc = getAvatarUrl(user);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="lch-fullscreen-menu m-0 h-dvh w-screen max-h-none max-w-none overflow-y-auto overscroll-contain border-0 bg-white p-0 text-obsidian-900"
    >
      <div className="flex min-h-full flex-col bg-white text-obsidian-900">
        {/* Top bar aligned with main header */}
        <div ref={headerBarRef} className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8">
            <div onClick={onClose}>
              <LchLogo to={user ? '/app/overview' : '/'} variant="light" className="shrink-0" />
            </div>

            <div className="flex items-center gap-3">
              <span
                id={titleId}
                className="hidden sm:inline-block font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400"
              >
                Navigation
              </span>
              <button
                type="button"
                autoFocus
                onClick={onClose}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 min-[380px]:h-9 min-[380px]:w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-obsidian-900 transition-colors hover:border-brand-cyan hover:bg-slate-50 hover:text-brand-azure focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Navigation body */}
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
          <div ref={contentGridRef} className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Primary navigation list */}
            <nav aria-label="Full screen navigation" className="lg:col-span-7">
              <ul className="divide-y divide-slate-200 border-y border-slate-200">
                {/* 01 Home */}
                <li>
                  <Link
                    to={user && location.pathname.startsWith('/app') ? '/app/overview' : '/'}
                    onClick={onClose}
                    aria-current={isActivePath('/') || isActivePath('/app/overview') ? 'page' : undefined}
                    className="group flex items-center justify-between py-4 sm:py-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="font-mono text-xs font-medium text-brand-cyan">01</span>
                      <span
                        className={`font-display text-2xl sm:text-3xl font-bold tracking-tight transition-colors ${
                          isActivePath('/') || isActivePath('/app/overview')
                            ? 'text-brand-azure'
                            : 'text-obsidian-900 group-hover:text-brand-azure'
                        }`}
                      >
                        Home
                      </span>
                    </span>
                    <ArrowRight
                      className="h-5 w-5 text-slate-400 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:text-brand-cyan"
                      aria-hidden="true"
                    />
                  </Link>
                </li>

                {/* 02 About Us (Expandable) */}
                <li>
                  <div className="py-4 sm:py-5">
                    <button
                      type="button"
                      aria-expanded={expandedGroup === 'about'}
                      aria-controls={aboutPanelId}
                      onClick={() => toggleGroup('about')}
                      className="group flex w-full items-center justify-between text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan rounded-md"
                    >
                      <span className="flex items-baseline gap-4">
                        <span className="font-mono text-xs font-medium text-brand-cyan">02</span>
                        <span
                          className={`font-display text-2xl sm:text-3xl font-bold tracking-tight transition-colors ${
                            isActivePath('/about') || isActivePath('/app/about')
                              ? 'text-brand-azure'
                              : 'text-obsidian-900 group-hover:text-brand-azure'
                          }`}
                        >
                          About Us
                        </span>
                      </span>
                      <ChevronDown
                        className={`h-5 w-5 text-slate-500 transition-transform duration-200 ${
                          expandedGroup === 'about' ? 'rotate-180 text-brand-cyan' : 'group-hover:text-brand-cyan'
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {expandedGroup === 'about' && (
                      <ul id={aboutPanelId} className="mt-4 ml-8 grid gap-2 sm:grid-cols-2 border-l-2 border-slate-200 pl-4">
                        <li>
                          <Link
                            to={user && location.pathname.startsWith('/app') ? '/app/about' : '/about'}
                            onClick={onClose}
                            className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-brand-azure"
                          >
                            <span>Company Overview &amp; Model</span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          </Link>
                        </li>
                        <li>
                          <Link
                            to={user && location.pathname.startsWith('/app') ? '/app/overview#why-choose-lch' : '/#why-choose-lch'}
                            onClick={onClose}
                            className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-brand-azure"
                          >
                            <span>Why Choose LCH</span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          </Link>
                        </li>
                        <li>
                          <Link
                            to="/about#working-principles"
                            onClick={onClose}
                            className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-brand-azure"
                          >
                            <span>Working Principles</span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          </Link>
                        </li>
                        <li>
                          <Link
                            to={user && location.pathname.startsWith('/app') ? '/app/overview#founding-partners' : '/about#founding-partners'}
                            onClick={onClose}
                            className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-brand-azure"
                          >
                            <span>Our Founding Partners</span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          </Link>
                        </li>
                      </ul>
                    )}
                  </div>
                </li>

                {/* 03 What We Do / Services (Expandable) */}
                <li>
                  <div className="py-4 sm:py-5">
                    <button
                      type="button"
                      aria-expanded={expandedGroup === 'services'}
                      aria-controls={servicesPanelId}
                      onClick={() => toggleGroup('services')}
                      className="group flex w-full items-center justify-between text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan rounded-md"
                    >
                      <span className="flex items-baseline gap-4">
                        <span className="font-mono text-xs font-medium text-brand-cyan">03</span>
                        <span
                          className={`font-display text-2xl sm:text-3xl font-bold tracking-tight transition-colors ${
                            isActivePath('/services') || isActivePath('/app/explore-services')
                              ? 'text-brand-azure'
                              : 'text-obsidian-900 group-hover:text-brand-azure'
                          }`}
                        >
                          What We Do / Services
                        </span>
                      </span>
                      <ChevronDown
                        className={`h-5 w-5 text-slate-500 transition-transform duration-200 ${
                          expandedGroup === 'services' ? 'rotate-180 text-brand-cyan' : 'group-hover:text-brand-cyan'
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {expandedGroup === 'services' && (
                      <div id={servicesPanelId} className="mt-4 ml-8 border-l-2 border-slate-200 pl-4 space-y-2">
                        <ul className="grid gap-1.5 sm:grid-cols-2">
                          {serviceItems.map((svc) => (
                            <li key={svc.to}>
                              <Link
                                to={
                                  user && location.pathname.startsWith('/app')
                                    ? svc.to.replace('/services/', '/app/explore-services/')
                                    : svc.to
                                }
                                onClick={onClose}
                                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-brand-azure"
                              >
                                <span className="truncate">
                                  <span className="mr-2 font-mono text-[11px] text-brand-cyan">{svc.code}</span>
                                  {svc.label}
                                </span>
                                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                              </Link>
                            </li>
                          ))}
                        </ul>
                        <Link
                          to={user && location.pathname.startsWith('/app') ? '/app/explore-services' : '/services'}
                          onClick={onClose}
                          className="inline-flex items-center gap-1.5 px-3 pt-1 text-xs font-semibold text-brand-navy hover:text-brand-cyan"
                        >
                          View All Service Verticals <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    )}
                  </div>
                </li>

                {/* 04 Our Work / Portfolio */}
                <li>
                  <Link
                    to={hasPortfolio ? '/#portfolio' : '/#practice-areas'}
                    onClick={onClose}
                    className="group flex items-center justify-between py-4 sm:py-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="font-mono text-xs font-medium text-brand-cyan">04</span>
                      <span className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-obsidian-900 transition-colors group-hover:text-brand-azure">
                        Our Work / Portfolio
                      </span>
                    </span>
                    <ArrowRight
                      className="h-5 w-5 text-slate-400 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:text-brand-cyan"
                      aria-hidden="true"
                    />
                  </Link>
                </li>

                {/* 05 Our Team */}
                <li>
                  <Link
                    to={user && location.pathname.startsWith('/app') ? '/app/overview#founding-partners' : '/#founding-partners'}
                    onClick={onClose}
                    className="group flex items-center justify-between py-4 sm:py-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="font-mono text-xs font-medium text-brand-cyan">05</span>
                      <span className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-obsidian-900 transition-colors group-hover:text-brand-azure">
                        Our Team
                      </span>
                    </span>
                    <ArrowRight
                      className="h-5 w-5 text-slate-400 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:text-brand-cyan"
                      aria-hidden="true"
                    />
                  </Link>
                </li>

                {/* 06 Contact Us */}
                <li>
                  <Link
                    to={user && location.pathname.startsWith('/app') ? '/app/conversation' : '/contact'}
                    onClick={onClose}
                    aria-current={isActivePath('/contact') || isActivePath('/app/conversation') ? 'page' : undefined}
                    className="group flex items-center justify-between py-4 sm:py-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
                  >
                    <span className="flex items-baseline gap-4">
                      <span className="font-mono text-xs font-medium text-brand-cyan">06</span>
                      <span
                        className={`font-display text-2xl sm:text-3xl font-bold tracking-tight transition-colors ${
                          isActivePath('/contact') || isActivePath('/app/conversation')
                            ? 'text-brand-azure'
                            : 'text-obsidian-900 group-hover:text-brand-azure'
                        }`}
                      >
                        Contact Us
                      </span>
                    </span>
                    <ArrowRight
                      className="h-5 w-5 text-slate-400 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:text-brand-cyan"
                      aria-hidden="true"
                    />
                  </Link>
                </li>

                {/* 07 Signed-in Workspace (Expandable when authenticated) */}
                {user && workspaceItems.length > 0 && (
                  <li>
                    <div className="py-4 sm:py-5">
                      <button
                        type="button"
                        aria-expanded={expandedGroup === 'workspace'}
                        aria-controls={workspacePanelId}
                        onClick={() => toggleGroup('workspace')}
                        className="group flex w-full items-center justify-between text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan rounded-md"
                      >
                        <span className="flex items-baseline gap-4">
                          <span className="font-mono text-xs font-medium text-brand-cyan">07</span>
                          <span
                            className={`font-display text-2xl sm:text-3xl font-bold tracking-tight transition-colors ${
                              location.pathname.startsWith('/app')
                                ? 'text-brand-azure'
                                : 'text-obsidian-900 group-hover:text-brand-azure'
                            }`}
                          >
                            Workspace Portal
                          </span>
                        </span>
                        <ChevronDown
                          className={`h-5 w-5 text-slate-500 transition-transform duration-200 ${
                            expandedGroup === 'workspace' ? 'rotate-180 text-brand-cyan' : 'group-hover:text-brand-cyan'
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {expandedGroup === 'workspace' && (
                        <ul id={workspacePanelId} className="mt-4 ml-8 grid gap-1.5 sm:grid-cols-2 border-l-2 border-slate-200 pl-4">
                          {workspaceItems.map((item) => (
                            <li key={`${item.to}-${item.label}`}>
                              <Link
                                to={item.to}
                                onClick={onClose}
                                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-brand-azure"
                              >
                                <span className="truncate">{item.label}</span>
                                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </li>
                )}
              </ul>
            </nav>

            {/* Secondary corporate & portal panel */}
            <aside className="lg:col-span-5 lg:border-l lg:border-slate-200 lg:pl-12 flex flex-col justify-between gap-8">
              <div className="space-y-6">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-cyan">
                    Workspace &amp; Portal
                  </p>
                  {user ? (
                    <div className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                      <div className="flex items-center gap-3">
                        <Avatar src={avatarSrc} name={user.name} size="md" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-obsidian-900">{user.name}</p>
                          <p className="truncate font-mono text-[10px] uppercase text-slate-500">
                            {user.role?.replace('_', ' ')}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Link to="/app" onClick={onClose} className="flex-1">
                          <Button variant="primary" size="sm" className="w-full">
                            <LayoutDashboard className="h-3.5 w-3.5" /> Open Dashboard
                          </Button>
                        </Link>
                        <button
                          type="button"
                          onClick={async () => {
                            await onSignOut?.();
                            onClose?.();
                          }}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                        >
                          <LogOut className="h-3.5 w-3.5" /> Sign Out
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Access client proposals, milestone tracking, and project updates—or start a new engagement brief.
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        <Link to="/contact" onClick={onClose}>
                          <Button variant="primary" size="md">
                            Get Proposal <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Link to="/login" onClick={onClose}>
                          <Button
                            variant="secondary"
                            size="md"
                            className="!bg-white !text-obsidian-900 !border-slate-300 hover:!bg-slate-50"
                          >
                            Client &amp; Staff Sign In
                          </Button>
                        </Link>
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-200 pt-6 space-y-3.5">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-cyan">
                    Direct Contact
                  </p>
                  <div className="space-y-2.5 text-sm text-slate-700">
                    <a
                      href={`tel:${OFFICIAL_CONTACT.phone}`}
                      className="flex items-center gap-2.5 font-medium hover:text-brand-azure transition-colors"
                    >
                      <Phone className="h-4 w-4 text-brand-cyan shrink-0" aria-hidden="true" />
                      <span>{OFFICIAL_CONTACT.phone}</span>
                    </a>
                    <a
                      href={`mailto:${OFFICIAL_CONTACT.email}`}
                      className="flex items-center gap-2.5 font-medium hover:text-brand-azure transition-colors break-all"
                    >
                      <Mail className="h-4 w-4 text-brand-cyan shrink-0" aria-hidden="true" />
                      <span>{OFFICIAL_CONTACT.email}</span>
                    </a>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <a
                    href={OFFICIAL_CONTACT.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Lakshya Corporate Hub on LinkedIn"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-obsidian-900 transition hover:border-brand-cyan hover:text-brand-azure"
                  >
                    <Linkedin className="h-3.5 w-3.5 text-brand-cyan" aria-hidden="true" />
                    LinkedIn
                    <ArrowUpRight className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  </a>
                  <a
                    href={OFFICIAL_CONTACT.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Lakshya Corporate Hub on Instagram"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-obsidian-900 transition hover:border-brand-cyan hover:text-brand-azure"
                  >
                    <Instagram className="h-3.5 w-3.5 text-brand-cyan" aria-hidden="true" />
                    Instagram
                    <ArrowUpRight className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  </a>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  Esc to close
                </span>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </dialog>
  );
}
