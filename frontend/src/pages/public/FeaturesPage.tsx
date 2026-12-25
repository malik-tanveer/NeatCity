import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Camera,
  CheckSquare,
  Globe2,
  Lock,
  MailPlus,
  MapPin,
  ScanSearch,
  ScrollText,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { PublicCtaBand, PublicLayout, PublicPageHero } from '../../components/PublicLayout';

type StateKind = 'Implemented' | 'Config Required' | 'Planned';

const FEATURES: {
  icon: React.ReactNode;
  title: string;
  state: StateKind;
  detail: string;
  category: string;
}[] = [
  {
    icon: <Camera className="h-5 w-5" />,
    title: 'Citizen Waste Reporting',
    state: 'Implemented',
    category: 'Core Workflow',
    detail: 'Submit structured complaints with title, waste category, district, locality, description, coordinates, and server-validated JPEG/PNG/WebP images.',
  },
  {
    icon: <Lock className="h-5 w-5" />,
    title: 'Firebase Auth & Backend RBAC',
    state: 'Implemented',
    category: 'Security',
    detail: 'Every API route verifies Firebase ID tokens, email verification status, account status, role, district scope, and task ownership on the server.',
  },
  {
    icon: <MailPlus className="h-5 w-5" />,
    title: 'Secure Invitation System',
    state: 'Implemented',
    category: 'Security',
    detail: 'Citizens self-register; Admins invite Team Leaders/Staff and Team Leaders invite district Staff using SHA-256 hashed expiring tokens with audit logs.',
  },
  {
    icon: <CheckSquare className="h-5 w-5" />,
    title: 'Task Dispatch & Before/After Proof',
    state: 'Implemented',
    category: 'Operations',
    detail: 'Atomic Firestore transactions prevent double-claims. Tasks require both before- and after-cleaning photos before entering human verification.',
  },
  {
    icon: <ShieldCheck className="h-5 w-5" />,
    title: 'Human Verification & Escalation',
    state: 'Implemented',
    category: 'Accountability',
    detail: 'Reviewers verify completion or request rework. Team Leaders can escalate major issues to city Admins with recorded notes and notifications.',
  },
  {
    icon: <ScrollText className="h-5 w-5" />,
    title: 'Audit Logs & System Settings',
    state: 'Implemented',
    category: 'Governance',
    detail: 'Tracks complaint reviews, task transitions, invitations, suspensions, role updates, contact messages, and platform-wide configuration.',
  },
  {
    icon: <Bell className="h-5 w-5" />,
    title: 'In-App Notifications',
    state: 'Implemented',
    category: 'Engagement',
    detail: 'Users receive role-relevant Firestore notifications for new complaints, task assignments, rework notes, escalations, and resolved issues.',
  },
  {
    icon: <BarChart3 className="h-5 w-5" />,
    title: 'Role-Scoped Analytics Dashboards',
    state: 'Implemented',
    category: 'Intelligence',
    detail: 'Live Recharts visualizations powered by real API aggregations across complaint statuses, task queues, waste categories, and Karachi districts.',
  },
  {
    icon: <MapPin className="h-5 w-5" />,
    title: 'Google Maps & Places Picker',
    state: 'Config Required',
    category: 'Integrations',
    detail: 'Interactive report markers, location search, map-click pinning, and browser GPS selection activate when a restricted Google Maps API key is provided.',
  },
  {
    icon: <ScanSearch className="h-5 w-5" />,
    title: 'Gemini AI Waste Identification',
    state: 'Config Required',
    category: 'AI Assistance',
    detail: 'Node.js adapter calls Gemini to identify visible waste items, confidence scores, recycling classes, and disposal guidance. Never blocks reporting or auto-verifies.',
  },
  {
    icon: <Smartphone className="h-5 w-5" />,
    title: 'Dedicated Mobile App & Push Alerts',
    state: 'Planned',
    category: 'Roadmap',
    detail: 'Native mobile interface and Firebase Cloud Messaging (FCM) push notifications sharing the same accounts, roles, and FastAPI backend.',
  },
  {
    icon: <Globe2 className="h-5 w-5" />,
    title: 'Automated Email & Multi-City Scale',
    state: 'Planned',
    category: 'Roadmap',
    detail: 'Transactional email delivery for invitations/contact messages, Redis-backed rate limiting, multi-city district sets, and recurring hotspot detection.',
  },
];

const STATE_STYLES: Record<StateKind, string> = {
  Implemented: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  'Config Required': 'bg-amber-50 text-amber-800 ring-amber-200',
  Planned: 'bg-slate-100 text-slate-700 ring-slate-200',
};

export function FeaturesPage() {
  return (
    <PublicLayout>
      <PublicPageHero
        eyebrow="Platform Capabilities"
        title="Honest status for every"
        highlight="feature."
        description="NeatCity clearly distinguishes working application features from integrations requiring external API keys or planned roadmap capabilities — with zero fabricated claims."
      >
        <Link to="/register" className="nc-btn-primary">
          Try Citizen Portal <ArrowRight className="h-4 w-4" />
        </Link>
        <Link to="/contact" className="nc-btn-outline">
          Ask About Deployment
        </Link>
      </PublicPageHero>

      <section className="py-14">
        <div className="nc-container space-y-10">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-bold text-emerald-800 ring-1 ring-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Implemented in codebase
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 font-bold text-amber-800 ring-1 ring-amber-200">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Requires API key / external service
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-700 ring-1 ring-slate-200">
              <span className="h-2 w-2 rounded-full bg-slate-400" /> Planned future enhancement
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title} className="nc-card flex flex-col p-6">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-emerald-400">
                    {f.icon}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset ${STATE_STYLES[f.state]}`}>
                    {f.state}
                  </span>
                </div>
                <span className="mt-4 text-[10px] font-bold uppercase tracking-widest text-civic-700">
                  {f.category}
                </span>
                <h2 className="mt-1 font-display text-lg font-bold text-navy-900">{f.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.detail}</p>
              </article>
            ))}
          </div>

          <div className="nc-card flex flex-col items-start gap-4 border-sky-200 bg-sky-50/60 p-7 sm:flex-row sm:items-center">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-civic-700 shadow-sm ring-1 ring-sky-200">
              <Sparkles className="h-6 w-6" />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-navy-900">Why AI Is Advisory — Never Authoritative</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                External AI models can experience high load, return low-confidence guesses, or misclassify obstructed waste.
                NeatCity displays exact model names, confidence percentages, and disclaimers — and requires authorized human
                reviewers for complaint approval and clean-up verification.
              </p>
            </div>
          </div>
        </div>
      </section>

      <PublicCtaBand />
    </PublicLayout>
  );
}
