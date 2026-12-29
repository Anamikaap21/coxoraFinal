import { useEffect, useState, useCallback } from 'react';
import { Search, Ban, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/api';
import { formatDate, getApiError } from '../../utils/formatters';
import { PageLoader, StatusBadge, ConfirmModal } from '../../components/common/UI';

export default function AdminUsersPage({ roleFilter = '', verificationFilter = '', title = 'All Users' }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [confirmTarget, setConfirmTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (roleFilter) params.set('role', roleFilter);
      if (verificationFilter) params.set('verificationStatus', verificationFilter);
      if (q) params.set('q', q);
      const { data } = await adminApi.get(`/admin/users?${params.toString()}`);
      setUsers(data.data?.users || []);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [roleFilter, verificationFilter, q]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggleStatus = async () => {
    if (!confirmTarget) return;
    const nextStatus = confirmTarget.accountStatus === 'active' ? 'suspended' : 'active';
    try {
      await adminApi.patch(`/admin/users/${confirmTarget.id}/status`, {
        accountStatus: nextStatus,
        reason: nextStatus === 'suspended' ? 'Suspended by administrator.' : '',
      });
      toast.success(`User account ${nextStatus}.`);
      setConfirmTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-charcoal">{title}</h1>
          <p className="text-sm text-charcoal-muted">{users.length} accounts listed</p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, mobile..." className="input-luxury pl-9" />
        </div>
      </div>

      {loading ? (
        <PageLoader label="Loading users..." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#EAE0CC] bg-white">
          <table className="min-w-full divide-y divide-[#EFE8DA] text-left text-xs">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-charcoal-muted">
              <tr>
                <th className="px-4 py-3">User ID</th>
                <th className="px-4 py-3">Name & Contact</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Verification</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Listings</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFE2]">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-ivory/50">
                  <td className="px-4 py-3 font-mono text-[11px] text-gold-dark">{u.userCode}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-charcoal">{u.fullName}</p>
                    <p className="text-[11px] text-charcoal-muted">{u.email} · {u.mobile}</p>
                  </td>
                  <td className="px-4 py-3 capitalize">{u.role}</td>
                  <td className="px-4 py-3"><StatusBadge status={u.verificationStatus} /></td>
                  <td className="px-4 py-3"><StatusBadge status={u.accountStatus} /></td>
                  <td className="px-4 py-3">{u.totalSubmittedProperties || 0}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => setConfirmTarget(u)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                          u.accountStatus === 'active'
                            ? 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                            : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {u.accountStatus === 'active' ? (
                          <><Ban className="h-3 w-3" /> Suspend</>
                        ) : (
                          <><CheckCircle className="h-3 w-3" /> Reactivate</>
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-charcoal-muted">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleToggleStatus}
        title={confirmTarget?.accountStatus === 'active' ? 'Suspend User Account' : 'Reactivate User Account'}
        message={`Are you sure you want to ${confirmTarget?.accountStatus === 'active' ? 'suspend' : 'reactivate'} "${confirmTarget?.fullName}"?`}
        confirmText={confirmTarget?.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
        danger={confirmTarget?.accountStatus === 'active'}
      />
    </div>
  );
}
