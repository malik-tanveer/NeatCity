import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Eye,
  Layers,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  Workflow,
} from 'lucide-react';
import { PublicCtaBand, PublicLayout, PublicPageHero } from '../../components/PublicLayout';

export function AboutPage() {
  return (
    <PublicLayout>
      <PublicPageHero
        eyebrow="About NeatCity · Karachi, Pakistan"
        title="Civic operations made"
        highlight="transparent."
        description="NeatCity is a Smart Waste Management and Civic Operations Platform built for the CodeStorm Karachi Hackathon. It organizes reporting, district review, task execution, and human-verified clean-up evidence in one unified system."
      >
        <Link to="/how-it-works" className="nc-btn-primary">
          See How It Works <ArrowRight className="h-4 w-4" />
        </Link>
        <Link to="/hierarchy" className="nc-btn-outline">
          View Role Hierarchy
        </Link>
      </PublicPageHero>

      <section className="py-14 sm:py-18">
        <div className="nc-container space-y-12">
          {/* Disclaimer Banner */}
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-5 text-sm text-amber-950">
            <Scale className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <strong className="font-bold">Important Transparency Note:</strong> NeatCity is an independent civic-technology
              hackathon project created for demonstration and software engineering evaluation. It is{' '}
              <strong>not</strong> a physical waste collection company, municipal authority, or active government service.
            </div>
          </div>

          {/* Problem & Purpose */}
          <div className="grid gap-6 lg:grid-cols-2">
            <article className="nc-card p-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                <Target className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold text-navy-900">The Problem NeatCity Addresses</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                In rapidly growing urban centers like Karachi, waste piles up near schools, parks, markets, and drainage
                channels. Citizens frequently have no clear channel to report an issue with verified photo and location context,
                while operational teams struggle with fragmented communication, duplicate reports, and weak closure verification.
              </p>
              <ul className="mt-4 space-y-2 text-sm text-slate-700">
                <li>• Unstructured citizen complaints lacking district or GPS precision.</li>
                <li>• Difficulty tracking whether a report was actually reviewed, assigned, or ignored.</li>
                <li>• No standardized before/after photographic evidence prior to closing cases.</li>
                <li>• Weak role boundaries when multiple teams operate across seven districts.</li>
              </ul>
            </article>

            <article className="nc-card p-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Compass className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold text-navy-900">Purpose &amp; Coordination Model</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                NeatCity acts as the digital coordination layer between residents, district leadership, and field workers.
                Rather than inventing statistics or automating decisions blindly, it structures every stage into explicit,
                permission-checked transitions with an auditable record of who did what and when.
              </p>
              <ul className="mt-4 space-y-2 text-sm text-slate-700">
                <li>• Give citizens a simple, honest tracking view of their submitted complaints.</li>
                <li>• Route tasks cleanly to authorized Karachi district Team Leaders and Staff.</li>
                <li>• Enforce separation of duties so workers cannot verify their own tasks.</li>
                <li>• Support optional AI waste identification while keeping humans in charge.</li>
              </ul>
            </article>
          </div>

          {/* Vision & Mission */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-navy-900 p-8 text-white shadow-elevated">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-400">Our Vision</span>
              <h3 className="mt-2 font-display text-2xl font-bold">
                Smarter, cleaner, and more accountable urban neighborhoods.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                To demonstrate how structured civic workflows, district-level transparency, photographic evidence,
                and responsibly integrated AI can help communities and operational teams collaborate toward cleaner futures.
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-8">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-800">Our Mission</span>
              <h3 className="mt-2 font-display text-2xl font-bold text-navy-900">
                Make every civic report traceable from photo to proof.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                Connect citizens, administrators, district Team Leaders, and field staff inside one secure web platform
                where identity is verified through Firebase Auth, permissions are enforced on the FastAPI backend, and
                completed work is backed by human-reviewed evidence.
              </p>
            </div>
          </div>

          {/* Architectural Pillars */}
          <div>
            <h2 className="font-display text-2xl font-extrabold text-navy-900">Core Engineering Principles</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: <ShieldCheck className="h-5 w-5" />, title: 'Zero Trust Client', text: 'Firestore & Storage client rules deny direct access. All mutations route through FastAPI with server-side RBAC.' },
                { icon: <Workflow className="h-5 w-5" />, title: 'Dual Lifecycles', text: 'Complaint status and Cleaning Task status remain distinct so report approval is never confused with completed work.' },
                { icon: <Eye className="h-5 w-5" />, title: 'Evidence & Audit', text: 'Every assignment, status transition, verification, escalation, and invitation is logged to an audit trail.' },
                { icon: <Sparkles className="h-5 w-5" />, title: 'Responsible AI', text: 'Gemini waste classification outputs confidence scores and recycling suggestions tagged explicitly as not human-verified.' },
              ].map((item) => (
                <div key={item.title} className="nc-card p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-civic-700">
                    {item.icon}
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-navy-900">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Future Scalability */}
          <div className="nc-card p-8">
            <div className="flex items-start gap-4">
              <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 sm:flex">
                <Layers className="h-6 w-6" />
              </span>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">Future Scalability</span>
                <h2 className="mt-1 font-display text-2xl font-bold text-navy-900">
                  Designed to expand beyond Karachi when real partners join.
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
                  Because districts, roles, invitations, and settings are decoupled inside the REST API and Firestore schema,
                  NeatCity can evolve into a multi-city platform with dedicated mobile apps (sharing the same Firebase Auth
                  and FastAPI backend), Firebase Cloud Messaging push alerts, transactional email delivery, Redis-backed
                  distributed rate limiting, and scheduled hotspot analytics — subject to real operational ownership.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PublicCtaBand />
    </PublicLayout>
  );
}
