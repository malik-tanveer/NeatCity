import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  MailPlus,
  ScrollText,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiService, type ApiUser } from '../../lib/api';
import { EmptyState, LoadingState, MetricCard, PageHeader, PriorityBadge, StatusBadge } from '../../components/ui';
import { KARACHI_DISTRICTS, formatRelativeTime } from '../../lib/domain';

export function AdminDashboard({ user, district }: { user: ApiUser; district: string }) {
  const scopeDistrict = district === 'All districts' ? undefined : district;

  const analyticsQ = useQuery({
    queryKey: ['analytics', user.uid, scopeDistrict],
    queryFn: () => apiService.analytics(scopeDistrict),
  });
  const complaintsQ = useQuery({
    queryKey: ['complaints', user.uid, scopeDistrict, 'recent'],
    queryFn: () => apiService.complaints({ district: scopeDistrict, limit: 8 }),
  });
  const auditQ = useQuery({
    queryKey: ['audit', user.uid, scopeDistrict],
    queryFn: () => apiService.auditLogs(scopeDistrict, 6),
  });
  const invitesQ = useQuery({
    queryKey: ['invitations', user.uid, 'pending'],
    queryFn: () => apiService.invitations({ state: 'pending' }),
  });

  const stats = analyticsQ.data;
  const complaints = complaintsQ.data?.data || [];
  const audits = auditQ.data || [];
  const pendingInvites = invitesQ.data?.length || 0;

  const districtChartData = KARACHI_DISTRICTS.map((d) => ({
    name: d.replace('Karachi ', ''),
    count: stats?.by_district?.[d] || 0,
  }));

  const statusChartData = [
    { name: 'Submitted', value: stats?.complaints?.submitted || 0, fill: '#0284c7' },
    { name: 'Review', value: stats?.complaints?.under_review || 0, fill: '#d97706' },
    { name: 'Approved', value: stats?.complaints?.approved || 0, fill: '#0d9488' },
    { name: 'In Progress', value: stats?.complaints?.in_progress || 0, fill: '#2563eb' },
    { name: 'Escalated', value: stats?.escalated_total || 0, fill: '#e11d48' },
    { name: 'Resolved', value: stats?.resolved_total || 0, fill: '#059669' },
  ];

  const escalatedComplaints = complaints.filter((c) => c.escalated || c.status === 'escalated');

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="City-Level Administration · All 7 Districts"
        title={`City Operations Control`}
        description={
          scopeDistrict
            ? `Filtered to ${scopeDistrict}. Clear the topbar district filter to see all seven Karachi districts.`
            : 'Real-time overview of complaints, tasks, escalations, invitations, and audit activity across Karachi.'
        }
        action={
          <>
            <Link to="/app/admin/invitations" className="nc-btn-outline">
              <MailPlus className="h-4 w-4" /> Invite Leader / Staff
            </Link>
            <Link to="/app/admin/complaints" className="nc-btn-primary">
              Review Queue <ArrowRight className="h-4 w-4" />
            </Link>
          </>
        }
      />

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total Complaints"
          value={analyticsQ.isLoading ? '…' : stats?.complaint_total ?? 0}
          hint={scopeDistrict || 'Across all 7 districts'}
          icon={<ClipboardList className="h-5 w-5" />}
          tone="civic"
        />
        <MetricCard
          label="Escalated Cases"
          value={analyticsQ.isLoading ? '…' : stats?.escalated_total ?? 0}
          hint="Flagged by Team Leaders"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="rose"
        />
        <MetricCard
          label="Active Tasks"
          value={
            analyticsQ.isLoading
              ? '…'
              : (stats?.tasks?.assigned || 0) +
                (stats?.tasks?.claimed || 0) +
                (stats?.tasks?.in_progress || 0)
          }
          hint={`${stats?.tasks?.verification_pending || 0} awaiting verification`}
          icon={<Wrench className="h-5 w-5" />}
          tone="amber"
        />
        <MetricCard
          label="Resolved & Verified"
          value={analyticsQ.isLoading ? '…' : stats?.resolved_total ?? 0}
          hint={`${pendingInvites} pending account invite(s)`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      {/* Escalation Alert Banner */}
      {escalatedComplaints.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <div className="text-sm font-bold text-rose-900">
                {escalatedComplaints.length} escalated complaint{escalatedComplaints.length > 1 ? 's' : ''} require admin attention
              </div>
              <div className="text-xs text-rose-700">
                {escalatedComplaints[0].title} · {escalatedComplaints[0].district}
              </div>
            </div>
          </div>
          <Link to={`/app/admin/complaints/${escalatedComplaints[0].id}`} className="nc-btn-navy shrink-0 py-2 text-xs">
            Inspect Escalation
          </Link>
        </div>
      )}

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="nc-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-navy-900">Complaints by Karachi District</h2>
              <p className="text-xs text-slate-500">Live Firestore totals across all 7 zones</p>
            </div>
            <Link to="/app/admin/analytics" className="text-xs font-semibold text-emerald-700 hover:underline">
              Full Analytics →
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Bar dataKey="count" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="nc-card p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-navy-900">Complaint Lifecycle Distribution</h2>
            <p className="text-xs text-slate-500">Current counts by workflow stage</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={36}>
                  {statusChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Recent Complaints + Audit Log */}
      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <section className="nc-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="font-display text-base font-bold text-navy-900">Recent City Complaints</h2>
              <p className="text-xs text-slate-500">Latest submissions entering the review pipeline</p>
            </div>
            <Link to="/app/admin/complaints" className="text-xs font-semibold text-emerald-700 hover:underline">
              View all
            </Link>
          </div>
          {complaintsQ.isLoading ? (
            <LoadingState label="Loading complaints…" />
          ) : complaints.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<ClipboardList className="h-5 w-5" />}
                title="No complaints recorded yet"
                description="Citizen submissions will appear here automatically once submitted via the platform."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {complaints.slice(0, 6).map((c) => (
                <Link
                  key={c.id}
                  to={`/app/admin/complaints/${c.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 transition hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-navy-900">{c.title}</div>
                    <div className="text-xs text-slate-500">
                      {c.district} · {c.area} · {formatRelativeTime(c.created_at)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge value={c.priority} />
                    <StatusBadge value={c.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="nc-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-emerald-600" />
              <h2 className="font-display text-base font-bold text-navy-900">Recent Audit Log</h2>
            </div>
            <Link to="/app/admin/audit" className="text-xs font-semibold text-civic-700 hover:underline">
              All logs
            </Link>
          </div>
          {auditQ.isLoading ? (
            <LoadingState label="Loading logs…" />
          ) : audits.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">No audit events recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {audits.map((log) => (
                <li key={log.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                  <div className="font-semibold text-navy-900">{log.action.replace(/\./g, ' · ')}</div>
                  <div className="mt-0.5 text-slate-500">
                    {log.actor_name || log.actor_role} · {formatRelativeTime(log.created_at)}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
            <Link to="/app/admin/people" className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-200">
              <Users className="h-3.5 w-3.5" /> Users
            </Link>
            <Link to="/app/admin/system" className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-200">
              <ShieldCheck className="h-3.5 w-3.5" /> Settings
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
