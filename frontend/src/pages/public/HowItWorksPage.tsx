import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  ScanSearch,
  ShieldCheck,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { PublicCtaBand, PublicLayout, PublicPageHero } from '../../components/PublicLayout';

const STEPS = [
  {
    num: '01',
    title: 'Citizen Reports Waste Issue',
    role: 'Citizen',
    icon: <Camera className="h-5 w-5" />,
    description:
      'A verified citizen submits a waste concern with title, category, description, district, street/landmark, GPS or map coordinates, and a JPEG/PNG/WebP photograph verified server-side.',
    note: 'AI photo analysis is offered as optional assistance when configured — it never blocks submission or replaces human triage.',
  },
  {
    num: '02',
    title: 'Duplicate Check & Admin / Team Leader Review',
    role: 'Admin · Team Leader',
    icon: <ClipboardCheck className="h-5 w-5" />,
    description:
      'The backend checks nearby open complaints in the same district and category to flag possible duplicates. An authorized Admin or district Team Leader reviews the report and chooses Approve, Request More Info, Reject, or Escalate.',
    note: 'District Team Leaders only review complaints inside their own assigned Karachi district.',
  },
  {
    num: '03',
    title: 'Cleaning Task Creation & Assignment',
    role: 'Admin · Team Leader',
    icon: <UserCheck className="h-5 w-5" />,
    description:
      'Approved complaints generate dedicated cleaning tasks (keeping complaint status separate from task execution status). Leaders can either assign directly to an active district worker or publish it as available.',
    note: 'Only active Staff accounts belonging to the same district can receive an assignment.',
  },
  {
    num: '04',
    title: 'Field Execution & Evidence Upload',
    role: 'Workers / Staff',
    icon: <Wrench className="h-5 w-5" />,
    description:
      'The assigned worker accepts the task inside a Firestore transaction (preventing double-claims), inspects the complaint photo and location, moves it to In Progress, clears the site, and uploads both BEFORE and AFTER photographs.',
    note: 'The API blocks submission for verification until both before-cleaning and after-cleaning images are attached.',
  },
  {
    num: '05',
    title: 'Human Verification & Accountability',
    role: 'Admin · Team Leader',
    icon: <ShieldCheck className="h-5 w-5" />,
    description:
      'An authorized reviewer inspects the before/after photographic evidence side by side. They can either Verify the work or return it as Rework Required with an explanatory note. Staff cannot verify their own work.',
    note: 'AI never marks a task as verified or closes a citizen complaint.',
  },
  {
    num: '06',
    title: 'Resolution, Citizen Evidence & Feedback',
    role: 'Citizen',
    icon: <CheckCircle2 className="h-5 w-5" />,
    description:
      'Once verified, the complaint automatically moves to Resolved, the citizen receives an in-app notification, and the verified resolution evidence becomes visible inside their complaint detail page. Citizens can rate the outcome or reopen unresolved issues.',
    note: 'All transitions remain permanently preserved inside the audit trail.',
  },
];

export function HowItWorksPage() {
  return (
    <PublicLayout>
      <PublicPageHero
        eyebrow="Complete Operational Workflow"
        title="From neighborhood photo to"
        highlight="verified resolution."
        description="NeatCity separates complaint tracking from cleaning task execution so report approval is never confused with physical clean-up completion."
      >
        <Link to="/register" className="nc-btn-primary">
          Start Reporting <ArrowRight className="h-4 w-4" />
        </Link>
        <Link to="/hierarchy" className="nc-btn-outline">
          Role Permissions
        </Link>
      </PublicPageHero>

      <section className="py-14">
        <div className="nc-container space-y-12">
          <div className="space-y-5">
            {STEPS.map((s) => (
              <article key={s.num} className="nc-card grid gap-5 p-6 sm:p-8 lg:grid-cols-[88px_1fr_280px] lg:items-center">
                <div className="flex items-center gap-3 lg:flex-col lg:items-start">
                  <span className="font-display text-3xl font-extrabold text-emerald-600">{s.num}</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-emerald-400">
                    {s.icon}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-civic-700">{s.role}</span>
                  <h2 className="mt-1 font-display text-xl font-bold text-navy-900">{s.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.description}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                  <strong className="block font-bold text-navy-900">Key Safeguard</strong>
                  <span className="mt-1 block">{s.note}</span>
                </div>
              </article>
            ))}
          </div>

          {/* Separate Status Lifecycles */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="nc-card p-7">
              <div className="flex items-center gap-2 text-civic-700">
                <MapPin className="h-4 w-4" />
                <span className="text-[11px] font-bold uppercase tracking-widest">Complaint Statuses</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  ['Submitted', 'Initial citizen entry'],
                  ['Under Review', 'Reviewer assessing photo & location'],
                  ['More Info Required', 'Waiting on clarification'],
                  ['Escalated', 'Flagged by Team Leader to Admin'],
                  ['Approved', 'Ready for task dispatch'],
                  ['In Progress', 'Linked clean-up underway'],
                  ['Resolved', 'Task verified with evidence'],
                  ['Rejected / Closed', 'Formally concluded'],
                ].map(([label, desc]) => (
                  <div key={label} className="w-full rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 sm:w-[calc(50%-0.25rem)]">
                    <div className="text-xs font-bold text-navy-900">{label}</div>
                    <div className="text-[11px] text-slate-500">{desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="nc-card p-7">
              <div className="flex items-center gap-2 text-emerald-700">
                <ScanSearch className="h-4 w-4" />
                <span className="text-[11px] font-bold uppercase tracking-widest">Cleaning Task Statuses</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  ['Available', 'Open for district assignment'],
                  ['Assigned', 'Sent to a specific worker'],
                  ['Claimed', 'Worker accepted atomically'],
                  ['In Progress', 'On-site cleaning started'],
                  ['Verification Pending', 'Before/after photos submitted'],
                  ['Rework Required', 'Reviewer asked for follow-up'],
                  ['Verified', 'Approved by human reviewer'],
                  ['Closed', 'Archived in task history'],
                ].map(([label, desc]) => (
                  <div key={label} className="w-full rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 sm:w-[calc(50%-0.25rem)]">
                    <div className="text-xs font-bold text-navy-900">{label}</div>
                    <div className="text-[11px] text-slate-500">{desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <PublicCtaBand />
    </PublicLayout>
  );
}
