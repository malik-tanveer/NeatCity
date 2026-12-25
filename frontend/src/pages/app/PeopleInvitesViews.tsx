import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, MailPlus, ShieldAlert, UserCheck, Users } from 'lucide-react';
import { apiService, type ApiUser } from '../../lib/api';
import {
  Avatar,
  EmptyState,
  ErrorBanner,
  LoadingState,
  Modal,
  PageHeader,
  StatusBadge,
  SuccessBanner,
} from '../../components/ui';
import { KARACHI_DISTRICTS, ROLE_TO_DISPLAY, extractApiError, formatDateTime, formatRelativeTime } from '../../lib/domain';

export function PeoplePage({
  user,
  selectedDistrict,
  onNotify,
}: {
  user: ApiUser;
  selectedDistrict: string;
  onNotify: (msg: string) => void;
}) {
  const qc = useQueryClient();
  const [roleTab, setRoleTab] = useState<'team_leader' | 'staff' | 'citizen'>('team_leader');
  const [editing, setEditing] = useState<ApiUser | null>(null);
  const [editRole, setEditRole] = useState<'team_leader' | 'staff' | 'citizen'>('staff');
  const [editDistrict, setEditDistrict] = useState<string>('Karachi East');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const isAdmin = user.role === 'admin';
  const scopeDistrict = isAdmin
    ? selectedDistrict === 'All districts'
      ? undefined
      : selectedDistrict
    : user.district || '';

  const usersQ = useQuery({
    queryKey: ['people', user.uid, roleTab, scopeDistrict],
    queryFn: async () => {
      if (isAdmin) {
        return apiService.users({ role: roleTab, district: scopeDistrict });
      }
      return (await apiService.districtStaff(scopeDistrict || '')).map((s) => ({
        uid: s.uid,
        name: s.name,
        email: s.email,
        phone: s.phone || '',
        area: s.area || '',
        role: 'staff' as const,
        district: scopeDistrict,
        status: (s.status || 'active') as 'active',
        email_verified: true,
      }));
    },
  });

  const rows = usersQ.data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isAdmin ? 'City-Wide Governance' : `District Team · ${user.district}`}
        title={isAdmin ? 'Users & Roles' : 'District Staff Roster'}
        description={
          isAdmin
            ? 'Manage role assignments, Karachi district coverage, suspensions, and reactivations.'
            : 'Active workers assigned to your district. Use Invite Staff to onboard additional workers.'
        }
      />

      {err && <ErrorBanner message={err} />}

      <div className="nc-card overflow-hidden">
        {isAdmin && (
          <div className="flex flex-wrap gap-2 border-b border-slate-100 p-4">
            {([
              ['team_leader', 'Team Leaders'],
              ['staff', 'Staff / Workers'],
              ['citizen', 'Citizens'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRoleTab(key)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  roleTab === key ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {usersQ.isLoading ? (
          <LoadingState label="Loading accounts…" />
        ) : rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No accounts found"
              description="Invite Team Leaders or Staff from the Invitations tab to populate this list."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">District</th>
                  <th className="px-4 py-3">Status</th>
                  {isAdmin && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((p) => (
                  <tr key={p.uid} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={p.name || p.email} size="sm" />
                        <div>
                          <div className="font-semibold text-navy-900">{p.name || 'Unnamed'}</div>
                          <div className="text-xs text-slate-500">{p.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700">{ROLE_TO_DISPLAY[p.role]}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{p.district || 'All districts'}</td>
                    <td className="px-4 py-3.5"><StatusBadge value={p.status} /></td>
                    {isAdmin && (
                      <td className="px-4 py-3.5 text-right">
                        {p.uid !== user.uid && (
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              className="nc-btn-outline px-3 py-1.5 text-xs"
                              onClick={() => {
                                setEditing(p);
                                setEditRole(p.role === 'admin' ? 'team_leader' : p.role);
                                setEditDistrict(p.district || 'Karachi East');
                              }}
                            >
                              Edit Role
                            </button>
                            {p.status === 'active' ? (
                              <button
                                type="button"
                                className="nc-btn-outline px-3 py-1.5 text-xs text-rose-700"
                                onClick={async () => {
                                  try {
                                    await apiService.suspendUser(p.uid);
                                    await qc.invalidateQueries({ queryKey: ['people'] });
                                    onNotify(`${p.name} suspended.`);
                                  } catch (e) {
                                    setErr(extractApiError(e));
                                  }
                                }}
                              >
                                Suspend
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="nc-btn-primary px-3 py-1.5 text-xs"
                                onClick={async () => {
                                  try {
                                    await apiService.reactivateUser(p.uid);
                                    await qc.invalidateQueries({ queryKey: ['people'] });
                                    onNotify(`${p.name} reactivated.`);
                                  } catch (e) {
                                    setErr(extractApiError(e));
                                  }
                                }}
                              >
                                Reactivate
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Update Role & District">
        {editing && (
          <div className="space-y-4">
            <p className="text-xs text-slate-600">
              Updating permissions for <strong>{editing.name}</strong> ({editing.email}) syncs Firebase Auth claims and revokes old refresh tokens.
            </p>
            <div>
              <label className="nc-label">Role</label>
              <select className="nc-input" value={editRole} onChange={(e) => setEditRole(e.target.value as 'team_leader' | 'staff' | 'citizen')}>
                <option value="team_leader">Team Leader</option>
                <option value="staff">Staff / Worker</option>
                <option value="citizen">Citizen</option>
              </select>
            </div>
            <div>
              <label className="nc-label">Karachi District</label>
              <select className="nc-input" value={editDistrict} onChange={(e) => setEditDistrict(e.target.value)}>
                {KARACHI_DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <button
              disabled={busy}
              className="nc-btn-primary w-full"
              onClick={async () => {
                setBusy(true);
                setErr('');
                try {
                  await apiService.updateUserPermissions(editing.uid, {
                    role: editRole,
                    district: editDistrict,
                  });
                  await qc.invalidateQueries({ queryKey: ['people'] });
                  setEditing(null);
                  onNotify('Permissions updated & synced with Firebase.');
                } catch (e) {
                  setErr(extractApiError(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? 'Saving…' : 'Save Permissions'}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function InvitationsPage({ user, onNotify }: { user: ApiUser; onNotify: (msg: string) => void }) {
  const qc = useQueryClient();
  const isAdmin = user.role === 'admin';
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'team_leader' | 'staff'>(isAdmin ? 'team_leader' : 'staff');
  const [district, setDistrict] = useState<string>(user.district || 'Karachi East');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');

  const listQ = useQuery({
    queryKey: ['invitations', user.uid],
    queryFn: () => apiService.invitations(),
  });

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    setGeneratedLink('');
    try {
      const created = await apiService.createInvitation({
        email: email.trim(),
        full_name: fullName.trim(),
        role: isAdmin ? role : 'staff',
        district: isAdmin ? district : user.district || district,
        note: note.trim(),
      });
      setGeneratedLink(created.invite_url || '');
      setEmail('');
      setFullName('');
      setNote('');
      await qc.invalidateQueries({ queryKey: ['invitations'] });
      onNotify('Secure invitation link generated.');
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account Creation Hierarchy"
        title={isAdmin ? 'Invite Team Leaders & Staff' : `Invite Staff · ${user.district}`}
        description={
          isAdmin
            ? 'Issue secure, expiring, single-use invitation links for Team Leaders or Staff in any Karachi district.'
            : 'As Team Leader, you can invite eligible Staff strictly for your own assigned district.'
        }
      />

      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="nc-card p-6">
          <div className="mb-4 flex items-center gap-2 text-emerald-700">
            <MailPlus className="h-5 w-5" />
            <h2 className="font-display text-base font-bold text-navy-900">Create Invitation</h2>
          </div>

          {!isAdmin && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-civic-700" />
              <span>Team Leaders cannot create Admin or Team Leader accounts, or invite outside {user.district}.</span>
            </div>
          )}

          {err && <div className="mb-4"><ErrorBanner message={err} /></div>}

          {generatedLink && (
            <div className="mb-4 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
              <div className="font-bold">Secure Invite Link Created</div>
              <p>Email delivery is not configured. Copy and share this link securely with the invitee:</p>
              <div className="flex gap-2">
                <input className="nc-input bg-white text-[11px]" value={generatedLink} readOnly />
                <button
                  type="button"
                  className="nc-btn-primary shrink-0 px-3 py-2 text-xs"
                  onClick={() => {
                    void navigator.clipboard.writeText(generatedLink);
                    onNotify('Invitation link copied.');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleInvite} className="space-y-4">
            <div>
              <label className="nc-label">Invitee Email *</label>
              <input className="nc-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="worker@example.com" />
            </div>
            <div>
              <label className="nc-label">Full Name (optional)</label>
              <input className="nc-input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Prefilled during setup" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="nc-label">Role</label>
                {isAdmin ? (
                  <select className="nc-input" value={role} onChange={(e) => setRole(e.target.value as 'team_leader' | 'staff')}>
                    <option value="team_leader">Team Leader</option>
                    <option value="staff">Staff / Worker</option>
                  </select>
                ) : (
                  <input className="nc-input" value="Staff / Worker" readOnly disabled />
                )}
              </div>
              <div>
                <label className="nc-label">District</label>
                {isAdmin ? (
                  <select className="nc-input" value={district} onChange={(e) => setDistrict(e.target.value)}>
                    {KARACHI_DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                ) : (
                  <input className="nc-input" value={user.district || ''} readOnly disabled />
                )}
              </div>
            </div>
            <div>
              <label className="nc-label">Note (optional)</label>
              <input className="nc-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Shift / zone assignment" />
            </div>
            <button type="submit" disabled={busy} className="nc-btn-primary w-full">
              {busy ? 'Generating…' : 'Generate Invitation Link'}
            </button>
          </form>
        </section>

        <section className="nc-card overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="font-display text-base font-bold text-navy-900">Issued Invitations</h2>
            <p className="text-xs text-slate-500">Tokens are hashed with SHA-256 and never stored in plaintext.</p>
          </div>
          {listQ.isLoading ? (
            <LoadingState label="Loading invitations…" />
          ) : (listQ.data || []).length === 0 ? (
            <div className="p-6">
              <EmptyState icon={<MailPlus className="h-5 w-5" />} title="No invitations yet" description="Generated invitations will appear here with expiry status." />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {(listQ.data || []).map((inv) => (
                <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-navy-900">{inv.email}</div>
                    <div className="text-xs text-slate-500">
                      {ROLE_TO_DISPLAY[inv.role]} · {inv.district} · Expires {formatDateTime(inv.expires_at)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge value={inv.status} />
                    {inv.status === 'pending' && (
                      <button
                        type="button"
                        className="nc-btn-outline px-2.5 py-1 text-xs text-rose-700"
                        onClick={async () => {
                          try {
                            await apiService.revokeInvitation(inv.id);
                            await qc.invalidateQueries({ queryKey: ['invitations'] });
                            onNotify('Invitation revoked.');
                          } catch (e) {
                            setErr(extractApiError(e));
                          }
                        }}
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function AccountRequestsPage({ user, onNotify }: { user: ApiUser; onNotify: (msg: string) => void }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState('pending');
  const [msg, setMsg] = useState('');

  const query = useQuery({
    queryKey: ['account-requests', filter],
    queryFn: () => apiService.accountRequests(filter),
    enabled: user.role === 'admin',
  });

  if (user.role !== 'admin') {
    return <ErrorBanner message="Only Admins can review operational account requests." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Legacy Access Queue"
        title="Operational Access Requests"
        description="Review any historical pending requests submitted prior to the invitation-only system."
        action={
          <select className="nc-input w-40" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All</option>
          </select>
        }
      />

      {msg && <SuccessBanner message={msg} />}

      <div className="nc-card overflow-hidden">
        {query.isLoading ? (
          <LoadingState label="Loading access requests…" />
        ) : (query.data || []).length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<UserCheck className="h-5 w-5" />}
              title="No requests in this queue"
              description="New operational members should be onboarded using the secure Invitations system."
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {(query.data || []).map((r: any) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                <div>
                  <div className="text-sm font-semibold text-navy-900">{r.name || r.email}</div>
                  <div className="text-xs text-slate-500">
                    {r.requested_role} · {r.requested_district} · {formatRelativeTime(r.created_at)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={r.status} />
                  {r.status === 'pending' && (
                    <>
                      <button
                        className="nc-btn-primary px-3 py-1.5 text-xs"
                        onClick={async () => {
                          await apiService.approveAccountRequest(r.id, r.requested_role, r.requested_district);
                          await qc.invalidateQueries({ queryKey: ['account-requests'] });
                          setMsg('Request approved.');
                          onNotify('Account request approved.');
                        }}
                      >
                        Approve
                      </button>
                      <button
                        className="nc-btn-outline px-3 py-1.5 text-xs text-rose-700"
                        onClick={async () => {
                          await apiService.rejectAccountRequest(r.id, 'Please request an invitation from an Admin.');
                          await qc.invalidateQueries({ queryKey: ['account-requests'] });
                          setMsg('Request rejected.');
                        }}
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
