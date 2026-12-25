import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Mail,
  ScanSearch,
  ScrollText,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { apiService, type ApiUser, type WasteAnalysis } from '../../lib/api';
import { useAuth } from '../../auth/AuthProvider';
import {
  Avatar,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  StatusBadge,
  SuccessBanner,
} from '../../components/ui';
import { DISTRICT_DETAILS, KARACHI_DISTRICTS, ROLE_TO_DISPLAY, extractApiError, formatDateTime, formatRelativeTime } from '../../lib/domain';

export function NotificationsPage({ user, onNotify }: { user: ApiUser; onNotify: (msg: string) => void }) {
  const qc = useQueryClient();
  const [unreadOnly, setUnreadOnly] = useState(false);

  const query = useQuery({
    queryKey: ['notifications', user.uid, unreadOnly],
    queryFn: () => apiService.notifications(unreadOnly),
  });

  const rows = query.data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Updates & Alerts"
        title="Notifications"
        description="Stay informed on complaint reviews, assignments, rework requests, escalations, and resolved issues."
        action={
          <button
            type="button"
            className="nc-btn-outline"
            onClick={async () => {
              await apiService.markAllNotificationsRead();
              await qc.invalidateQueries({ queryKey: ['notifications'] });
              onNotify('All notifications marked as read.');
            }}
          >
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        }
      />

      <div className="nc-card overflow-hidden">
        <div className="flex gap-2 border-b border-slate-100 p-4">
          <button
            type="button"
            onClick={() => setUnreadOnly(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${!unreadOnly ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600'}`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setUnreadOnly(true)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${unreadOnly ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600'}`}
          >
            Unread Only
          </button>
        </div>

        {query.isLoading ? (
          <LoadingState label="Loading notifications…" />
        ) : rows.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={<Bell className="h-5 w-5" />} title="All caught up" description="No notifications in this view." />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {rows.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={async () => {
                  if (!n.read) {
                    await apiService.markNotificationRead(n.id);
                    await qc.invalidateQueries({ queryKey: ['notifications'] });
                  }
                }}
                className={`flex w-full items-start justify-between gap-4 px-6 py-4 text-left transition hover:bg-slate-50 ${
                  n.read ? '' : 'bg-emerald-50/40'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    {!n.read && <span className="h-2 w-2 rounded-full bg-emerald-500" />}
                    <span className="text-sm font-semibold text-navy-900">{n.title}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{n.body}</p>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">{formatRelativeTime(n.created_at)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ProfileSettingsPage({ user, onNotify }: { user: ApiUser; onNotify: (msg: string) => void }) {
  const auth = useAuth();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const initialDistrictKnown = KARACHI_DISTRICTS.includes((user.district || '') as (typeof KARACHI_DISTRICTS)[number]);
  const [districtChoice, setDistrictChoice] = useState(initialDistrictKnown ? user.district || 'Karachi East' : 'Other');
  const [otherDistrict, setOtherDistrict] = useState(initialDistrictKnown ? '' : user.district || '');
  const [areaChoice, setAreaChoice] = useState(() => {
    const allowed = DISTRICT_DETAILS.find((item) => item.name === user.district)?.areas || [];
    return allowed.includes(user.area || '') ? user.area || '' : 'Other';
  });
  const [otherArea, setOtherArea] = useState(() => {
    const allowed = DISTRICT_DETAILS.find((item) => item.name === user.district)?.areas || [];
    return allowed.includes(user.area || '') ? '' : user.area || '';
  });
  const [address, setAddress] = useState(user.address || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedDistrict = districtChoice === 'Other' ? otherDistrict.trim() : districtChoice;
    const resolvedArea = areaChoice === 'Other' ? otherArea.trim() : areaChoice;
    if (user.role === 'citizen' && resolvedDistrict.length < 2) {
      setErr('Enter a valid district.');
      return;
    }
    if (resolvedArea.length < 2) {
      setErr('Select or enter an area or locality.');
      return;
    }
    setBusy(true);
    setErr('');
    setOk('');
    try {
      const payload: Partial<ApiUser> = { name, phone, area: resolvedArea, address };
      if (user.role === 'citizen') payload.district = resolvedDistrict;
      await auth.updateAccount(payload);
      setOk('Profile changes saved.');
      onNotify('Profile updated.');
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account Settings"
        title="My Profile"
        description="Manage your contact details. Role and operational district assignments are strictly controlled by Admin governance."
      />

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <form onSubmit={handleSave} className="nc-card space-y-4 p-6 sm:p-7">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
            <Avatar name={user.name} size="lg" />
            <div>
              <div className="font-display text-lg font-bold text-navy-900">{user.name}</div>
              <div className="text-xs text-slate-500">{user.email}</div>
              {user.public_code && <div className="mt-1 text-[11px] font-semibold text-emerald-700">NeatCity code · {user.public_code}</div>}
            </div>
          </div>

          {err && <ErrorBanner message={err} />}
          {ok && <SuccessBanner message={ok} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="nc-label">Full Name</label>
              <input className="nc-input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <label className="nc-label">Phone</label>
              <input className="nc-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="nc-label">District</label>
              {user.role === 'citizen' ? (
                <>
                  <select className="nc-input" value={districtChoice} onChange={(e) => { setDistrictChoice(e.target.value); setAreaChoice(''); setOtherArea(''); }}>
                    {KARACHI_DISTRICTS.map((d) => <option key={d} value={d}>{d.replace('Karachi ', '')}</option>)}
                    <option value="Other">Other</option>
                  </select>
                  {districtChoice === 'Other' && <input className="nc-input mt-2" aria-label="Other district" value={otherDistrict} onChange={(e) => setOtherDistrict(e.target.value)} placeholder="Enter your district" required />}
                </>
              ) : (
                <input className="nc-input" value={user.district || 'City-wide access'} readOnly disabled />
              )}
            </div>
            <div>
              <label className="nc-label">Area / Block</label>
              {user.role === 'citizen' ? (
                <>
                  <select className="nc-input" value={areaChoice} onChange={(e) => setAreaChoice(e.target.value)}>
                    <option value="">Select an area</option>
                    {(DISTRICT_DETAILS.find((item) => item.name === districtChoice)?.areas || []).map((item) => <option key={item} value={item}>{item}</option>)}
                    <option value="Other">Other area</option>
                  </select>
                  {areaChoice === 'Other' && <input className="nc-input mt-2" aria-label="Other area" value={otherArea} onChange={(e) => setOtherArea(e.target.value)} placeholder="Enter your area or locality" required />}
                </>
              ) : <input className="nc-input" value={user.area || ''} readOnly disabled />}
            </div>
          </div>
          <div>
            <label className="nc-label">Address</label>
            <textarea className="nc-input" rows={2} value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <button type="submit" disabled={busy} className="nc-btn-primary">
            {busy ? 'Saving…' : 'Save Profile Changes'}
          </button>
        </form>

        <aside className="nc-card h-fit space-y-4 p-6">
          <div className="flex items-center gap-2 text-emerald-700">
            <ShieldCheck className="h-5 w-5" />
            <h2 className="font-display text-base font-bold text-navy-900">Access Summary</h2>
          </div>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Assigned Role</span>
              <strong className="text-navy-900">{ROLE_TO_DISPLAY[user.role]}</strong>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">District Scope</span>
              <strong className="text-navy-900">{user.role === 'admin' ? 'All 7 Districts' : user.district || 'Karachi'}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Email Verified</span>
              <StatusBadge value={user.email_verified ? 'active' : 'pending'} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function AuditInboxPage({ user }: { user: ApiUser }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'audit' | 'contact'>('audit');
  const [statusError, setStatusError] = useState('');

  const auditQ = useQuery({
    queryKey: ['audit', user.uid, 'full'],
    queryFn: () => apiService.auditLogs(undefined, 100),
    enabled: user.role === 'admin',
  });
  const contactQ = useQuery({
    queryKey: ['contact-messages'],
    queryFn: () => apiService.contactMessages(),
    enabled: user.role === 'admin' && tab === 'contact',
  });

  if (user.role !== 'admin') return <ErrorBanner message="Admin access required." />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance & Oversight"
        title="Audit Logs & Contact Inbox"
        description="Inspect platform security events and public inquiries submitted through the NeatCity website."
      />
      {statusError && <ErrorBanner message={statusError} />}

      <div className="flex gap-2">
        <button
          onClick={() => setTab('audit')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${tab === 'audit' ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}
        >
          <ScrollText className="h-4 w-4" /> Audit Trail
        </button>
        <button
          onClick={() => setTab('contact')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${tab === 'contact' ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}
        >
          <Mail className="h-4 w-4" /> Contact Inbox
        </button>
      </div>

      {tab === 'audit' ? (
        <div className="nc-card overflow-hidden">
          {auditQ.isLoading ? (
            <LoadingState label="Loading audit trail…" />
          ) : (auditQ.data || []).length === 0 ? (
            <div className="p-6"><EmptyState icon={<ScrollText className="h-5 w-5" />} title="No audit logs yet" description="Actions across complaints, tasks, and users will be recorded here." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Action</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">District</th>
                    <th className="px-4 py-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(auditQ.data || []).map((log) => (
                    <tr key={log.id}>
                      <td className="px-5 py-3 font-semibold text-navy-900">{log.action}</td>
                      <td className="px-4 py-3 text-slate-600">{log.actor_name || log.actor_uid} ({log.actor_role})</td>
                      <td className="px-4 py-3 text-slate-600">{log.district || '—'}</td>
                      <td className="px-4 py-3 text-slate-500">{formatDateTime(log.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {contactQ.isLoading ? (
            <LoadingState label="Loading contact messages…" />
          ) : (contactQ.data || []).length === 0 ? (
            <EmptyState icon={<Mail className="h-5 w-5" />} title="No contact inquiries yet" description="Public contact form submissions will appear here." />
          ) : (
            (contactQ.data || []).map((m) => (
              <div key={m.id} className="nc-card space-y-2 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-bold text-navy-900">{m.subject}</div>
                    <div className="text-xs text-slate-500">
                      {m.name} ({m.email}) · {m.category} · {formatDateTime(m.created_at)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge value={m.status} />
                    <label className="sr-only" htmlFor={`contact-status-${m.id}`}>Update inquiry status</label>
                    <select
                      id={`contact-status-${m.id}`}
                      className="nc-input min-w-36 py-1 text-xs"
                      value={m.status === 'reviewed' ? 'under_review' : m.status === 'resolved' ? 'closed' : m.status}
                      onChange={async (event) => {
                        const next = event.target.value as 'new' | 'under_review' | 'responded' | 'closed';
                        try {
                          setStatusError('');
                          await apiService.updateContactStatus(m.id, next);
                          await qc.invalidateQueries({ queryKey: ['contact-messages'] });
                        } catch (error) {
                          setStatusError(extractApiError(error));
                        }
                      }}
                    >
                      <option value="new">New</option>
                      <option value="under_review">Under Review</option>
                      <option value="responded">Responded</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>
                <p className="text-sm text-slate-600">{m.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function AdminSystemSettingsPage({ user, onNotify }: { user: ApiUser; onNotify: (msg: string) => void }) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['system-settings'],
    queryFn: () => apiService.systemSettings(),
    enabled: user.role === 'admin',
  });

  const [allowReg, setAllowReg] = useState(true);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [expiryDays, setExpiryDays] = useState(7);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (query.data) {
      setAllowReg(query.data.allow_citizen_registration);
      setAiEnabled(query.data.ai_assistance_enabled);
      setExpiryDays(query.data.invitation_expiry_days);
      setNotice(query.data.maintenance_notice || '');
    }
  }, [query.data]);

  if (user.role !== 'admin') return <ErrorBanner message="Admin access required." />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Platform Governance"
        title="System Settings"
        description="Global configuration stored in Firestore (system_settings/global)."
      />
      <div className="nc-card max-w-2xl space-y-5 p-6">
        {query.isLoading ? (
          <LoadingState label="Loading system settings…" />
        ) : (
          <>
            <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
              <div>
                <div className="text-sm font-bold text-navy-900">Allow Public Citizen Registration</div>
                <div className="text-xs text-slate-500">Controls whether new citizens can self-register (operational roles always require invitations).</div>
              </div>
              <input type="checkbox" checked={allowReg} onChange={(e) => setAllowReg(e.target.checked)} className="h-4 w-4 accent-emerald-600" />
            </label>
            <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
              <div>
                <div className="text-sm font-bold text-navy-900">Enable AI Waste Assistance</div>
                <div className="text-xs text-slate-500">Shows optional Gemini scanning suggestions (never auto-verifies tasks).</div>
              </div>
              <input type="checkbox" checked={aiEnabled} onChange={(e) => setAiEnabled(e.target.checked)} className="h-4 w-4 accent-emerald-600" />
            </label>
            <div>
              <label className="nc-label">Invitation Expiry (Days, 1–30)</label>
              <input className="nc-input w-36" type="number" min={1} max={30} value={expiryDays} onChange={(e) => setExpiryDays(Number(e.target.value))} />
            </div>
            <div>
              <label className="nc-label">Maintenance Notice (optional)</label>
              <textarea className="nc-input" rows={2} value={notice} onChange={(e) => setNotice(e.target.value)} placeholder="Optional banner message" />
            </div>
            <button
              disabled={busy}
              className="nc-btn-primary"
              onClick={async () => {
                setBusy(true);
                await apiService.updateSystemSettings({
                  allow_citizen_registration: allowReg,
                  ai_assistance_enabled: aiEnabled,
                  invitation_expiry_days: expiryDays,
                  maintenance_notice: notice,
                });
                await qc.invalidateQueries({ queryKey: ['system-settings'] });
                setBusy(false);
                onNotify('System settings saved.');
              }}
            >
              {busy ? 'Saving…' : 'Save System Settings'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function WasteDetectionPage({ user }: { user: ApiUser }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState<WasteAnalysis | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const statusQ = useQuery({
    queryKey: ['ai-status', user.uid],
    queryFn: () => apiService.aiStatus(),
    staleTime: 15_000,
  });

  useEffect(() => {
    if (!file) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const statusLabel = (() => {
    const s = statusQ.data;
    if (!s) return { text: 'Checking AI adapter…', tone: 'bg-slate-100 text-slate-600' };
    if (s.status === 'configured_unverified' && s.key_configured) {
      return { text: `Adapter reachable · provider unverified · ${s.model || 'Gemini'}`, tone: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200' };
    }
    if (s.status === 'key_missing') {
      return { text: 'GEMINI_API_KEY Missing', tone: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200' };
    }
    if (s.status === 'unreachable') {
      return { text: 'AI Adapter Unreachable', tone: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' };
    }
    return { text: 'AI Not Configured', tone: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' };
  })();

  const analyze = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const data = await apiService.analyzeWasteImage(file);
      setResult(data);
    } catch (e) {
      setError(extractApiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI-Assisted Tool · Human Review Required"
        title="Waste & Recycling Scanner"
        description="Upload a photo to test Gemini-powered waste classification, confidence scores, and recycling guidance. Results are strictly advisory and never human-verified."
        action={
          <span className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ${statusLabel.tone}`}>
            <span className="h-2 w-2 rounded-full bg-current" />
            {statusLabel.text}
          </span>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="nc-card space-y-4 p-6">
          <h2 className="font-display text-base font-bold text-navy-900">Upload Waste Photograph</h2>
          {preview ? (
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              <img src={preview} alt="Waste preview" className="max-h-72 w-full object-contain" />
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setResult(null);
                  setError('');
                }}
                className="absolute right-3 top-3 rounded-lg bg-white p-2 text-rose-600 shadow hover:bg-rose-50"
                aria-label="Remove image"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="flex h-60 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center transition hover:border-emerald-500">
              <ImagePlus className="h-8 w-8 text-slate-400" />
              <span className="mt-2 text-sm font-semibold text-navy-900">Select JPEG, PNG, or WebP (max 4 MB)</span>
              <span className="mt-1 text-xs text-slate-500">Analyzed in memory · not stored permanently by this tool</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  setError('');
                  setResult(null);
                  const next = e.target.files?.[0] || null;
                  if (next && next.size > 4 * 1024 * 1024) {
                    setError('Image must be 4 MB or smaller.');
                    return;
                  }
                  setFile(next);
                }}
              />
            </label>
          )}

          {error && <ErrorBanner message={error} />}

          <button type="button" disabled={!file || busy} onClick={analyze} className="nc-btn-primary w-full py-3">
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Analyzing via Gemini Adapter…
              </>
            ) : (
              <>
                <ScanSearch className="h-4 w-4" /> Run Waste Detection
              </>
            )}
          </button>
        </section>

        <section className="nc-card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-900">Classification Output</h2>
            {result?.model_version && (
              <span className="text-[11px] font-medium text-slate-500">Model: {result.model_version}</span>
            )}
          </div>

          {busy ? (
            <LoadingState label="Waiting for Gemini model response…" />
          ) : !result ? (
            <EmptyState
              icon={<ScanSearch className="h-5 w-5" />}
              title="No analysis yet"
              description="Upload an image and click Run Waste Detection to view real model predictions."
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  <strong>AI-Assisted Prediction · Not Human-Verified.</strong> Use this output only as guidance;
                  official approval and recycling acceptance require human verification.
                </span>
              </div>

              <div className="rounded-xl bg-emerald-50/70 p-4 ring-1 ring-emerald-200">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4" />
                  {result.image_status === 'waste_detected' ? 'Waste Detected' : 'No Recognizable Waste Detected'}
                </div>
                <p className="mt-1 text-xs text-slate-700">{result.summary}</p>
              </div>

              <div className="space-y-3">
                {result.items.map((item, idx) => (
                  <article key={`${item.waste_name}-${idx}`} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                          Item {String(idx + 1).padStart(2, '0')}
                        </span>
                        <h3 className="font-display text-sm font-bold text-navy-900">{item.waste_name}</h3>
                      </div>
                      <StatusBadge
                        value={
                          item.recycling_classification === 'Recyclable'
                            ? 'resolved'
                            : item.recycling_classification === 'Non-Recyclable'
                              ? 'rejected'
                              : 'under_review'
                        }
                      />
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <div><span className="text-slate-400">Class</span><div className="font-semibold text-slate-800">{item.recycling_classification}</div></div>
                      <div><span className="text-slate-400">Material</span><div className="font-semibold text-slate-800">{item.material_type}</div></div>
                      <div><span className="text-slate-400">Condition</span><div className="font-semibold text-slate-800">{item.condition}</div></div>
                      <div><span className="text-slate-400">Confidence</span><div className="font-semibold text-emerald-700">{Math.round(item.confidence * 100)}%</div></div>
                    </div>
                    <p className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">{item.disposal_guidance}</p>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
