import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  ScanSearch,
  Wrench,
} from 'lucide-react';
import { apiService, type ApiUser } from '../../lib/api';
import { EmptyState, LoadingState, MetricCard, PageHeader, PriorityBadge, StatusBadge } from '../../components/ui';
import { formatDateTime } from '../../lib/domain';

export function StaffDashboard({ user }: { user: ApiUser }) {
  const tasksQ = useQuery({
    queryKey: ['tasks', user.uid, 'staff-mine'],
    queryFn: () => apiService.tasks({ limit: 50 }),
  });

  const tasks = tasksQ.data?.data || [];
  const active = tasks.filter((t) => ['assigned', 'claimed', 'in_progress'].includes(t.status));
  const rework = tasks.filter((t) => t.status === 'rework_required');
  const awaitingVerify = tasks.filter((t) => t.status === 'verification_pending');
  const verified = tasks.filter((t) => t.status === 'verified');

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Field Operations · ${user.district || 'Assigned District'}`}
        title={`Welcome, ${user.name.split(' ')[0]}`}
        description="Your personally assigned cleaning tasks, evidence uploads, and verification status. You only see tasks assigned to your account."
        action={
          <>
            <Link to="/app/staff/detection" className="nc-btn-outline">
              <ScanSearch className="h-4 w-4" /> AI Waste Scanner
            </Link>
            <Link to="/app/staff/tasks" className="nc-btn-primary">
              Open My Tasks <ArrowRight className="h-4 w-4" />
            </Link>
          </>
        }
      />

      {/* Staff KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Active Assignments"
          value={tasksQ.isLoading ? '…' : active.length}
          hint="Assigned, claimed, or in progress"
          icon={<Wrench className="h-5 w-5" />}
          tone="civic"
        />
        <MetricCard
          label="Rework Requested"
          value={tasksQ.isLoading ? '…' : rework.length}
          hint="Needs additional evidence or cleaning"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="rose"
        />
        <MetricCard
          label="Pending Review"
          value={tasksQ.isLoading ? '…' : awaitingVerify.length}
          hint="Submitted for human verification"
          icon={<ClipboardCheck className="h-5 w-5" />}
          tone="amber"
        />
        <MetricCard
          label="Verified Completed"
          value={tasksQ.isLoading ? '…' : verified.length}
          hint="Approved by reviewer"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      {/* Rework alert */}
      {rework.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <div className="text-sm font-bold text-rose-900">
                {rework.length} task{rework.length > 1 ? 's' : ''} returned for rework
              </div>
              <div className="text-xs text-rose-700">
                {rework[0].rework_note || 'Review leader feedback and upload updated completion evidence.'}
              </div>
            </div>
          </div>
          <Link to="/app/staff/tasks" className="nc-btn-navy shrink-0 py-2 text-xs">
            View Rework Notes
          </Link>
        </div>
      )}

      {/* Personal Task List */}
      <section className="nc-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-navy-900">My Assigned Tasks</h2>
            <p className="text-xs text-slate-500">Accept tasks, upload before/after photos, and submit for verification.</p>
          </div>
          <Link to="/app/staff/tasks" className="text-xs font-semibold text-emerald-700 hover:underline">
            Manage all →
          </Link>
        </div>
        {tasksQ.isLoading ? (
          <LoadingState label="Loading your tasks…" />
        ) : tasks.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<ClipboardCheck className="h-5 w-5" />}
              title="No tasks assigned yet"
              description="When your district Team Leader or Admin assigns work to you, it will appear here immediately."
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {tasks.slice(0, 6).map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 hover:bg-slate-50/70">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-navy-900">{t.title}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600" /> {t.area}
                    </span>
                    <span>Due: {formatDateTime(t.due_at)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge value={t.priority} />
                  <StatusBadge value={t.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600">
        <strong className="text-navy-900">Accountability Reminder:</strong> Staff accounts can mark a task as{' '}
        <em>Verification Pending</em> after uploading both before and after photos, but cannot verify or close their own work.
      </div>
    </div>
  );
}
