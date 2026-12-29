import { useEffect, useState, useCallback } from 'react';
import { FileText, CheckCircle2, XCircle, RotateCcw, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi, API_BASE_URL } from '../../services/api';
import { formatDateTime, getApiError } from '../../utils/formatters';
import { PageLoader, StatusBadge, Modal } from '../../components/common/UI';

export default function AdminVerificationsPage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState(null);
  const [decisionModal, setDecisionModal] = useState(null); // { record, action }
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (q) params.set('q', q);
      const { data } = await adminApi.get(`/admin/owner-verifications?${params.toString()}`);
      setRecords(data.data?.verifications || []);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, q]);

  useEffect(() => {
    load();
  }, [load]);

  const submitDecision = async (e) => {
    e.preventDefault();
    if (!decisionModal) return;
    const { record, action } = decisionModal;
    const endpoint =
      action === 'Approved'
        ? 'approve'
        : action === 'Rejected'
        ? 'reject'
        : 'resubmit';
    try {
      await adminApi.patch(`/admin/owner-verifications/${record._id}/${endpoint}`, { reason });
      toast.success(`Owner verification marked as ${action}.`);
      setDecisionModal(null);
      setReason('');
      setSelected(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-charcoal">Owner Verification Requests</h1>
          <p className="text-sm text-charcoal-muted">
            Review private identity and address proofs before granting property submission privileges.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search owner..." className="input-luxury pl-9" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-luxury !w-auto">
            <option value="">All Statuses</option>
            <option>Pending</option>
            <option>Under Review</option>
            <option>Approved</option>
            <option>Rejected</option>
            <option>Resubmission Required</option>
          </select>
        </div>
      </div>

      {loading ? (
        <PageLoader label="Loading verification requests..." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#EAE0CC] bg-white">
          <table className="min-w-full divide-y divide-[#EFE8DA] text-left text-xs">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-charcoal-muted">
              <tr>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Owner Type</th>
                <th className="px-4 py-3">ID Type</th>
                <th className="px-4 py-3">Docs</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFE2]">
              {records.map((r) => (
                <tr key={r._id} className="hover:bg-ivory/50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-charcoal">{r.user?.fullName || '—'}</p>
                    <p className="text-[11px] text-charcoal-muted">{r.user?.email} · {r.user?.mobile}</p>
                  </td>
                  <td className="px-4 py-3">{r.ownerType}</td>
                  <td className="px-4 py-3">{r.identityDocumentType}</td>
                  <td className="px-4 py-3">{r.documents?.length || 0} files</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => setSelected(r)} className="btn-outline-gold !px-3 !py-1 text-xs">
                      Review Docs
                    </button>
                  </td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-charcoal-muted">
                    No owner verification requests found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Review Drawer / Modal */}
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Review Owner Verification" maxWidth="max-w-2xl">
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="grid gap-3 rounded-xl bg-ivory p-4 sm:grid-cols-2 text-xs">
              <div><strong>Name:</strong> {selected.user?.fullName}</div>
              <div><strong>Email:</strong> {selected.user?.email}</div>
              <div><strong>Mobile:</strong> {selected.user?.mobile}</div>
              <div><strong>Owner Type:</strong> {selected.ownerType}</div>
              <div className="sm:col-span-2">
                <strong>Address:</strong> {[selected.address?.street, selected.address?.city, selected.address?.state, selected.address?.pinCode].filter(Boolean).join(', ')}
              </div>
              <div><strong>Status:</strong> <StatusBadge status={selected.status} /></div>
              <div><strong>ID Proof:</strong> {selected.identityDocumentType}</div>
            </div>

            <div>
              <h4 className="mb-2 font-serif text-base font-semibold text-charcoal">Submitted Documents</h4>
              <div className="space-y-2">
                {(selected.documents || []).map((doc) => (
                  <div key={doc._id} className="flex items-center justify-between rounded-xl border border-[#ECE4D3] p-3 text-xs">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-gold" />
                      <div>
                        <p className="font-semibold text-charcoal">{doc.documentType} ({doc.docCategory})</p>
                        <p className="text-charcoal-muted">{doc.originalName}</p>
                      </div>
                    </div>
                    <a
                      href={`${API_BASE_URL}/admin/owner-verifications/${selected._id}/documents/${doc._id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline-gold !px-3 !py-1 text-xs"
                    >
                      Open Securely
                    </a>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-[#EFE8DA] pt-4">
              <button
                type="button"
                onClick={() => setDecisionModal({ record: selected, action: 'Approved' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" /> Approve Owner
              </button>
              <button
                type="button"
                onClick={() => setDecisionModal({ record: selected, action: 'Resubmission Required' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-600"
              >
                <RotateCcw className="h-4 w-4" /> Request Resubmission
              </button>
              <button
                type="button"
                onClick={() => setDecisionModal({ record: selected, action: 'Rejected' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <XCircle className="h-4 w-4" /> Reject
              </button>
            </div>

            {selected.history?.length > 0 && (
              <div className="border-t border-[#EFE8DA] pt-4">
                <h4 className="mb-2 text-xs font-semibold uppercase text-charcoal-muted">Audit History</h4>
                <ul className="space-y-1 text-xs">
                  {selected.history.map((h, i) => (
                    <li key={i} className="flex justify-between rounded bg-ivory px-3 py-1.5">
                      <span><strong>{h.action}</strong> {h.reason ? `— ${h.reason}` : ''}</span>
                      <span className="text-charcoal-muted">{formatDateTime(h.timestamp)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Decision Reason Modal */}
      <Modal
        open={Boolean(decisionModal)}
        onClose={() => setDecisionModal(null)}
        title={`Confirm: ${decisionModal?.action}`}
      >
        <form onSubmit={submitDecision} className="space-y-4">
          <textarea
            required={decisionModal?.action !== 'Approved'}
            rows="3"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              decisionModal?.action === 'Approved'
                ? 'Optional approval note...'
                : 'Mandatory reason for rejection / resubmission...'
            }
            className="input-luxury"
          />
          <button type="submit" className="btn-gold w-full">Confirm Decision</button>
        </form>
      </Modal>
    </div>
  );
}
