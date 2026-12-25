import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUp,
  Mail,
  Phone,
} from 'lucide-react';
import { LchLogo } from '../brand/LchLogo';
import { OFFICIAL_CONTACT } from '../../data/companyInfo';
import { FadeInUp } from '../motion/MotionPrimitives';
import { SocialLinksGroup } from '../public/SocialLinksGroup';

export function SiteFooter({ services = [], company = null, socialChannels = [], user = null }) {
  const location = useLocation();
  const inWorkspace = Boolean(user && location.pathname.startsWith('/app'));
  const contactPhone = company?.contact?.phone || OFFICIAL_CONTACT.phone;
  const contactEmail = company?.contact?.email || OFFICIAL_CONTACT.email;

  const scrollToTop = (e) => {
    const scrollContainer = e.currentTarget.closest('.overflow-y-auto');
    if (scrollContainer && scrollContainer.scrollTop > 0) {
      scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-slate-200 bg-obsidian-950 text-slate-300 dark:border-white/10">
      <div className="mx-auto max-w-7xl px-4 py-14 pb-24 sm:px-6 lg:px-8 lg:py-16 lg:pb-16">
        <FadeInUp className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand & Description */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-5">
            <LchLogo to={inWorkspace ? '/app/overview' : '/'} variant="dark" />
            <p className="max-w-sm text-sm text-slate-400 leading-relaxed">
              Lakshya Corporate Hub (LCH) unites HR &amp; Recruitment, IT &amp; Software Development, Digital
              Marketing, and E-Commerce support under one coordinated corporate partner.
            </p>
            <SocialLinksGroup
              channels={socialChannels}
              fallbackLinks={company?.socialLinks}
              variant="compact"
              tone="dark"
              className="pt-1"
            />
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-white">
              Quick Links
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to={inWorkspace ? '/app/overview' : '/'} className="inline-block transition-all duration-200 hover:translate-x-0.5 hover:text-brand-sky">
                  Home
                </Link>
              </li>
              <li>
                <Link to={inWorkspace ? '/app/about' : '/about'} className="inline-block transition-all duration-200 hover:translate-x-0.5 hover:text-brand-sky">
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  to={inWorkspace ? '/app/overview#why-choose-lch' : '/#why-choose-lch'}
                  className="inline-block transition-all duration-200 hover:translate-x-0.5 hover:text-brand-sky"
                >
                  Why Choose LCH
                </Link>
              </li>
              <li>
                <Link to={inWorkspace ? '/app/conversation' : '/contact'} className="inline-block transition-all duration-200 hover:translate-x-0.5 hover:text-brand-sky">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/career" className="inline-block transition-all duration-200 hover:translate-x-0.5 hover:text-brand-sky">
                  Careers
                </Link>
              </li>
              <li>
                <Link to={user ? '/app' : '/login'} className="inline-block transition-all duration-200 hover:translate-x-0.5 hover:text-brand-sky">
                  {user ? 'Executive Dashboard' : 'Client & Staff Portal'}
                </Link>
              </li>
            </ul>
          </div>

          {/* Services Links */}
          <div className="lg:col-span-3">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-white">
              Services
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              {services.length > 0 ? (
                services.slice(0, 6).map((svc, idx) => (
                  <li key={svc._id || svc.id || svc.slug}>
                    <Link
                      to={inWorkspace ? `/app/explore-services/${svc.slug}` : `/services/${svc.slug}`}
                      className="inline-flex items-baseline gap-2 transition-colors hover:text-brand-sky"
                    >
                      <span className="font-mono text-[11px] text-slate-500">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{svc.name}</span>
                    </Link>
                  </li>
                ))
              ) : (
                <>
                  <li>
                    <Link
                      to={inWorkspace ? '/app/explore-services/hr-recruitment-solutions' : '/services/hr-recruitment-solutions'}
                      className="inline-flex items-baseline gap-2 transition-colors hover:text-brand-sky"
                    >
                      <span className="font-mono text-[11px] text-slate-500">01</span>
                      <span>HR &amp; Recruitment</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={inWorkspace ? '/app/explore-services/it-software-development' : '/services/it-software-development'}
                      className="inline-flex items-baseline gap-2 transition-colors hover:text-brand-sky"
                    >
                      <span className="font-mono text-[11px] text-slate-500">02</span>
                      <span>IT &amp; Software Development</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={inWorkspace ? '/app/explore-services/digital-marketing-creative' : '/services/digital-marketing-creative'}
                      className="inline-flex items-baseline gap-2 transition-colors hover:text-brand-sky"
                    >
                      <span className="font-mono text-[11px] text-slate-500">03</span>
                      <span>Digital Marketing</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={inWorkspace ? '/app/explore-services/ecommerce-solutions' : '/services/ecommerce-solutions'}
                      className="inline-flex items-baseline gap-2 transition-colors hover:text-brand-sky"
                    >
                      <span className="font-mono text-[11px] text-slate-500">04</span>
                      <span>E-Commerce Solutions</span>
                    </Link>
                  </li>
                </>
              )}
              <li className="pt-1">
                <Link
                  to={inWorkspace ? '/app/explore-services' : '/services'}
                  className="group inline-flex items-center gap-1 text-xs font-semibold text-brand-sky transition-colors hover:text-white"
                >
                  View All Services <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Information */}
          <div className="lg:col-span-3">
            <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-white">
              Contact
            </p>
            <ul className="mt-4 space-y-3.5 text-sm text-slate-400">
              <li>
                <a
                  href={`tel:${contactPhone}`}
                  className="group inline-flex items-center gap-2.5 transition-colors hover:text-brand-sky"
                >
                  <Phone className="h-4 w-4 shrink-0 text-brand-cyan transition-colors group-hover:text-brand-sky" aria-hidden="true" />
                  <span>{contactPhone}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${contactEmail}`}
                  className="group inline-flex items-start gap-2.5 text-xs min-[360px]:text-sm [overflow-wrap:anywhere] transition-colors hover:text-brand-sky"
                >
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan transition-colors group-hover:text-brand-sky" aria-hidden="true" />
                  <span>{contactEmail}</span>
                </a>
              </li>
            </ul>
          </div>
        </FadeInUp>

        {/* Regional & Resource Links */}
        <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-6 text-xs text-slate-400">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
            Regional &amp; Guides:
          </span>
          <Link to="/services/website-development" className="transition-colors hover:text-brand-sky">
            Website Development India
          </Link>
          <Link to="/hr-consultancy-meerut" className="transition-colors hover:text-brand-sky">
            HR Consultancy Meerut
          </Link>
          <Link to="/recruitment-agency-meerut" className="transition-colors hover:text-brand-sky">
            Recruitment Agency Meerut
          </Link>
          <Link to="/website-development-meerut" className="transition-colors hover:text-brand-sky">
            Website Development Meerut
          </Link>
          <Link to="/it-company-meerut" className="transition-colors hover:text-brand-sky">
            IT Company Meerut
          </Link>
          <Link to="/insights/affordable-hr-recruitment-services-india" className="transition-colors hover:text-brand-sky">
            SME HR Pricing Guide
          </Link>
          <Link to="/insights/business-it-solutions-small-businesses-india" className="transition-colors hover:text-brand-sky">
            SME IT Solutions Guide
          </Link>
        </div>

        {/* Bottom Legal & Copyright Bar */}
        <div className="mt-6 flex flex-col gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Lakshya Corporate Hub (LCH). All rights reserved.</p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/privacy-policy" className="transition-colors hover:text-slate-200">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="transition-colors hover:text-slate-200">
              Terms &amp; Conditions
            </Link>
            <button
              type="button"
              onClick={scrollToTop}
              className="group inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-400 transition-colors hover:border-brand-sky/50 hover:text-brand-sky"
              aria-label="Scroll back to top"
            >
              <span>Top</span>
              <ArrowUp className="h-3 w-3 transition-transform duration-200 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
