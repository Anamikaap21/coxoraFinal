import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Plus, Edit3, RotateCcw, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { publicApi } from '../../services/api';
import { formatINR, getCoverImage, getApiError, handleMediaError } from '../../utils/formatters';
import { PageLoader, EmptyState, StatusBadge, ConfirmModal } from '../../components/common/UI';

export default function MyListingsPage() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removeTarget, setRemoveTarget] = useState(null);

  const load = async () => {
    try {
      const res = await publicApi.get('/properties/my-listings');
      setListings(res.data.data?.properties || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleResubmit = async (id) => {
    try {
      await publicApi.post(`/properties/${id}/resubmit`);
      toast.success('Resubmitted for admin review.');
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleRequestRemoval = async () => {
    if (!removeTarget) return;
    try {
      await publicApi.delete(`/properties/${removeTarget._id}`);
      toast.success('Removal request submitted to administrator.');
      setRemoveTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  if (loading) return <PageLoader label="Loading your listings..." />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#EAE0CC] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Property Owner</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal">My Listings</h1>
        </div>
        <Link to="/list-property" className="btn-gold">
          <Plus className="h-4 w-4" /> Submit New Property
        </Link>
      </div>

      {listings.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No listings submitted yet"
          description="Submit your verified property to reach qualified buyers and tenants."
          action={<Link to="/list-property" className="btn-gold">List Your Property</Link>}
        />
      ) : (
        <div className="space-y-4">
          {listings.map((p) => (
            <div key={p._id} className="card-luxury flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <img
                src={getCoverImage(p)}
                alt=""
                onError={handleMediaError}
                className="h-28 w-full rounded-xl object-cover sm:w-40"
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={p.approvalStatus} />
                  <StatusBadge status={p.publicationStatus} />
                  <StatusBadge status={p.availabilityStatus} />
                </div>
                <h3 className="mt-1.5 truncate font-serif text-lg font-semibold text-charcoal">
                  {p.title}
                </h3>
                <p className="text-xs text-charcoal-muted">
                  {p.location?.city}, {p.location?.state} · {formatINR(p.price, p.listingPurpose)}
                </p>
                {p.rejectionReason && (
                  <p className="mt-2 rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
                    <strong>Rejection Reason:</strong> {p.rejectionReason}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to={`/my-listings/${p._id}/edit`} className="btn-outline-gold !px-3 !py-1.5 text-xs">
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </Link>
                {(p.approvalStatus === 'Rejected' || p.approvalStatus === 'Resubmission Required') && (
                  <button type="button" onClick={() => handleResubmit(p._id)} className="btn-gold !px-3 !py-1.5 text-xs">
                    <RotateCcw className="h-3.5 w-3.5" /> Resubmit
                  </button>
                )}
                {!p.removalRequested && (
                  <button
                    type="button"
                    onClick={() => setRemoveTarget(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Request Removal
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleRequestRemoval}
        title="Request Listing Removal"
        message={`Send a removal request to the admin for "${removeTarget?.title}"?`}
        confirmText="Send Request"
        danger
      />
    </div>
  );
}
