import { useEffect, useState, useCallback } from 'react';
import { Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi, API_BASE_URL } from '../../services/api';
import { formatDate, getApiError } from '../../utils/formatters';
import { PageLoader, StatusBadge } from '../../components/common/UI';

const ENQUIRY_STATUSES = [
  'New',
  'Contacted',
  'Interested',
  'Site Visit Scheduled',
  'Negotiation',
  'Converted',
  'Closed',
  'Cancelled',
];

const VISIT_STATUSES = ['Pending', 'Confirmed', 'Rescheduled', 'Completed', 'Cancelled'];

export function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const { data } = await adminApi.get(`/admin/enquiries${qs}`);
      setEnquiries(data.data?.enquiries || []);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id, status) => {
    try {
      await adminApi.patch(`/admin/enquiries/${id}`, { status });
      toast.success('Enquiry status updated.');
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-charcoal">Enquiries & Callbacks</h1>
          <p className="text-sm text-charcoal-muted">Manage customer leads and export records as CSV.</p>
        </div>
        <div className="flex gap-2">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-luxury !w-auto">
            <option value="">All Statuses</option>
            {ENQUIRY_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <a href={`${API_BASE_URL}/admin/enquiries/export/csv`} className="btn-outline-gold !py-2 text-xs">
            <Download className="h-4 w-4" /> Export CSV
          </a>
        </div>
      </div>

      {loading ? (
        <PageLoader label="Loading enquiries..." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#EAE0CC] bg-white">
          <table className="min-w-full divide-y divide-[#EFE8DA] text-left text-xs">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-charcoal-muted">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFE2]">
              {enquiries.map((e) => (
                <tr key={e._id}>
                  <td className="px-4 py-3 font-mono text-gold-dark">{e.enquiryCode}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-charcoal">{e.fullName}</p>
                    <p className="text-[11px] text-charcoal-muted">{e.mobile} · {e.email}</p>
                  </td>
                  <td className="px-4 py-3">{e.property?.title || 'General Contact'}</td>
                  <td className="px-4 py-3">{e.type}</td>
                  <td className="max-w-[220px] truncate px-4 py-3 text-charcoal-muted">{e.message || '—'}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(e.createdAt)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={e.status}
                      onChange={(ev) => updateStatus(e._id, ev.target.value)}
                      className="rounded-lg border border-[#E2D6BE] bg-white px-2 py-1 text-[11px]"
                    >
                      {ENQUIRY_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
              {enquiries.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-charcoal-muted">No enquiries yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminSiteVisitsPage() {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.get('/admin/site-visits');
      setVisits(data.data?.siteVisits || []);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateVisit = async (id, status) => {
    try {
      await adminApi.patch(`/admin/site-visits/${id}`, { status });
      toast.success('Site visit updated.');
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-charcoal">Site Visit Requests</h1>
        <p className="text-sm text-charcoal-muted">Confirm, reschedule, complete, or cancel scheduled visits.</p>
      </div>

      {loading ? (
        <PageLoader label="Loading site visits..." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#EAE0CC] bg-white">
          <table className="min-w-full divide-y divide-[#EFE8DA] text-left text-xs">
            <thead className="bg-ivory text-[11px] uppercase tracking-wider text-charcoal-muted">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Visitor</th>
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Requested Slot</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFE2]">
              {visits.map((v) => (
                <tr key={v._id}>
                  <td className="px-4 py-3 font-mono text-gold-dark">{v.visitCode}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-charcoal">{v.fullName}</p>
                    <p className="text-[11px] text-charcoal-muted">{v.mobile} · {v.email}</p>
                  </td>
                  <td className="px-4 py-3">{v.property?.title || '—'}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(v.preferredDate)} · {v.preferredTime}</td>
                  <td className="px-4 py-3"><StatusBadge status={v.status} /></td>
                  <td className="px-4 py-3">
                    <select
                      value={v.status}
                      onChange={(e) => updateVisit(v._id, e.target.value)}
                      className="rounded-lg border border-[#E2D6BE] bg-white px-2 py-1 text-[11px]"
                    >
                      {VISIT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
              {visits.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-charcoal-muted">No site visit requests yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
