import { Suspense, lazy, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Lock,
  MapPin,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
} from 'lucide-react';
import { PublicCtaBand, PublicLayout } from '../../components/PublicLayout';
import { KarachiDistrictMapSVG } from '../../components/ui';
import { DEVELOPERS, DISTRICT_DETAILS, type DistrictInfo } from '../../lib/domain';

const ThreeCityScene = lazy(() =>
  import('../../ThreeCityScene').then((m) => ({ default: m.ThreeCityScene }))
);

const HIERARCHY_STEPS = [
  { step: '01', title: 'Citizen', detail: 'Submits photo, category & GPS location', tone: 'bg-sky-50 text-civic-700 border-sky-200' },
  { step: '02', title: 'Admin', detail: 'City-wide triage, review & governance', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { step: '03', title: 'Team Leader', detail: 'Coordinates assigned Karachi district', tone: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { step: '04', title: 'Workers / Staff', detail: 'Performs clean-up & uploads evidence', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  { step: '05', title: 'Human Verification', detail: 'Checks before/after photos or requests rework', tone: 'bg-purple-50 text-purple-700 border-purple-200' },
  { step: '06', title: 'Resolved', detail: 'Citizen notified with evidence & feedback', tone: 'bg-emerald-600 text-white border-emerald-600' },
];

export function HomePage() {
  const [activeDistrict, setActiveDistrict] = useState<DistrictInfo>(DISTRICT_DETAILS[2]); // Karachi East

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-emerald-50/60 via-sky-50/20 to-transparent" />
        <div className="nc-container relative grid items-center gap-12 py-14 lg:grid-cols-[1.08fr_0.92fr] lg:py-20">
          <div className="animate-fade-up">
            <div className="flex flex-wrap items-center gap-2">
              <span className="nc-eyebrow">
                <MapPin className="h-3.5 w-3.5" /> Karachi, Pakistan
              </span>
              <span className="nc-eyebrow-civic">CodeStorm Karachi · CivicTech</span>
            </div>

            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-navy-900 sm:text-5xl lg:text-[54px]">
              Smarter Cities.
              <br />
              <span className="text-emerald-600">Cleaner Futures.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              NeatCity is a structured civic technology platform built for Karachi that connects citizen waste
              reports with district coordination, field task assignments, before-and-after photo evidence,
              and accountable human verification.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="nc-btn-primary px-6 py-3">
                Report a Waste Issue <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/how-it-works" className="nc-btn-outline px-6 py-3">
                How It Works
              </Link>
              <Link to="/login" className="px-3 py-2 text-sm font-semibold text-navy-900 hover:text-emerald-700">
                Sign in to Portal →
              </Link>
            </div>

            <div className="mt-8 grid max-w-lg grid-cols-2 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-4">
              {[
                ['7', 'Karachi districts'],
                ['4', 'Role portals'],
                ['6-Step', 'Verified lifecycle'],
                ['Human', 'Final approval'],
              ].map(([value, label]) => (
                <div key={label}>
                  <div className="font-display text-xl font-extrabold text-navy-900">{value}</div>
                  <div className="text-xs text-slate-500">{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 3D City Visual Stage */}
          <div className="relative">
            <div className="relative h-[340px] overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/70 shadow-elevated sm:h-[400px]">
              <div className="absolute left-4 right-4 top-4 z-10 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-navy-900 shadow-sm ring-1 ring-slate-200/80 backdrop-blur">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Illustrative City Model
                </span>
                <span className="rounded-full bg-navy-900/85 px-2.5 py-1 text-[10px] font-semibold text-slate-100 backdrop-blur">
                  Concept · Not Live Data
                </span>
              </div>
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    Loading city preview…
                  </div>
                }
              >
                <ThreeCityScene />
              </Suspense>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="nc-card flex items-center gap-3 p-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xs font-bold text-navy-900">Before / After Evidence</div>
                  <div className="text-[11px] text-slate-500">Required prior to human sign-off</div>
                </div>
              </div>
              <div className="nc-card flex items-center gap-3 p-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-civic-700">
                  <ScanSearch className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xs font-bold text-navy-900">AI-Assisted Scanning</div>
                  <div className="text-[11px] text-slate-500">Gemini adapter · Human-reviewed</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The Problem & Solution */}
      <section className="py-16 sm:py-20">
        <div className="nc-container">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="nc-card p-8">
              <span className="nc-eyebrow-civic">The Urban Challenge</span>
              <h2 className="mt-4 font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
                Waste reports lose momentum without structured coordination.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Across a sprawling city like Karachi, informal messages and disconnected spreadsheets make it
                difficult to verify exact locations, avoid duplicate work, route tasks to the right district
                team, or prove that a clean-up actually occurred.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  Unclear ownership between citizen complaints and field execution.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  No photographic proof before closing an issue as resolved.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  Residents have no reliable status trail after reporting a problem.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl bg-navy-900 p-8 text-white shadow-elevated">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                <Workflow className="h-3.5 w-3.5" /> The NeatCity Model
              </span>
              <h2 className="mt-4 font-display text-2xl font-extrabold sm:text-3xl">
                One platform connecting reporting, district dispatch, and proof.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                NeatCity does not replace physical waste collection teams — it coordinates them. Every
                action is role-scoped, district-isolated, audit-logged, and backed by server-verified permissions.
              </p>
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  ['Role Isolation', 'Separate dashboards for Admin, Team Leader, Staff & Citizen.'],
                  ['District Scoping', 'Team Leaders manage only their assigned Karachi district.'],
                  ['Invitation Security', 'Operational accounts require verified invitations — never self-assigned.'],
                  ['Human Verification', 'Staff cannot approve their own clean-up tasks.'],
                ].map(([t, d]) => (
                  <div key={t} className="rounded-xl bg-navy-800/80 p-3.5 ring-1 ring-navy-700">
                    <div className="text-xs font-bold text-emerald-300">{t}</div>
                    <div className="mt-1 text-xs leading-relaxed text-slate-300">{d}</div>
                  </div>
                ))}
              </div>
              <Link to="/about" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300">
                Read the full NeatCity overview <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Role Hierarchy Flow */}
      <section className="border-y border-slate-200/80 bg-white py-16 sm:py-20">
        <div className="nc-container">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <span className="nc-eyebrow">Accountability Pipeline</span>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-navy-900">
                Clear hierarchy from report to verified resolution.
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Separate complaint status and cleaning task status ensure every handoff stays transparent and auditable.
              </p>
            </div>
            <Link to="/hierarchy" className="nc-btn-outline shrink-0">
              Explore Role Hierarchy <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {HIERARCHY_STEPS.map((item) => (
              <div
                key={item.step}
                className={`flex flex-col rounded-2xl border p-4 shadow-sm transition hover:-translate-y-0.5 ${item.tone}`}
              >
                <span className="text-[11px] font-bold uppercase tracking-widest opacity-75">Step {item.step}</span>
                <h3 className="mt-2 font-display text-base font-bold">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed opacity-90">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Karachi 7-District Map Preview */}
      <section className="py-16 sm:py-20">
        <div className="nc-container">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <KarachiDistrictMapSVG selected={activeDistrict.name} onSelect={setActiveDistrict} />
            <div>
              <span className="nc-eyebrow-civic">Karachi Service-Area Model</span>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-navy-900">
                Structured around all seven Karachi districts.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Click any district on the schematic map to inspect how NeatCity models localities and operational focus.
                No municipal staffing or coverage claims are fabricated.
              </p>

              <div className="nc-card mt-6 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      {activeDistrict.code}
                    </span>
                    <h3 className="font-display text-xl font-bold text-navy-900">{activeDistrict.name}</h3>
                  </div>
                  <Building2 className="h-5 w-5 text-emerald-600" />
                </div>
                <p className="mt-2 text-sm text-slate-600">{activeDistrict.profile}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {activeDistrict.areas.map((a) => (
                    <span key={a} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                      {a}
                    </span>
                  ))}
                </div>
                <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <strong className="text-slate-700">Coordination focus:</strong> {activeDistrict.focus}
                </p>
              </div>

              <Link to="/districts" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
                View all 7 district profiles <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities & AI Explanation */}
      <section className="border-y border-slate-200/80 bg-white py-16 sm:py-20">
        <div className="nc-container">
          <div className="mx-auto max-w-2xl text-center">
            <span className="nc-eyebrow">Built With Transparency</span>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-navy-900">
              AI assistance where helpful. Human accountability everywhere.
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              NeatCity integrates a dedicated Gemini image-analysis adapter via FastAPI. Predictions suggest visible
              waste categories, confidence scores, and recycling classes — never automatic approvals.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: <Camera className="h-5 w-5" />,
                title: 'Photo & GPS Reporting',
                badge: 'Implemented',
                badgeClass: 'bg-emerald-50 text-emerald-700',
                body: 'Citizens upload JPEG/PNG/WebP images verified server-side via Pillow, paired with district, locality, and coordinates.',
              },
              {
                icon: <ScanSearch className="h-5 w-5" />,
                title: 'Gemini Waste Identification',
                badge: 'Adapter Built · Needs Key/Capacity',
                badgeClass: 'bg-amber-50 text-amber-800',
                body: 'Dedicated Node.js adapter classifies visible materials, recycling status, and disposal guidance for human review.',
              },
              {
                icon: <Lock className="h-5 w-5" />,
                title: 'Role & District Security',
                badge: 'Implemented',
                badgeClass: 'bg-emerald-50 text-emerald-700',
                body: 'FastAPI verifies Firebase ID tokens and enforces server-side RBAC, district isolation, and task ownership on every route.',
              },
              {
                icon: <ClipboardCheck className="h-5 w-5" />,
                title: 'Evidence-Gated Resolution',
                badge: 'Implemented',
                badgeClass: 'bg-emerald-50 text-emerald-700',
                body: 'Tasks cannot submit for verification without both before and after cleaning photos uploaded by the assigned worker.',
              },
              {
                icon: <Eye className="h-5 w-5" />,
                title: 'Anonymized Public Map',
                badge: 'Config Required (Maps Key)',
                badgeClass: 'bg-sky-50 text-civic-700',
                body: 'Public map endpoints round coordinates and strip reporter identities, contact details, and private photographs.',
              },
              {
                icon: <Sparkles className="h-5 w-5" />,
                title: 'Future Scalability',
                badge: 'Planned',
                badgeClass: 'bg-slate-100 text-slate-700',
                body: 'Multi-city district configuration, push notifications via FCM, automated hotspot clustering, and email delivery.',
              },
            ].map((card) => (
              <div key={card.title} className="nc-card flex flex-col p-6">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    {card.icon}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${card.badgeClass}`}>
                    {card.badge}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-navy-900">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Preview */}
      <section className="py-16 sm:py-20">
        <div className="nc-container">
          <div className="grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <span className="nc-eyebrow">Project Team</span>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-navy-900">
                Built for CodeStorm Karachi by SMIT learners.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                NeatCity is developed by Malik Tanveer and Sohail Ahmed, AI &amp; Data Science learners who
                completed coursework at Saylani Mass IT Training (SMIT) under the Sir Furqan Ifthikar  IT Training Program.
              </p>
              <Link to="/team" className="nc-btn-outline mt-6">
                <Users className="h-4 w-4" /> Meet the Developers
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {DEVELOPERS.map((dev) => (
                <div key={dev.name} className="nc-card p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 font-display text-sm font-extrabold text-emerald-400">
                    {dev.initials}
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-navy-900">{dev.name}</h3>
                  <p className="text-xs font-semibold text-emerald-700">{dev.role}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{dev.bio}</p>
                  {dev.github ? (
                    <a
                      href={dev.github}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-civic-700 hover:underline"
                    >
                      {dev.githubLabel} <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="mt-4 inline-block text-xs text-slate-400">{dev.githubLabel}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <PublicCtaBand />
    </PublicLayout>
  );
}
