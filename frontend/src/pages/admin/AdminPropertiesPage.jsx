import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Star,
  Edit3,
  Trash2,
  FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi, API_BASE_URL } from '../../services/api';
import { formatINR, getCoverImage, getApiError, handleMediaError } from '../../utils/formatters';
import { PageLoader, StatusBadge, Modal, ConfirmModal } from '../../components/common/UI';

export default function AdminPropertiesPage({ mode = 'all', title = 'All Properties' }) {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectStatus, setRejectStatus] = useState('Rejected');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [docTarget, setDocTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (q) params.set('q', q);
      if (mode === 'approvals') params.set('approvalStatus', 'Pending Approval');
      if (mode === 'sold') params.set('availabilityStatus', 'Sold');
      if (mode === 'rented') params.set('availabilityStatus', 'Rented');
      if (mode === 'featured') params.set('isFeatured', 'true');
      const { data } = await adminApi.get(`/admin/properties?${params.toString()}`);
      setProperties(data.data?.properties || []);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [mode, q]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApprove = async (p) => {
    try {
      await adminApi.patch(`/admin/properties/${p._id}/approve`, { publish: true, isVerifiedListing: true });
      toast.success('Property approved & published!');
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    try {
      await adminApi.patch(`/admin/properties/${rejectTarget._id}/reject`, {
        reason: rejectReason,
        status: rejectStatus,
      });
      toast.success(`Property marked as ${rejectStatus}.`);
      setRejectTarget(null);
      setRejectReason('');
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const togglePublish = async (p) => {
    try {
      if (p.publicationStatus === 'Published') {
        await adminApi.patch(`/admin/properties/${p._id}/unpublish`);
        toast.success('Property unpublished.');
      } else {
        await adminApi.patch(`/admin/properties/${p._id}/publish`);
        toast.success('Property published.');
      }
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const toggleFeatured = async (p) => {
    try {
      await adminApi.patch(`/admin/properties/${p._id}`, { isFeatured: !p.isFeatured });
      toast.success(p.isFeatured ? 'Removed from featured.' : 'Marked as featured.');
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const updateAvailability = async (p, status) => {
    try {
      await adminApi.patch(`/admin/properties/${p._id}`, { availabilityStatus: status });
      toast.success(`Availability set to ${status}.`);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.delete(`/admin/properties/${deleteTarget._id}`);
      toast.success('Property archived.');
      setDeleteTarget(null);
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
          <p className="text-sm text-charcoal-muted">{properties.length} records shown</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search title, code, city..."
              className="input-luxury pl-9"
            />
          </div>
          <Link to="/admin/properties/add" className="btn-gold">
            <Plus className="h-4 w-4" /> Add Property
          </Link>
        </div>
      </div>

      {loading ? (
        <PageLoader label="Loading properties..." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#EAE0CC] bg-white">
          <table className="min-w-full divide-y divide-[#EFE8DA] text-left text-xs">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-charcoal-muted">
              <tr>
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Purpose / Price</th>
                <th className="px-4 py-3">Approval</th>
                <th className="px-4 py-3">Publication</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFE2]">
              {properties.map((p) => (
                <tr key={p._id} className="hover:bg-ivory/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={getCoverImage(p)}
                        alt=""
                        onError={handleMediaError}
                        className="h-12 w-16 rounded-lg object-cover"
                      />
                      <div className="min-w-0">
                        <p className="max-w-[240px] truncate font-semibold text-charcoal">{p.title}</p>
                        <p className="text-[11px] text-charcoal-muted">
                          {p.propertyCode} · {p.location?.city}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="font-semibold text-charcoal">{formatINR(p.price, p.listingPurpose)}</p>
                    <p className="text-[11px] text-charcoal-muted">{p.listingPurpose}</p>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={p.approvalStatus} /></td>
                  <td className="px-4 py-3"><StatusBadge status={p.publicationStatus} /></td>
                  <td className="px-4 py-3">
                    <select
                      value={p.availabilityStatus}
                      onChange={(e) => updateAvailability(p, e.target.value)}
                      className="rounded-lg border border-[#E2D6BE] bg-white px-2 py-1 text-[11px]"
                    >
                      {['Available', 'Ready to Move', 'Under Construction', 'Reserved', 'Sold', 'Rented'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {p.privateDocuments?.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setDocTarget(p)}
                          title="Review Ownership Documents"
                          className="rounded-lg border border-[#E2D6BE] p-1.5 text-charcoal hover:border-gold hover:text-gold"
                        >
                          <FileText className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {p.approvalStatus !== 'Approved' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleApprove(p)}
                            title="Approve & Publish"
                            className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectTarget(p)}
                            title="Reject / Request Resubmission"
                            className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleFeatured(p)}
                        title="Toggle Featured"
                        className={`rounded-lg p-1.5 ${
                          p.isFeatured ? 'bg-gold text-white' : 'border border-[#E2D6BE] text-charcoal-muted hover:text-gold'
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                      {p.approvalStatus === 'Approved' && (
                        <button
                          type="button"
                          onClick={() => togglePublish(p)}
                          title={p.publicationStatus === 'Published' ? 'Unpublish' : 'Publish'}
                          className="rounded-lg border border-[#E2D6BE] p-1.5 text-charcoal hover:border-gold"
                        >
                          {p.publicationStatus === 'Published' ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      )}
                      <Link
                        to={`/admin/properties/edit/${p._id}`}
                        className="rounded-lg border border-[#E2D6BE] p-1.5 text-charcoal hover:border-gold"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {properties.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-charcoal-muted">
                    No properties match this view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Reject Modal */}
      <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} title="Reject or Request Resubmission">
        <form onSubmit={handleReject} className="space-y-4">
          <select value={rejectStatus} onChange={(e) => setRejectStatus(e.target.value)} className="input-luxury">
            <option value="Rejected">Reject Listing</option>
            <option value="Resubmission Required">Request Resubmission</option>
          </select>
          <textarea
            required
            rows="3"
            placeholder="Provide clear reason for owner..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="input-luxury"
          />
          <button type="submit" className="btn-gold w-full">Submit Decision</button>
        </form>
      </Modal>

      {/* Private Documents Modal */}
      <Modal open={Boolean(docTarget)} onClose={() => setDocTarget(null)} title="Property Ownership Documents">
        <div className="space-y-3">
          {(docTarget?.privateDocuments || []).map((doc) => (
            <div key={doc._id} className="flex items-center justify-between rounded-xl border border-[#ECE4D3] p-3 text-xs">
              <div>
                <p className="font-semibold text-charcoal">{doc.documentType}</p>
                <p className="text-charcoal-muted">{doc.originalName}</p>
              </div>
              <a
                href={`${API_BASE_URL}/admin/properties/${docTarget._id}/documents/${doc._id}`}
                target="_blank"
                rel="noreferrer"
                className="btn-outline-gold !px-3 !py-1 text-xs"
              >
                View Securely
              </a>
            </div>
          ))}
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Archive Property"
        message={`Archive "${deleteTarget?.title}"? It will be removed from public listings.`}
        confirmText="Archive"
        danger
      />
    </div>
  );
}
