import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, HelpCircle, Search } from 'lucide-react';
import { PublicLayout, PublicPageHero } from '../../components/PublicLayout';

const FAQS = [
  {
    category: 'Accounts',
    q: 'How do I create a Citizen account?',
    a: 'Visit the Citizen Registration page, complete your profile details including your Karachi district, and verify your email address through the Firebase verification link sent to your inbox. Public self-registration creates Citizen accounts only.',
  },
  {
    category: 'Accounts',
    q: 'Can I register myself as Admin, Team Leader, or Staff?',
    a: 'No. Operational roles cannot be self-selected on public forms. Admins invite Team Leaders and Staff across Karachi; Team Leaders can invite eligible Staff strictly for their own assigned district using expiring, single-use invitation links.',
  },
  {
    category: 'Accounts',
    q: 'How do invitation links work?',
    a: 'When an Admin or Team Leader generates an invitation, the backend stores only a SHA-256 hash of the token along with the invited email, role, district, and expiry date. The invitee opens /accept-invite?token=..., verifies the matching email, and receives server-assigned permissions.',
  },
  {
    category: 'Reporting',
    q: 'What do I need to submit a waste complaint?',
    a: 'Sign in as a verified Citizen and provide a clear title, waste category, Karachi district, street or landmark, description, approximate location (via map click, Places search, GPS, or coordinates), and a JPEG/PNG/WebP photo under 4 MB.',
  },
  {
    category: 'Reporting',
    q: 'Will an AI error stop me from submitting a complaint?',
    a: 'No. AI waste detection is offered as optional assistance when the Gemini adapter is available. If the model is temporarily unavailable or unconfigured, you can still submit your photograph for human review.',
  },
  {
    category: 'Tracking',
    q: 'How do I see proof that my complaint was resolved?',
    a: 'Open your complaint under My Complaints. When a worker uploads before/after cleaning photos and an Admin or Team Leader verifies them, your complaint changes to Resolved and the resolution evidence images appear directly on the detail page.',
  },
  {
    category: 'Verification',
    q: 'Can cleaning staff verify their own completed tasks?',
    a: 'Never. The backend rejects verification requests from Staff accounts (403 Forbidden). Only an authorized Admin or the district Team Leader can verify completion or request rework after inspecting both before and after photographs.',
  },
  {
    category: 'Privacy',
    q: 'What information appears on the public Karachi map?',
    a: 'The public map endpoint (/api/v1/map/reports) strips reporter names, user IDs, contact details, and private photos, and rounds coordinates to three decimal places to show approximate issue zones only.',
  },
  {
    category: 'Technical',
    q: 'Why might Google Maps or AI Waste Scanner show unconfigured?',
    a: 'Google Maps requires VITE_GOOGLE_MAPS_API_KEY in frontend/.env with Maps JavaScript & Places APIs enabled. The AI Waste Scanner requires the imagededection HTTP adapter running (or deployed publicly) with a valid GEMINI_API_KEY and reachable model.',
  },
  {
    category: 'General',
    q: 'Is NeatCity an active government or municipal service?',
    a: 'No. NeatCity is an independent civic-technology project developed for the CodeStorm Karachi Hackathon. It demonstrates software architecture and operational workflows rather than active municipal collection.',
  },
];

const CATEGORIES = ['All', 'Accounts', 'Reporting', 'Tracking', 'Verification', 'Privacy', 'Technical', 'General'];

export function HelpPage({ faqsOnly = false }: { faqsOnly?: boolean }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [openQ, setOpenQ] = useState<string | null>(FAQS[0].q);

  const filtered = useMemo(
    () =>
      FAQS.filter(
        (item) =>
          (category === 'All' || item.category === category) &&
          `${item.category} ${item.q} ${item.a}`.toLowerCase().includes(query.toLowerCase())
      ),
    [category, query]
  );

  return (
    <PublicLayout>
      <PublicPageHero
        eyebrow={faqsOnly ? 'Frequently Asked Questions' : 'Help & Support'}
        title="Clear answers for"
        highlight="every role."
        description="Find guidance on Citizen registration, secure invitations, waste reporting, evidence verification, AI assistance, privacy, and configuration."
      />

      <section className="py-14">
        <div className="nc-container max-w-4xl space-y-8">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search help topics, e.g. invitation, verification, GPS, AI…"
              className="nc-input rounded-2xl py-3.5 pl-12 text-sm shadow-soft"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === c
                    ? 'bg-navy-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-navy-900'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filtered.map((item) => {
              const isOpen = openQ === item.q;
              return (
                <div key={item.q} className="nc-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenQ(isOpen ? null : item.q)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left hover:bg-slate-50/70"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">
                        {item.category}
                      </span>
                      <div className="mt-0.5 font-display text-base font-bold text-navy-900">{item.q}</div>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-emerald-600' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 bg-slate-50/40 px-6 py-4 text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="nc-card flex flex-col items-center gap-2 py-12 text-center">
                <HelpCircle className="h-6 w-6 text-slate-400" />
                <p className="text-sm font-semibold text-navy-900">No matching FAQ found</p>
                <p className="text-xs text-slate-500">Try a simpler keyword or send us a message directly.</p>
              </div>
            )}
          </div>

          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-navy-900 p-7 text-white sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-xl font-bold">Still have a question?</h3>
              <p className="mt-1 text-sm text-slate-300">
                Reach out through the contact form for technical inquiries, feedback, or hackathon discussion.
              </p>
            </div>
            <Link to="/contact" className="nc-btn-primary shrink-0">
              Contact NeatCity <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
