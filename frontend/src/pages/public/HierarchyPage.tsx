import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  Shield,
  ShieldAlert,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { PublicCtaBand, PublicLayout, PublicPageHero } from '../../components/PublicLayout';

const ROLES = [
  {
    name: 'Citizen',
    scope: 'Personal Reports Only',
    signup: 'Public Self-Registration',
    icon: <Users className="h-5 w-5" />,
    tone: 'border-sky-200 bg-sky-50/70 text-civic-700',
    responsibilities: [
      'Register publicly and verify email via Firebase Auth.',
      'Submit waste complaints with category, description, photo, district & GPS location.',
      'Track personal complaint history, live status transitions, and resolution updates.',
      'Inspect verified before/after cleaning evidence for resolved personal reports.',
      'Submit post-resolution ratings/feedback or reopen unresolved issues.',
      'Run AI recycling checks and view the anonymized public Karachi map.',
    ],
    restrictions: [
      'Cannot view other citizens’ private complaints or contact details.',
      'Cannot select Admin, Team Leader, or Staff roles during registration.',
      'Cannot approve reports, assign tasks, or invite operational users.',
    ],
  },
  {
    name: 'Admin',
    scope: 'City-Wide (All 7 Karachi Districts)',
    signup: 'Verified Bootstrap UID / Controlled Provisioning',
    icon: <Shield className="h-5 w-5" />,
    tone: 'border-emerald-200 bg-emerald-50/70 text-emerald-700',
    responsibilities: [
      'Oversee complaints, tasks, and analytics across all 7 Karachi districts.',
      'Review, approve, request info, reject, or close complaints city-wide.',
      'Invite Team Leaders and Staff accounts for any district using secure expiring tokens.',
      'Manage user roles, reassign districts, suspend or reactivate accounts.',
      'Handle complaints escalated by district Team Leaders.',
      'Audit platform activity logs, review contact/support messages, and configure system settings.',
    ],
    restrictions: [
      'Cannot suspend their own active administrator account.',
      'All role/permission updates are audited and synced to Firebase Auth custom claims.',
    ],
  },
  {
    name: 'Team Leader',
    scope: 'Assigned District Only',
    signup: 'Admin Invitation Only',
    icon: <UserCheck className="h-5 w-5" />,
    tone: 'border-indigo-200 bg-indigo-50/70 text-indigo-700',
    responsibilities: [
      'View and triage complaints strictly inside their assigned Karachi district.',
      'Approve valid reports and create/dispatch cleaning tasks to district workers.',
      'Invite eligible Staff members strictly for their own assigned district.',
      'Monitor field worker progress, task statuses, and pending verification queues.',
      'Review before/after cleaning photos and either Verify or Request Rework.',
      'Escalate complex or heavy-machinery issues directly to city Admin.',
    ],
    restrictions: [
      'Cannot access complaints, tasks, staff, or invitations from other districts.',
      'Cannot create or invite Admin accounts or other Team Leaders.',
      'Cannot change their own assigned district or access system-wide settings.',
    ],
  },
  {
    name: 'Workers / Staff',
    scope: 'Personally Assigned Tasks Only',
    signup: 'Admin or District Team Leader Invitation',
    icon: <Wrench className="h-5 w-5" />,
    tone: 'border-amber-200 bg-amber-50/70 text-amber-800',
    responsibilities: [
      'View personally assigned tasks with location coordinates, instructions & complaint photo.',
      'Accept assigned tasks (or claim unassigned eligible tasks inside their district).',
      'Update task status from Claimed → In Progress as clean-up begins.',
      'Upload both before-cleaning and after-cleaning photographic evidence.',
      'Submit completed tasks for Human Verification and handle rework notes if requested.',
      'Review personal completed task history and notifications.',
    ],
    restrictions: [
      'Cannot access raw district complaint lists or city-wide administration.',
      'Cannot inspect or accept tasks assigned to other staff members.',
      'Cannot mark their own work as Verified or resolved.',
    ],
  },
];

const MATRIX = [
  ['Public registration', true, false, false, false],
  ['Submit waste complaint', true, false, false, false],
  ['View own complaints & resolution photos', true, false, false, false],
  ['View complaints across district', false, false, true, true],
  ['View complaints across all 7 districts', false, false, false, true],
  ['Approve / reject complaints', false, false, true, true],
  ['Escalate complaint to Admin', false, false, true, true],
  ['Create & assign cleaning tasks', false, false, true, true],
  ['Execute task & upload before/after photos', false, true, false, false],
  ['Verify task / mark complaint Resolved', false, false, true, true],
  ['Invite Staff (own district)', false, false, true, true],
  ['Invite Team Leaders (any district)', false, false, false, true],
  ['Manage roles, suspensions & system settings', false, false, false, true],
  ['Use AI Waste Scanner (advisory only)', true, true, true, true],
] as const;

