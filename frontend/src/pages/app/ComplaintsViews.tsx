import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  Loader2,
  MapPin,
  ScanSearch,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Upload,
} from 'lucide-react';
import { apiService, type ApiUser, type WasteAnalysis } from '../../lib/api';
import { GoogleMapsPanel, GpsLocateButton, PlacesSearchInput } from '../../components/GoogleMapsPanel';
import {
  EmptyState,
  ErrorBanner,
  EvidenceImage,
  LoadingState,
  Modal,
  PageHeader,
  PriorityBadge,
  StatusBadge,
  SuccessBanner,
} from '../../components/ui';
import {
  KARACHI_DISTRICTS,
  ROLE_TO_SLUG,
  WASTE_CATEGORIES,
  extractApiError,
  formatDateTime,
  formatRelativeTime,
} from '../../lib/domain';

export function ComplaintsListPage({
  user,
  selectedDistrict,
}: {
  user: ApiUser;
  selectedDistrict: string;
}) {
  const base = `/app/${ROLE_TO_SLUG[user.role]}`;
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const scopeDistrict =
    user.role === 'admin'
      ? selectedDistrict === 'All districts'
        ? undefined
        : selectedDistrict
      : user.role === 'team_leader'
        ? user.district || undefined
        : undefined;

  const query = useQuery({
    queryKey: ['complaints', user.uid, scopeDistrict, statusFilter],
    queryFn: () =>
      apiService.complaints({
        district: scopeDistrict,
        status: statusFilter || undefined,
        limit: 50,
      }),
  });

  const rows = (query.data?.data || []).filter((c) =>
    `${c.id} ${c.title} ${c.area} ${c.category} ${c.district}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={user.role === 'citizen' ? 'My Reports' : 'Complaint Management'}
        title={user.role === 'citizen' ? 'My Complaints' : 'Complaints Queue'}
        description={
          user.role === 'citizen'
            ? 'Track every waste report submitted from your account and inspect resolution proof.'
            : user.role === 'team_leader'
              ? `Complaints inside your assigned district (${user.district}).`
              : 'Review incoming waste complaints across Karachi.'
        }
        action={
          (user.role === 'citizen' || user.role === 'admin') && (
            <Link to={`${base}/complaints/new`} className="nc-btn-primary">
              <FilePlus2 className="h-4 w-4" /> {user.role === 'admin' ? 'Create Complaint' : 'New Complaint'}
            </Link>
          )
        }
      />

      <div className="nc-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="nc-input pl-9"
              placeholder="Search title, area, category…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="nc-input sm:w-52"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {[
              'submitted',
              'under_review',
              'more_information_required',
              'escalated',
              'approved',
              'in_progress',
              'resolved',
              'rejected',
              'closed',
            ].map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </option>
            ))}
          </select>
        </div>

        {query.isLoading ? (
          <LoadingState label="Loading complaints…" />
        ) : query.isError ? (
          <div className="p-6">
            <ErrorBanner message={extractApiError(query.error)} />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<ClipboardList className="h-5 w-5" />}
              title="No matching complaints"
              description="Adjust your filters or check back when new complaints are submitted."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Complaint</th>
                  <th className="px-4 py-3">District / Area</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((c) => (
                  <tr key={c.id} className="transition hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <Link to={`${base}/complaints/${c.id}`} className="font-semibold text-navy-900 hover:text-emerald-700">
                        {c.title}
                      </Link>
                      <div className="text-xs text-slate-500">{c.category}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-medium text-slate-800">{c.district}</div>
                      <div className="text-xs text-slate-500">{c.area}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <PriorityBadge value={c.priority} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge value={c.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">{formatRelativeTime(c.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function ComplaintFormPage({ user, onNotify }: { user: ApiUser; onNotify: (msg: string) => void }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const base = `/app/${ROLE_TO_SLUG[user.role]}`;
  const isAdmin = user.role === 'admin';
  const photoRequired = user.role === 'citizen';

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(WASTE_CATEGORIES[0]);
  const [district, setDistrict] = useState<string>(user.district || 'Karachi East');
  const [area, setArea] = useState(user.area || '');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState<{ lat: number; lng: number }>({ lat: 24.901, lng: 67.074 });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [aiResult, setAiResult] = useState<WasteAnalysis | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (user.role !== 'citizen' && user.role !== 'admin') {
    return (
      <ErrorBanner message="Only Citizen or Admin accounts can submit waste complaints." />
    );
  }

  const runAiCheck = async () => {
    if (!file) return;
    setAiBusy(true);
    setAiError('');
    setAiResult(null);
    try {
      const res = await apiService.analyzeWasteImage(file);
      setAiResult(res);
    } catch (err) {
      setAiError(`${extractApiError(err)} You can still submit this photo for human review.`);
    } finally {
      setAiBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 5) return setError('Title must be at least 5 characters.');
    if (description.trim().length < 10) return setError('Description must be at least 10 characters.');
    if (area.trim().length < 2) return setError('Enter a street, block, or landmark.');
    if (photoRequired && !file) return setError('Upload a clear photograph of the waste issue.');

    setSubmitting(true);
    try {
      let imagePath: string | null = null;
      if (file) {
        const uploaded = await apiService.uploadImage(file, 'complaint', district);
        imagePath = uploaded.id;
      }
      const res = await apiService.createComplaint({
        title: title.trim(),
        description: description.trim(),
        category,
        district,
        area: area.trim(),
        latitude: location.lat,
        longitude: location.lng,
        image_path: imagePath,
        priority,
      });
      await qc.invalidateQueries({ queryKey: ['complaints'] });
      onNotify(isAdmin ? 'Complaint created successfully.' : 'Complaint submitted successfully for review.');
      navigate(`${base}/complaints/${res.data.id}`);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isAdmin ? 'Admin Operations' : 'Citizen Reporting'}
        title={isAdmin ? 'Create a Complaint' : 'Report a Waste Issue'}
        description={
          isAdmin
            ? 'Create an operational complaint for a district. Photo proof is optional for admin submissions.'
            : 'Attach a photo and location so your district team can review, assign, and verify the clean-up.'
        }
        action={
          <Link to={`${base}/complaints`} className="nc-btn-outline">
            <ArrowLeft className="h-4 w-4" /> Cancel
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <section className="nc-card space-y-5 p-6 sm:p-7">
          {error && <ErrorBanner message={error} />}

          <div>
            <label className="nc-label">Issue Title *</label>
            <input
              className="nc-input"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Overflowing waste near school gate"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="nc-label">Waste Category *</label>
              <select className="nc-input" value={category} onChange={(e) => setCategory(e.target.value)}>
                {WASTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="nc-label">District *</label>
              <select className="nc-input" value={district} onChange={(e) => setDistrict(e.target.value)}>
                {district && !KARACHI_DISTRICTS.includes(district as (typeof KARACHI_DISTRICTS)[number]) && <option value={district}>{district}</option>}
                {KARACHI_DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="nc-label">Priority</label>
              <select className="nc-input" value={priority} onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="nc-label">Street / Block / Landmark *</label>
            <input
              className="nc-input"
              required
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g. Gulshan-e-Iqbal Block 13-D, near park entrance"
            />
          </div>

          <div>
            <label className="nc-label">Description *</label>
            <textarea
              className="nc-input min-h-[110px]"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the waste pile, how long it has been there, and any nearby blockage."
            />
          </div>

          <div>
            <label className="nc-label">
              Photograph (JPEG / PNG / WebP · max 4 MB){photoRequired ? ' *' : ' · Optional'}
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center transition hover:border-emerald-500 hover:bg-emerald-50/30">
              {preview ? (
                <img src={preview} alt="Selected waste preview" className="max-h-56 rounded-xl object-contain" />
              ) : (
                <>
                  <Upload className="h-7 w-7 text-slate-400" />
                  <span className="mt-2 text-sm font-semibold text-navy-900">
                    {photoRequired ? 'Click to select a waste photo' : 'Optional — attach a photo if available'}
                  </span>
                  <span className="mt-0.5 text-xs text-slate-500">
                    {photoRequired
                      ? 'Clear daylight photos help reviewers triage faster'
                      : 'Admin can create complaints without photo proof'}
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const next = e.target.files?.[0] || null;
                  setAiResult(null);
                  setAiError('');
                  if (next && next.size > 4 * 1024 * 1024) {
                    setError('Image must be 4 MB or smaller.');
                    return;
                  }
                  setFile(next);
                }}
              />
            </label>
          </div>

          {/* Optional AI Check */}
          <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <Sparkles className="h-4 w-4 text-civic-600" />
                AI-Assisted Waste Check <span className="text-[10px] font-bold uppercase text-slate-500">(Optional)</span>
              </div>
              <button
                type="button"
                disabled={!file || aiBusy}
                onClick={runAiCheck}
                className="nc-btn-outline py-1.5 text-xs"
              >
                {aiBusy ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking…
                  </>
                ) : (
                  <>
                    <ScanSearch className="h-3.5 w-3.5" /> Analyze Photo
                  </>
                )}
              </button>
            </div>
            {aiError && <p className="mt-2 text-xs text-amber-800">{aiError}</p>}
            {aiResult ? (
              <div className="mt-3 rounded-xl bg-white p-3 text-xs ring-1 ring-sky-200/80">
                <div className="font-semibold text-navy-900">
                  {aiResult.image_status === 'waste_detected' ? 'Waste detected (AI prediction)' : 'No recognizable waste detected (AI prediction)'}
                </div>
                <p className="mt-1 text-slate-600">{aiResult.summary}</p>
                <p className="mt-1.5 text-[11px] text-amber-700">
                  Advisory only — not human-verified. Final approval is always made by an authorized reviewer.
                </p>
              </div>
            ) : (
              !aiError && (
                <p className="mt-2 text-xs text-slate-600">
                  Optionally run Gemini image classification before submitting. Reports are always accepted for human review even if AI is offline.
                </p>
              )
            )}
          </div>

          <button type="submit" disabled={submitting} className="nc-btn-primary w-full py-3">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> {file ? 'Uploading & Submitting…' : 'Submitting…'}
              </>
            ) : (
              <>
                {isAdmin ? 'Create Complaint' : 'Submit Waste Complaint'} <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </section>

        <aside className="space-y-4">
          <div className="nc-card space-y-4 p-5">
            <div>
              <h2 className="font-display text-base font-bold text-navy-900">Pin Location</h2>
              <p className="text-xs text-slate-500">Use search, click map, GPS, or adjust coordinates manually.</p>
            </div>
            <PlacesSearchInput
              onSelect={(pt, addr) => {
                setLocation(pt);
                setArea(addr);
              }}
            />
            <GoogleMapsPanel
              items={[]}
              height="h-56"
              selectedPoint={location}
              onSelectLocation={(pt) => setLocation(pt)}
            />
            <GpsLocateButton
              onLocated={(pt, label) => {
                setLocation(pt);
                if (!area.trim()) setArea(label);
              }}
            />
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="nc-label">Latitude</label>
                <input
                  className="nc-input"
                  type="number"
                  step="any"
                  value={location.lat}
                  onChange={(e) => setLocation((p) => ({ ...p, lat: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="nc-label">Longitude</label>
                <input
                  className="nc-input"
                  type="number"
                  step="any"
                  value={location.lng}
                  onChange={(e) => setLocation((p) => ({ ...p, lng: Number(e.target.value) }))}
                />
              </div>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}

export function ComplaintDetailPage({ user, onNotify }: { user: ApiUser; onNotify: (msg: string) => void }) {
  const { id = '' } = useParams();
  const base = `/app/${ROLE_TO_SLUG[user.role]}`;
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [reviewNote, setReviewNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [escalateOpen, setEscalateOpen] = useState(false);
  const [escalateReason, setEscalateReason] = useState('');
  const [taskOpen, setTaskOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [taskInstructions, setTaskInstructions] = useState('');
  const [rating, setRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  const query = useQuery({
    queryKey: ['complaint', id],
    queryFn: () => apiService.complaint(id),
    enabled: Boolean(id),
  });

  const c = query.data;
  const staffQ = useQuery({
    queryKey: ['district-staff', c?.district],
    queryFn: () => apiService.districtStaff(c?.district || ''),
    enabled: Boolean(c && (user.role === 'admin' || user.role === 'team_leader') && taskOpen),
  });

  if (query.isLoading) return <LoadingState label="Loading complaint details…" />;
  if (query.isError || !c) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={query.isError ? extractApiError(query.error) : 'Complaint not found.'} />
        <Link to={`${base}/complaints`} className="nc-btn-outline">
          <ArrowLeft className="h-4 w-4" /> Back to Complaints
        </Link>
      </div>
    );
  }

  const isReviewer = user.role === 'admin' || user.role === 'team_leader';

  const doReview = async (nextStatus: string) => {
    setBusy(true);
    setErr('');
    try {
      await apiService.reviewComplaint(c.id, nextStatus, reviewNote);
      await qc.invalidateQueries({ queryKey: ['complaint', id] });
      await qc.invalidateQueries({ queryKey: ['complaints'] });
      onNotify(`Complaint updated to ${nextStatus.replace(/_/g, ' ')}.`);
      setReviewNote('');
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setBusy(false);
    }
  };

  const doCreateTask = async () => {
    setBusy(true);
    setErr('');
    try {
      await apiService.createTask({
        complaint_id: c.id,
        title: `Clean-up: ${c.title}`,
        instructions: taskInstructions,
        district: c.district,
        area: c.area,
        priority: c.priority,
        assignee_uid: selectedStaff || undefined,
      });
      await qc.invalidateQueries({ queryKey: ['complaint', id] });
      await qc.invalidateQueries({ queryKey: ['tasks'] });
      setTaskOpen(false);
      onNotify(selectedStaff ? 'Cleaning task created and assigned.' : 'Cleaning task created as available.');
      navigate(`${base}/tasks`);
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setBusy(false);
    }
  };

  const doEscalate = async () => {
    if (escalateReason.trim().length < 5) {
      setErr('Provide at least 5 characters explaining why this issue is escalated.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      await apiService.escalateComplaint(c.id, escalateReason.trim());
      await qc.invalidateQueries({ queryKey: ['complaint', id] });
      setEscalateOpen(false);
      setEscalateReason('');
      onNotify('Complaint escalated to city Admin.');
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to={`${base}/complaints`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900">
        <ArrowLeft className="h-4 w-4" /> Back to complaints
      </Link>

      <PageHeader
        eyebrow={`Complaint · ${c.id}`}
        title={c.title}
        description={`${c.district} · ${c.area} · Reported ${formatDateTime(c.created_at)}`}
        action={
          <div className="flex items-center gap-2">
            <PriorityBadge value={c.priority} />
            <StatusBadge value={c.status} />
          </div>
        }
      />

      {err && <ErrorBanner message={err} />}

      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          {/* Complaint Photo & Description */}
          <section className="nc-card space-y-4 p-6">
            <EvidenceImage
              fileId={c.image_path}
              label="Submitted Waste Photograph"
              emptyLabel="No photograph attached"
            />
            <div>
              <h2 className="font-display text-base font-bold text-navy-900">Description</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{c.description}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3">
              <div>
                <span className="text-slate-400">Category</span>
                <div className="font-semibold text-navy-900">{c.category}</div>
              </div>
              <div>
                <span className="text-slate-400">District</span>
                <div className="font-semibold text-navy-900">{c.district}</div>
              </div>
              <div>
                <span className="text-slate-400">Coordinates</span>
                <div className="font-semibold text-navy-900">
                  {c.latitude?.toFixed(4)}, {c.longitude?.toFixed(4)}
                </div>
              </div>
            </div>
          </section>

          {/* Resolution Evidence (visible to Citizen, Admin & TL!) */}
          {c.linked_task && (c.linked_task.before_image_ids?.length > 0 || c.linked_task.after_image_ids?.length > 0) && (
            <section className="nc-card space-y-4 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-navy-900">Before / After Resolution Evidence</h2>
                  <p className="text-xs text-slate-500">
                    Task {c.linked_task.id} · Assigned to {c.linked_task.assignee_name}
                  </p>
                </div>
                <StatusBadge value={c.linked_task.status} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <EvidenceImage fileId={c.linked_task.before_image_ids?.[0]} label="Before Cleaning" />
                <EvidenceImage fileId={c.linked_task.after_image_ids?.[0]} label="After Cleaning" />
              </div>
            </section>
          )}

          {/* History Timeline */}
          <section className="nc-card p-6">
            <h2 className="font-display text-base font-bold text-navy-900">Status History</h2>
            <ol className="mt-4 space-y-3 border-l-2 border-emerald-100 pl-4">
              {(c.history || []).map((ev, i) => (
                <li key={i} className="relative text-xs">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-4 ring-white" />
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge value={ev.status} />
                    <span className="text-slate-400">{formatDateTime(ev.at)}</span>
                  </div>
                  {ev.note && <p className="mt-1 text-slate-600">{ev.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="nc-card space-y-3 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
              <MapPin className="h-4 w-4 text-emerald-600" /> Location Preview
            </div>
            <GoogleMapsPanel
              items={[{ id: c.id, title: c.title, area: c.area, status: c.status, priority: c.priority, lat: c.latitude, lng: c.longitude }]}
              height="h-48"
            />
          </div>

          {isReviewer && (
            <div className="nc-card space-y-3 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> Reviewer Actions
              </div>
              <textarea
                className="nc-input text-xs"
                rows={2}
                placeholder="Optional review note…"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
              />
              <div className="flex flex-col gap-2">
                {c.status === 'submitted' && (
                  <>
                    <button disabled={busy} className="nc-btn-civic w-full py-2 text-xs" onClick={() => doReview('under_review')}>
                      Start Review
                    </button>
                    <button disabled={busy} className="nc-btn-primary w-full py-2 text-xs" onClick={() => doReview('approved')}>
                      Approve Complaint
                    </button>
                  </>
                )}
                {c.status === 'under_review' && (
                  <>
                    <button disabled={busy} className="nc-btn-primary w-full py-2 text-xs" onClick={() => doReview('approved')}>
                      Approve Complaint
                    </button>
                    <button disabled={busy} className="nc-btn-outline w-full py-2 text-xs" onClick={() => doReview('more_information_required')}>
                      Request More Info
                    </button>
                    <button disabled={busy} className="nc-btn-outline w-full py-2 text-xs text-rose-700" onClick={() => doReview('rejected')}>
                      Reject Report
                    </button>
                  </>
                )}
                {c.status === 'escalated' && (
                  <button disabled={busy} className="nc-btn-primary w-full py-2 text-xs" onClick={() => doReview('approved')}>
                    Approve Escalated Case
                  </button>
                )}
                {c.status === 'approved' && !c.linked_task && (
                  <button disabled={busy} className="nc-btn-primary w-full py-2 text-xs" onClick={() => setTaskOpen(true)}>
                    Create &amp; Assign Task <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
                {user.role === 'team_leader' && !['resolved', 'closed', 'rejected', 'escalated'].includes(c.status) && (
                  <button
                    disabled={busy}
                    className="nc-btn-outline w-full py-2 text-xs text-rose-700"
                    onClick={() => setEscalateOpen(true)}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" /> Escalate to Admin
                  </button>
                )}
              </div>
            </div>
          )}

          {user.role === 'citizen' && c.status === 'resolved' && (
            <div className="nc-card space-y-4 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Resolved Feedback
              </div>
              {feedbackSent ? (
                <SuccessBanner message="Thank you for rating this clean-up!" />
              ) : (
                <>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" onClick={() => setRating(n)} aria-label={`Rate ${n} stars`}>
                        <Star className={`h-5 w-5 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    className="nc-input text-xs"
                    rows={2}
                    placeholder="Share optional feedback…"
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                  />
                  <button
                    className="nc-btn-primary w-full py-2 text-xs"
                    onClick={async () => {
                      await apiService.submitFeedback(c.id, rating, feedbackText);
                      setFeedbackSent(true);
                      onNotify('Feedback submitted.');
                    }}
                  >
                    Submit Feedback
                  </button>
                </>
              )}
              <button
                className="nc-btn-outline w-full py-2 text-xs"
                onClick={async () => {
                  await apiService.reopenComplaint(c.id);
                  await qc.invalidateQueries({ queryKey: ['complaint', id] });
                  onNotify('Complaint reopened for review.');
                }}
              >
                Reopen Unresolved Issue
              </button>
            </div>
          )}
        </aside>
      </div>

      {/* Create Task Modal */}
      <Modal open={taskOpen} onClose={() => setTaskOpen(false)} eyebrow={c.district} title="Create Cleaning Task">
        <div className="space-y-4">
          <div>
            <label className="nc-label">Assign Active Staff (optional)</label>
            <select className="nc-input" value={selectedStaff} onChange={(e) => setSelectedStaff(e.target.value)}>
              <option value="">Leave available for district staff</option>
              {(staffQ.data || []).map((s) => (
                <option key={s.uid} value={s.uid}>
                  {s.name || s.email} ({s.area || c.district})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="nc-label">Field Instructions</label>
            <textarea
              className="nc-input"
              rows={3}
              value={taskInstructions}
              onChange={(e) => setTaskInstructions(e.target.value)}
              placeholder="Any safety or access notes for the worker…"
            />
          </div>
          <button disabled={busy} className="nc-btn-primary w-full" onClick={doCreateTask}>
            {busy ? 'Creating…' : 'Create Task'}
          </button>
        </div>
      </Modal>

      {/* Escalation Modal */}
      <Modal open={escalateOpen} onClose={() => setEscalateOpen(false)} eyebrow="Team Leader Escalation" title="Escalate to City Admin">
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Escalating flags this complaint as high-priority for city Admin oversight and sends an immediate notification.
          </p>
          <textarea
            className="nc-input"
            rows={3}
            value={escalateReason}
            onChange={(e) => setEscalateReason(e.target.value)}
            placeholder="Explain why admin intervention or extra resources are needed…"
          />
          <button disabled={busy} className="nc-btn-navy w-full" onClick={doEscalate}>
            {busy ? 'Escalating…' : 'Send Escalation'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
