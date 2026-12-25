import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, Phone } from 'lucide-react';
import { Card } from '../../components/ui/Primitives';
import { OFFICIAL_CONTACT } from '../../data/companyInfo';
import { ROUTE_SEO_CONFIG } from '../../data/seoConfig';
import { SeoHead } from '../../components/seo/SeoHead';
import { FadeInUp } from '../../components/motion/MotionPrimitives';

export function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 space-y-8">
      <SeoHead {...ROUTE_SEO_CONFIG['/privacy-policy']} />
      <FadeInUp>
        <Link
          to="/"
          className="group inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" /> Back to Home
        </Link>
        <p className="mt-5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
          LEGAL &amp; DATA GOVERNANCE
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-obsidian-900 dark:text-white">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Lakshya Corporate Hub (LCH) • Last Updated: December 2026
        </p>
      </FadeInUp>

      <FadeInUp delay={0.06}>
        <Card className="p-6 sm:p-8 space-y-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
            1. Information We Collect
          </h2>
          <p>
            When you submit an inquiry, register an account, or communicate with Lakshya Corporate Hub (LCH), we
            collect only the contact and business details you provide—such as your name, email address, phone number,
            organisation name, industry segment, and project requirement brief.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
            2. How We Use Information
          </h2>
          <p>
            Information shared with LCH is used to evaluate service requirements, prepare scoped proposals, coordinate
            project or recruitment delivery, manage billing and client portal access, and communicate updates related to
            your engagement.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
            3. Data Sharing &amp; Confidentiality
          </h2>
          <p>
            LCH does not sell personal or client business data. Access to inquiry briefs, project documents, and account
            details is restricted to authorised LCH team members and assigned delivery specialists strictly for fulfilling
            the agreed scope.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
            4. Contact Regarding Privacy
          </h2>
          <p>
            For questions, data updates, or removal requests, please contact our team directly:
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-obsidian-900 dark:text-white">
            <a href={`mailto:${OFFICIAL_CONTACT.email}`} className="inline-flex items-center gap-1.5 hover:text-brand-cyan">
              <Mail className="h-3.5 w-3.5 text-brand-cyan" /> {OFFICIAL_CONTACT.email}
            </a>
            <a href={`tel:${OFFICIAL_CONTACT.phone}`} className="inline-flex items-center gap-1.5 hover:text-brand-cyan">
              <Phone className="h-3.5 w-3.5 text-brand-cyan" /> {OFFICIAL_CONTACT.phone}
            </a>
          </div>
        </section>
      </Card>
      </FadeInUp>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 space-y-8">
      <SeoHead {...ROUTE_SEO_CONFIG['/terms-and-conditions']} />
      <FadeInUp>
        <Link
          to="/"
          className="group inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-obsidian-900 dark:text-slate-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" /> Back to Home
        </Link>
        <p className="mt-5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand-cyan dark:text-brand-sky">
          ENGAGEMENT TERMS
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-obsidian-900 dark:text-white">
          Terms &amp; Conditions
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Lakshya Corporate Hub (LCH) • Last Updated: December 2026
        </p>
      </FadeInUp>

      <FadeInUp delay={0.06}>
        <Card className="p-6 sm:p-8 space-y-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
            1. Scope-First Engagement Model
          </h2>
          <p>
            Information presented on this website provides an overview of LCH&apos;s service verticals across HR &amp;
            Recruitment, IT &amp; Software Development, Digital Marketing, and E-Commerce support. Every client
            engagement is governed by a written brief and an approved proposal specifying scope, exclusions, timelines,
            and commercial milestones.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
            2. Third-Party Platforms &amp; Commercials
          </h2>
          <p>
            Unless explicitly included in an approved written agreement, third-party advertising spends, marketplace fees,
            software licences, payment-gateway charges, and logistics remain the responsibility of the respective client
            or contracted provider.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
            3. Workspace &amp; Portal Usage
          </h2>
          <p>
            Client and staff portal accounts are provided for authorised tracking of proposals, project milestones,
            support tickets, and invoices. Users are responsible for maintaining the confidentiality of their login
            credentials.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-obsidian-900 dark:text-white">
            4. Contact
          </h2>
          <p>
            For clarifications regarding service terms or active engagements, reach out to:
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-obsidian-900 dark:text-white">
            <a href={`mailto:${OFFICIAL_CONTACT.email}`} className="inline-flex items-center gap-1.5 hover:text-brand-cyan">
              <Mail className="h-3.5 w-3.5 text-brand-cyan" /> {OFFICIAL_CONTACT.email}
            </a>
            <a href={`tel:${OFFICIAL_CONTACT.phone}`} className="inline-flex items-center gap-1.5 hover:text-brand-cyan">
              <Phone className="h-3.5 w-3.5 text-brand-cyan" /> {OFFICIAL_CONTACT.phone}
            </a>
          </div>
        </section>
      </Card>
      </FadeInUp>
    </div>
  );
}