export function HierarchyPage() {
  return (
    <PublicLayout>
      <PublicPageHero
        eyebrow="Governance & Permissions"
        title="NeatCity Role"
        highlight="Hierarchy."
        description="Every action in NeatCity follows strict server-enforced Role-Based Access Control (RBAC). Roles and districts are verified by FastAPI and Firebase Auth custom claims — never trusted from frontend inputs."
      >
        <Link to="/how-it-works" className="nc-btn-primary">
          See Workflow Steps <ArrowRight className="h-4 w-4" />
        </Link>
        <Link to="/register" className="nc-btn-outline">
          Register as Citizen
        </Link>
      </PublicPageHero>

      <section className="py-14">
        <div className="nc-container space-y-14">
          {/* Chain Diagram */}
          <div className="nc-card p-6 sm:p-8">
            <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">End-to-End Flow</div>
            <h2 className="mt-1 font-display text-2xl font-bold text-navy-900">
              Citizen → Admin → Team Leader → Workers/Staff → Human Verification → Resolved
            </h2>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {[
                'Citizen',
                'Admin',
                'Team Leader',
                'Workers / Staff',
                'Human Verification',
                'Resolved',
              ].map((stage, idx, arr) => (
                <div key={stage} className="flex items-center gap-3">
                  <div
                    className={`rounded-xl px-4 py-2.5 text-sm font-bold shadow-sm ${
                      idx === arr.length - 1
                        ? 'bg-emerald-600 text-white'
                        : idx === arr.length - 2
                          ? 'bg-navy-900 text-emerald-300'
                          : 'border border-slate-200 bg-slate-50 text-navy-900'
                    }`}
                  >
                    {stage}
                  </div>
                  {idx < arr.length - 1 && <ArrowRight className="h-4 w-4 text-slate-400" />}
                </div>
              ))}
            </div>
            <p className="mt-5 flex items-center gap-2 text-xs text-slate-600">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              Account creation hierarchy: anyone can register as a Citizen; operational accounts (Team Leader &amp; Staff) can only join through secure, expiring invitations issued by authorized leaders.
            </p>
          </div>

          {/* Role Detail Cards */}
          <div className="grid gap-6 lg:grid-cols-2">
            {ROLES.map((r) => (
              <article key={r.name} className="nc-card flex flex-col p-7">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className={`flex h-11 w-11 items-center justify-center rounded-xl border ${r.tone}`}>
                      {r.icon}
                    </span>
                    <div>
                      <h3 className="font-display text-xl font-bold text-navy-900">{r.name}</h3>
                      <span className="text-xs font-semibold text-slate-500">{r.scope}</span>
                    </div>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-700">
                    {r.signup}
                  </span>
                </div>

                <div className="mt-5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Responsibilities &amp; Permissions
                  </div>
                  <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
                    {r.responsibilities.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700">Enforced Restrictions</div>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                    {r.restrictions.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>

          {/* Permission Matrix Table */}
          <div className="nc-card overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-5">
              <div className="flex items-center gap-2 text-emerald-700">
                <ClipboardCheck className="h-4 w-4" />
                <span className="text-[11px] font-bold uppercase tracking-widest">Server-Enforced Matrix</span>
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-navy-900">API Authorization Matrix</h2>
              <p className="mt-1 text-xs text-slate-500">
                Security is enforced on backend endpoints, never solely by hiding frontend UI buttons.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-6 py-3.5">Capability</th>
                    <th className="px-4 py-3.5 text-center">Citizen</th>
                    <th className="px-4 py-3.5 text-center">Staff</th>
                    <th className="px-4 py-3.5 text-center">Team Leader</th>
                    <th className="px-4 py-3.5 text-center">Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {MATRIX.map(([label, cit, stf, tl, adm]) => (
                    <tr key={label} className="hover:bg-slate-50/60">
                      <td className="px-6 py-3 font-medium text-slate-800">{label}</td>
                      {[cit, stf, tl, adm].map((ok, i) => (
                        <td key={i} className="px-4 py-3 text-center">
                          {ok ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          ) : (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                              <X className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <PublicCtaBand />
    </PublicLayout>
  );
}
