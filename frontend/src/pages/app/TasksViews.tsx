import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  MapPin,
  ShieldCheck,
  Upload,
  Wrench,
} from 'lucide-react';
import { apiService, type ApiTask, type ApiUser } from '../../lib/api';
import {
  EmptyState,
  ErrorBanner,
  EvidenceImage,
  LoadingState,
  Modal,
  PageHeader,
  PriorityBadge,
  StatusBadge,
} from '../../components/ui';
import { extractApiError, formatDateTime } from '../../lib/domain';

export function TasksPage({
  user,
  selectedDistrict,
  onNotify,
}: {
  user: ApiUser;
  selectedDistrict: string;
  onNotify: (msg: string) => void;
}) {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [active, setActive] = useState<ApiTask | null>(null);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [verifyNote, setVerifyNote] = useState('');
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [modalErr, setModalErr] = useState('');

  const scopeDistrict =
    user.role === 'admin'
      ? selectedDistrict === 'All districts'
        ? undefined
        : selectedDistrict
      : user.role === 'team_leader'
        ? user.district || undefined
        : undefined;

  const tasksQ = useQuery({
    queryKey: ['tasks', user.uid, scopeDistrict, statusFilter],
    queryFn: () =>
      apiService.tasks({
        district: scopeDistrict,
        status: statusFilter || undefined,
        limit: 50,
      }),
  });

  const detailQ = useQuery({
    queryKey: ['task-detail', active?.id],
    queryFn: () => apiService.task(active!.id),
    enabled: Boolean(active),
  });

  const staffQ = useQuery({
    queryKey: ['district-staff', active?.district],
    queryFn: () => apiService.districtStaff(active!.district),
    enabled: Boolean(active && (user.role === 'admin' || user.role === 'team_leader')),
  });

  const refreshAll = async () => {
    await qc.invalidateQueries({ queryKey: ['tasks'] });
    await qc.invalidateQueries({ queryKey: ['task-detail'] });
    await qc.invalidateQueries({ queryKey: ['analytics'] });
  };

  const openTask = (t: ApiTask) => {
    setActive(t);
    setModalErr('');
    setVerifyNote('');
    setBeforeFile(null);
    setAfterFile(null);
    setSelectedStaff('');
  };

  const runAction = async (fn: () => Promise<unknown>, message: string) => {
    setBusy(true);
    setModalErr('');
    try {
      await fn();
      await refreshAll();
      onNotify(message);
      setActive(null);
    } catch (e) {
      setModalErr(extractApiError(e));
    } finally {
      setBusy(false);
    }
  };

  const taskDetail = detailQ.data || active;
  const tasks = tasksQ.data?.data || [];
  const isReviewer = user.role === 'admin' || user.role === 'team_leader';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={user.role === 'staff' ? 'Field Workspace' : 'Cleaning Operations'}
        title={user.role === 'staff' ? 'My Assigned Tasks' : 'Cleaning Tasks'}
        description={
          user.role === 'staff'
            ? 'Accept assignments, upload both before and after photos, and submit tasks for human verification.'
            : 'Assign active district workers, track field execution, and verify submitted photographic evidence.'
        }
      />

      <div className="nc-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="text-sm font-semibold text-navy-900">
            {tasks.length} task{tasks.length === 1 ? '' : 's'}
          </div>
          <select
            className="nc-input w-52"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter tasks by status"
          >
            <option value="">All task statuses</option>
            {[
              'available',
              'assigned',
              'claimed',
              'in_progress',
              'verification_pending',
              'rework_required',
              'verified',
              'closed',
            ].map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </option>
            ))}
          </select>
        </div>

        {tasksQ.isLoading ? (
          <LoadingState label="Loading cleaning tasks…" />
        ) : tasksQ.isError ? (
          <div className="p-6">
            <ErrorBanner message={extractApiError(tasksQ.error)} />
          </div>
        ) : tasks.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<ClipboardCheck className="h-5 w-5" />}
              title="No tasks found"
              description={
                user.role === 'staff'
                  ? 'Assigned field tasks will appear here once dispatched by your district leader.'
                  : 'Approve a complaint first, then create a cleaning task from its detail page.'
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {tasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => openTask(t)}
                className="flex w-full flex-wrap items-center justify-between gap-3 px-6 py-4 text-left transition hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-navy-900">{t.title}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600" /> {t.district} · {t.area}
                    </span>
                    <span>Worker: {t.assignee_name || 'Unassigned'}</span>
                    <span>Due: {formatDateTime(t.due_at)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge value={t.priority} />
                  <StatusBadge value={t.status} />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Task Action Modal */}
      <Modal
        open={Boolean(active)}
        onClose={() => setActive(null)}
        eyebrow={taskDetail ? `${taskDetail.id} · ${taskDetail.district}` : undefined}
        title={taskDetail?.title || 'Task Details'}
        size="lg"
      >
        {taskDetail && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={taskDetail.status} />
              <PriorityBadge value={taskDetail.priority} />
              <span className="text-xs text-slate-500">{taskDetail.area}</span>
            </div>

            {taskDetail.rework_note && taskDetail.status === 'rework_required' && (
              <ErrorBanner message={`Rework requested: ${taskDetail.rework_note}`} />
            )}
            {modalErr && <ErrorBanner message={modalErr} />}

            {taskDetail.complaint_summary && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <div className="font-bold text-navy-900">Linked Complaint Context</div>
                <p className="mt-1 text-slate-600">{taskDetail.complaint_summary.description}</p>
                {taskDetail.complaint_summary.image_path && (
                  <div className="mt-3">
                    <EvidenceImage fileId={taskDetail.complaint_summary.image_path} label="Reported Site Photo" />
                  </div>
                )}
              </div>
            )}

            {/* Existing evidence preview */}
            {(taskDetail.before_image_ids?.length > 0 || taskDetail.after_image_ids?.length > 0) && (
              <div className="grid gap-3 sm:grid-cols-2">
                <EvidenceImage fileId={taskDetail.before_image_ids?.[0]} label="Before Cleaning" />
                <EvidenceImage fileId={taskDetail.after_image_ids?.[0]} label="After Cleaning" />
              </div>
            )}

            {/* STAFF ACTIONS */}
            {user.role === 'staff' && taskDetail.status === 'assigned' && (
              <button
                disabled={busy}
                className="nc-btn-primary w-full"
                onClick={() => runAction(() => apiService.acceptTask(taskDetail.id), 'Task accepted.')}
              >
                <CheckCircle2 className="h-4 w-4" /> Accept Assignment
              </button>
            )}

            {user.role === 'staff' && taskDetail.status === 'available' && (
              <button
                disabled={busy}
                className="nc-btn-primary w-full"
                onClick={() => runAction(() => apiService.claimTask(taskDetail.id), 'Task claimed.')}
              >
                <Wrench className="h-4 w-4" /> Claim Available Task
              </button>
            )}

            {user.role === 'staff' && ['claimed', 'rework_required'].includes(taskDetail.status) && (
              <button
                disabled={busy}
                className="nc-btn-civic w-full"
                onClick={() => runAction(() => apiService.updateTaskStatus(taskDetail.id, 'in_progress'), 'Task marked In Progress.')}
              >
                <Wrench className="h-4 w-4" /> Start Cleaning Work
              </button>
            )}

            {user.role === 'staff' && taskDetail.status === 'in_progress' && (
              <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                <div className="text-xs font-bold text-navy-900">Upload Before &amp; After Evidence</div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-center text-xs hover:border-emerald-500">
                    <Upload className="h-4 w-4 text-slate-500" />
                    <span className="mt-1 font-semibold">{beforeFile ? beforeFile.name : 'Before-cleaning photo'}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setBeforeFile(e.target.files?.[0] || null)} />
                  </label>
                  <label className="flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-center text-xs hover:border-emerald-500">
                    <Upload className="h-4 w-4 text-slate-500" />
                    <span className="mt-1 font-semibold">{afterFile ? afterFile.name : 'After-cleaning photo'}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setAfterFile(e.target.files?.[0] || null)} />
                  </label>
                </div>
                <button
                  disabled={busy}
                  className="nc-btn-primary w-full"
                  onClick={async () => {
                    const needBefore = !taskDetail.before_image_ids?.length && !beforeFile;
                    const needAfter = !taskDetail.after_image_ids?.length && !afterFile;
                    if (needBefore || needAfter) {
                      setModalErr('Upload both before-cleaning and after-cleaning photographs first.');
                      return;
                    }
                    await runAction(async () => {
                      if (beforeFile) await apiService.uploadImage(beforeFile, 'before', taskDetail.district, taskDetail.id);
                      if (afterFile) await apiService.uploadImage(afterFile, 'after', taskDetail.district, taskDetail.id);
                      await apiService.updateTaskStatus(taskDetail.id, 'verification_pending', 'Evidence uploaded by field worker.');
                    }, 'Submitted for human verification.');
                  }}
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                  Submit for Human Verification
                </button>
              </div>
            )}

            {/* ADMIN / TEAM LEADER ACTIONS */}
            {isReviewer && ['available', 'rework_required'].includes(taskDetail.status) && (
              <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                <label className="nc-label">Assign Active District Staff</label>
                <select className="nc-input" value={selectedStaff} onChange={(e) => setSelectedStaff(e.target.value)}>
                  <option value="">Select worker…</option>
                  {(staffQ.data || []).map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.name || s.email} ({s.area || taskDetail.district})
                    </option>
                  ))}
                </select>
                <button
                  disabled={busy || !selectedStaff}
                  className="nc-btn-primary w-full"
                  onClick={() => runAction(() => apiService.assignTask(taskDetail.id, selectedStaff), 'Task assigned.')}
                >
                  Assign Task
                </button>
              </div>
            )}

            {isReviewer && taskDetail.status === 'verification_pending' && (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <div className="text-xs font-bold text-navy-900">Human Verification Decision</div>
                <textarea
                  className="nc-input text-xs"
                  rows={2}
                  placeholder="Required verification or rework note (min 3 chars)…"
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    disabled={busy || verifyNote.trim().length < 3}
                    className="nc-btn-outline text-rose-700"
                    onClick={() =>
                      runAction(() => apiService.verifyTask(taskDetail.id, 'rework_required', verifyNote.trim()), 'Rework requested.')
                    }
                  >
                    Request Rework
                  </button>
                  <button
                    disabled={busy || verifyNote.trim().length < 3}
                    className="nc-btn-primary"
                    onClick={() =>
                      runAction(() => apiService.verifyTask(taskDetail.id, 'verified', verifyNote.trim()), 'Task verified & complaint resolved.')
                    }
                  >
                    <CheckCircle2 className="h-4 w-4" /> Verify &amp; Resolve
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
