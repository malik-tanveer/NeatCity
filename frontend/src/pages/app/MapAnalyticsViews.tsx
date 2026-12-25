import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, CheckCircle2, ClipboardList, MapPin, Wrench } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiService, type ApiUser } from '../../lib/api';
import { GoogleMapsPanel } from '../../components/GoogleMapsPanel';
import { ErrorBanner, LoadingState, MetricCard, PageHeader, StatusBadge } from '../../components/ui';
import { KARACHI_DISTRICTS, extractApiError } from '../../lib/domain';

export function MapPage({ user, selectedDistrict }: { user: ApiUser; selectedDistrict: string }) {
  const [statusFilter, setStatusFilter] = useState('');
  const scopeDistrict =
    user.role === 'admin'
      ? selectedDistrict === 'All districts'
        ? undefined
        : selectedDistrict
      : user.role === 'team_leader'
        ? user.district || undefined
        : undefined;

  const isPublic = user.role === 'citizen';

  const query = useQuery({
    queryKey: ['map-reports', isPublic, scopeDistrict, statusFilter],
    queryFn: async () => {
      if (isPublic) {
        const rows = await apiService.publicMap({
          district: scopeDistrict,
          status: statusFilter || undefined,
        });
        return rows.map((r) => ({
          id: r.id,
          title: r.title,
          area: `${r.district} · ${r.area}`,
          status: r.status,
          priority: r.priority,
          lat: r.latitude,
          lng: r.longitude,
        }));
      }
      const res = await apiService.complaints({
        district: scopeDistrict,
        status: statusFilter || undefined,
        limit: 100,
      });
      return res.data.map((r) => ({
        id: r.id,
        title: r.title,
        area: `${r.district} · ${r.area}`,
        status: r.status,
        priority: r.priority,
        lat: r.latitude,
        lng: r.longitude,
      }));
    },
  });

  const markers = query.data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isPublic ? 'Anonymized Public Map' : 'Operations Map'}
        title={isPublic ? 'Public Karachi Map' : 'Live Report Locations'}
        description={
          isPublic
            ? 'Shows rounded coordinates only — reporter identities, contact info, and photos are intentionally excluded.'
            : 'Map pins reflect authorized complaints returned from the NeatCity API.'
        }
        action={
          <select
            className="nc-input w-48"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter map markers by status"
          >
            <option value="">All statuses</option>
            {['submitted', 'under_review', 'approved', 'in_progress', 'resolved'].map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
            ))}
          </select>
        }
      />

      {query.isError && <ErrorBanner message={extractApiError(query.error)} />}

      <div className="grid gap-6 lg:grid-cols-[1.45fr_0.55fr]">
        <div className="nc-card p-4">
          <GoogleMapsPanel items={markers} height="h-[460px]" />
          <div className="mt-3 flex flex-wrap gap-4 px-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-rose-600" /> High priority</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Submitted / Review</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-sky-600" /> In Progress</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Resolved</span>
          </div>
        </div>

        <aside className="nc-card flex max-h-[540px] flex-col overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-display text-sm font-bold text-navy-900">Visible Reports ({markers.length})</h2>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {query.isLoading ? (
              <LoadingState label="Loading pins…" />
            ) : markers.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                <MapPin className="mx-auto mb-2 h-5 w-5 text-slate-300" />
                No reports match this filter.
              </div>
            ) : (
              markers.slice(0, 30).map((m) => (
                <div key={m.id} className="space-y-1.5 px-5 py-3 text-xs">
                  <div className="font-semibold text-navy-900">{m.title}</div>
                  <div className="text-slate-500">{m.area}</div>
                  <StatusBadge value={m.status} />
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function AnalyticsPage({ user, selectedDistrict }: { user: ApiUser; selectedDistrict: string }) {
  const scopeDistrict =
    user.role === 'admin'
      ? selectedDistrict === 'All districts'
        ? undefined
        : selectedDistrict
      : user.role === 'team_leader'
        ? user.district || undefined
        : undefined;

  const query = useQuery({
    queryKey: ['analytics', user.uid, scopeDistrict],
    queryFn: () => apiService.analytics(scopeDistrict),
  });

  const stats = query.data;
  const resolutionRate =
    stats && stats.complaint_total > 0
      ? `${Math.round((stats.resolved_total / stats.complaint_total) * 100)}%`
      : '—';

  const statusData = Object.entries(stats?.complaints || {}).map(([name, value], i) => ({
    name: name.replace(/_/g, ' '),
    value,
    fill: ['#0284c7', '#059669', '#d97706', '#2563eb', '#e11d48', '#0d9488'][i % 6],
  }));
  const categoryData = Object.entries(stats?.by_category || {}).map(([name, count]) => ({ name, count }));
  const districtData = KARACHI_DISTRICTS.map((d) => ({
    name: d.replace('Karachi ', ''),
    count: stats?.by_district?.[d] || 0,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Live API Analytics"
        title="Operational Analytics"
        description="Real-time aggregations computed directly from Firestore records within your authorized scope. No synthetic metrics are shown."
      />

      {query.isLoading ? (
        <LoadingState label="Computing analytics…" />
      ) : query.isError ? (
        <ErrorBanner message={extractApiError(query.error)} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              label="Complaints in Scope"
              value={stats?.complaint_total ?? 0}
              hint={scopeDistrict || 'Authorized area'}
              icon={<ClipboardList className="h-5 w-5" />}
              tone="civic"
            />
            <MetricCard
              label="Resolved"
              value={stats?.resolved_total ?? 0}
              hint="Verified completions"
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="emerald"
            />
            <MetricCard
              label="Resolution Rate"
              value={resolutionRate}
              hint={stats?.complaint_total ? 'Resolved / total complaints' : 'No data yet'}
              icon={<BarChart3 className="h-5 w-5" />}
              tone="navy"
            />
            <MetricCard
              label="Total Tasks"
              value={stats?.task_total ?? 0}
              hint="Across authorized scope"
              icon={<Wrench className="h-5 w-5" />}
              tone="amber"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="nc-card p-6">
              <h2 className="font-display text-base font-bold text-navy-900">Complaints by Status</h2>
              {statusData.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">No complaints recorded in this scope yet.</p>
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={38}>
                        {statusData.map((s) => (
                          <Cell key={s.name} fill={s.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="nc-card p-6">
              <h2 className="font-display text-base font-bold text-navy-900">Complaints by Waste Category</h2>
              {categoryData.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">No category breakdown available yet.</p>
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0284c7" radius={[6, 6, 0, 0]} maxBarSize={38} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          {user.role === 'admin' && (
            <section className="nc-card p-6">
              <h2 className="font-display text-base font-bold text-navy-900">District Volume Comparison (Karachi)</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={districtData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
