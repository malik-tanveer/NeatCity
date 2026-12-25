import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FilePlus2,
  MapPin,
  ScanSearch,
  Wrench,
} from 'lucide-react';
import { apiService, type ApiUser } from '../../lib/api';
import { EmptyState, LoadingState, MetricCard, PageHeader, StatusBadge } from '../../components/ui';
import { formatRelativeTime } from '../../lib/domain';

export function CitizenDashboard({ user }: { user: ApiUser }) {
  const complaintsQ = useQuery({
    queryKey: ['complaints', user.uid, 'citizen-mine'],
    queryFn: () => apiService.complaints({ limit: 50 }),
  });
  const notifsQ = useQuery({
    queryKey: ['notifications', user.uid],
    queryFn: () => apiService.notifications(),
  });

  const complaints = complaintsQ.data?.data || [];
  const notifs = notifsQ.data || [];

  const underReview = complaints.filter((c) => ['submitted', 'under_review', 'more_information_required'].includes(c.status));
  const activeWork = complaints.filter((c) => ['approved', 'in_progress', 'escalated'].includes(c.status));
  const resolved = complaints.filter((c) => c.status === 'resolved');

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Citizen Workspace · ${user.district || 'Karachi'}`}
        title={`Hello, ${user.name.split(' ')[0]}`}
        description="Submit waste complaints with photo and location, track every stage, and inspect verified clean-up evidence when resolved."
        action={
          <>
            <Link to="/app/citizen/detection" className="nc-btn-outline">
              <ScanSearch className="h-4 w-4" /> AI Recycling Check
            </Link>
            <Link to="/app/citizen/complaints/new" className="nc-btn-primary">
              <FilePlus2 className="h-4 w-4" /> Report Waste Issue
            </Link>
          </>
        }
      />

      {/* Personal KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="My Total Reports"
          value={complaintsQ.isLoading ? '…' : complaints.length}
          hint="Submitted from your account"
          icon={<ClipboardList className="h-5 w-5" />}
          tone="civic"
        />
        <MetricCard
          label="Awaiting / Review"
          value={complaintsQ.isLoading ? '…' : underReview.length}
          hint="Being checked by reviewers"
          icon={<Clock3 className="h-5 w-5" />}
          tone="amber"
        />
        <MetricCard
          label="In Progress"
          value={complaintsQ.isLoading ? '…' : activeWork.length}
          hint="Approved or cleaning underway"
          icon={<Wrench className="h-5 w-5" />}
          tone="navy"
        />
        <MetricCard
          label="Resolved"
          value={complaintsQ.isLoading ? '…' : resolved.length}
          hint="Verified with photo evidence"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      {/* Main Split */}
      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <section className="nc-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="font-display text-base font-bold text-navy-900">My Recent Complaints</h2>
              <p className="text-xs text-slate-500">Private to your account — click any report to view status &amp; proof.</p>
            </div>
            <Link to="/app/citizen/complaints" className="text-xs font-semibold text-emerald-700 hover:underline">
              View all →
            </Link>
          </div>
          {complaintsQ.isLoading ? (
            <LoadingState label="Loading your reports…" />
          ) : complaints.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<FilePlus2 className="h-5 w-5" />}
                title="You haven’t submitted a report yet"
                description="Spotted garbage piling up near your street, school, or park? Submit a photo and location to get started."
                action={
                  <Link to="/app/citizen/complaints/new" className="nc-btn-primary py-2 text-xs">
                    Submit First Complaint <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {complaints.slice(0, 6).map((c) => (
                <Link
                  key={c.id}
                  to={`/app/citizen/complaints/${c.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 transition hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-navy-900">{c.title}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" /> {c.area}
                      </span>
                      <span>· {c.category}</span>
                      <span>· {formatRelativeTime(c.created_at)}</span>
                    </div>
                  </div>
                  <StatusBadge value={c.status} />
                </Link>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-4">
          <section className="nc-card p-6">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-emerald-600" />
                <h2 className="font-display text-base font-bold text-navy-900">Recent Updates</h2>
              </div>
              <Link to="/app/citizen/notifications" className="text-xs font-semibold text-civic-700 hover:underline">
                See all
              </Link>
            </div>
            {notifsQ.isLoading ? (
              <LoadingState label="Loading updates…" />
            ) : notifs.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No notifications yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {notifs.slice(0, 4).map((n) => (
                  <li key={n.id} className={`rounded-xl p-3 text-xs ${n.read ? 'bg-slate-50' : 'bg-emerald-50/70 ring-1 ring-emerald-200/60'}`}>
                    <div className="font-semibold text-navy-900">{n.title}</div>
                    <div className="mt-0.5 text-slate-600">{n.body}</div>
                    <div className="mt-1 text-[10px] text-slate-400">{formatRelativeTime(n.created_at)}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <Link to="/app/citizen/map" className="nc-card flex items-center justify-between p-5 transition hover:border-emerald-300">
            <div>
              <div className="font-display text-sm font-bold text-navy-900">Public Karachi Map</div>
              <div className="text-xs text-slate-500">Explore anonymized report zones</div>
            </div>
            <ArrowRight className="h-4 w-4 text-emerald-600" />
          </Link>
        </div>
      </div>
    </div>
  );
}
