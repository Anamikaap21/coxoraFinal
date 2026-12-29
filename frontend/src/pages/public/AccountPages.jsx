import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageSquare, Calendar, ShieldCheck, Upload, Bell } from 'lucide-react';
import toast from 'react-hot-toast';
import { publicApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatDateTime, getApiError } from '../../utils/formatters';
import { PageLoader, EmptyState, StatusBadge } from '../../components/common/UI';
import PropertyCard from '../../components/properties/PropertyCard';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    mobile: user?.mobile || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    pinCode: user?.address?.pinCode || '',
  });
  const [saving, setSaving] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    publicApi
      .get('/users/notifications')
      .then((res) => setNotifications(res.data.data?.notifications || []))
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await publicApi.patch('/users/profile', {
        fullName: form.fullName,
        mobile: form.mobile,
        address: {
          street: form.street,
          city: form.city,
          state: form.state,
          pinCode: form.pinCode,
        },
      });
      setUser(data.data.user);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#EAE0CC] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">My Account</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal">My Profile</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={user?.role === 'owner' ? `Owner · ${user?.verificationStatus}` : 'Customer'} />
          <StatusBadge status={user?.accountStatus} />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <form onSubmit={handleSave} className="card-luxury space-y-4 p-6">
          <h2 className="font-serif text-xl font-semibold text-charcoal">Personal Details</h2>
          <div>
            <label className="label-luxury">Full Name</label>
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-luxury" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-luxury">Email (Read-Only)</label>
              <input disabled value={user?.email || ''} className="input-luxury bg-ivory" />
            </div>
            <div>
              <label className="label-luxury">Mobile Number</label>
              <input required pattern="[6-9][0-9]{9}" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="input-luxury" />
            </div>
          </div>
          <div>
            <label className="label-luxury">Address</label>
            <input value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} className="input-luxury" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-luxury" />
            <input placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-luxury" />
            <input placeholder="PIN Code" value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} className="input-luxury" />
          </div>
          <button type="submit" disabled={saving} className="btn-gold">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        <div className="card-luxury p-6">
          <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-charcoal">
            <Bell className="h-5 w-5 text-gold" /> Recent Notifications
          </h2>
          <div className="mt-4 max-h-96 space-y-3 overflow-y-auto pr-1 scrollbar-thin">
            {notifications.length === 0 ? (
              <p className="text-sm text-charcoal-muted">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div key={n._id} className="rounded-xl border border-[#F0E8D8] bg-ivory/60 p-3">
                  <p className="text-xs font-semibold text-charcoal">{n.title}</p>
                  <p className="mt-0.5 text-xs text-charcoal-muted">{n.message}</p>
                  <p className="mt-1 text-[10px] text-charcoal-muted/80">{formatDateTime(n.createdAt)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SavedPropertiesPage() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicApi
      .get('/favourites')
      .then((res) => setProperties(res.data.data?.properties || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading saved properties..." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-[#EAE0CC] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Favourites</p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal">Saved Properties</h1>
      </div>
      {properties.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No saved properties yet"
          description="Explore listings and tap the heart icon to save properties you love."
          action={<Link to="/properties" className="btn-gold">Explore Properties</Link>}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => (
            <PropertyCard key={p._id} property={p} />
          ))}
        </div>
      )}
    </div>
  );
}

export function MyEnquiriesPage() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicApi
      .get('/enquiries/my-enquiries')
      .then((res) => setEnquiries(res.data.data?.enquiries || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading enquiries..." />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-[#EAE0CC] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Activity</p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal">My Enquiries</h1>
      </div>
      {enquiries.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No enquiries submitted yet"
          description="Send an enquiry on any property to connect with Coxora Estate."
          action={<Link to="/properties" className="btn-gold">Browse Properties</Link>}
        />
      ) : (
        <div className="space-y-4">
          {enquiries.map((e) => (
            <div key={e._id} className="card-luxury flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-gold">{e.enquiryCode}</span>
                  <StatusBadge status={e.status} />
                  <span className="text-xs text-charcoal-muted">· {e.type}</span>
                </div>
                <h3 className="mt-1 font-serif text-lg font-semibold text-charcoal">
                  {e.property ? (
                    <Link to={`/properties/${e.property.slug}`} className="hover:text-gold">
                      {e.property.title}
                    </Link>
                  ) : (
                    'General Enquiry'
                  )}
                </h3>
                {e.message && <p className="mt-1 text-sm text-charcoal-muted">{e.message}</p>}
              </div>
              <p className="shrink-0 text-xs text-charcoal-muted">{formatDate(e.createdAt)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function MySiteVisitsPage() {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicApi
      .get('/site-visits/my-visits')
      .then((res) => setVisits(res.data.data?.siteVisits || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading site visits..." />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-[#EAE0CC] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Schedule</p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal">My Site Visits</h1>
      </div>
      {visits.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No site visits scheduled"
          description="Request a site visit from any property details page."
          action={<Link to="/properties" className="btn-gold">Browse Properties</Link>}
        />
      ) : (
        <div className="space-y-4">
          {visits.map((v) => (
            <div key={v._id} className="card-luxury flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-gold">{v.visitCode}</span>
                  <StatusBadge status={v.status} />
                </div>
                <h3 className="mt-1 font-serif text-lg font-semibold text-charcoal">
                  {v.property ? (
                    <Link to={`/properties/${v.property.slug}`} className="hover:text-gold">
                      {v.property.title}
                    </Link>
                  ) : (
                    'Property Visit'
                  )}
                </h3>
                <p className="mt-1 text-xs text-charcoal-muted">
                  Requested: {formatDate(v.preferredDate)} at {v.preferredTime}
                  {v.confirmedDate ? ` · Confirmed: ${formatDate(v.confirmedDate)} ${v.confirmedTime}` : ''}
                </p>
              </div>
              <p className="shrink-0 text-xs text-charcoal-muted">{formatDate(v.createdAt)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function VerificationStatusPage() {
  const { user, refreshUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applyForm, setApplyForm] = useState({
    ownerType: 'Individual',
    identityDocumentType: 'PAN Card',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    pinCode: user?.address?.pinCode || '',
    verificationConsent: false,
  });
  const [identityDoc, setIdentityDoc] = useState(null);
  const [addressProof, setAddressProof] = useState(null);
  const [businessDoc, setBusinessDoc] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const res = await publicApi.get('/users/verification-status');
      setData(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleApplyOrResubmit = async (e) => {
    e.preventDefault();
    const isResubmit = Boolean(data?.verification);
    if (!isResubmit && (!identityDoc || !addressProof)) {
      toast.error('Identity document and address proof are mandatory.');
      return;
    }
    if (!isResubmit && !applyForm.verificationConsent) {
      toast.error('Verification consent is required.');
      return;
    }

    const fd = new FormData();
    Object.entries(applyForm).forEach(([k, v]) => fd.append(k, String(v)));
    if (identityDoc) fd.append('identityDocument', identityDoc);
    if (addressProof) fd.append('addressProof', addressProof);
    if (businessDoc) fd.append('businessDocument', businessDoc);

    setSubmitting(true);
    try {
      if (isResubmit) {
        await publicApi.post('/users/resubmit-documents', fd);
        toast.success('Documents resubmitted for review.');
      } else {
        await publicApi.post('/users/apply-owner', fd);
        toast.success('Owner verification application submitted.');
      }
      await refreshUser();
      await load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader label="Checking verification status..." />;

  const status = data?.verificationStatus || 'Not Applicable';
  const ver = data?.verification;
  const needsForm = !ver || status === 'Rejected' || status === 'Resubmission Required';

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-[#EAE0CC] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Trust & Compliance</p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal">Owner Verification Status</h1>
      </div>

      <div className="card-luxury p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gold/10 text-gold">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-charcoal-muted">Current Status</p>
              <div className="mt-1">
                <StatusBadge status={status} />
              </div>
            </div>
          </div>
          {status === 'Approved' && (
            <Link to="/list-property" className="btn-gold">
              Submit a Property
            </Link>
          )}
        </div>

        {ver?.rejectionReason && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <strong>Admin Feedback:</strong> {ver.rejectionReason}
          </div>
        )}

        {status === 'Pending' && (
          <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
            Your documents have been received and are pending review by Coxora Estate administrators. Property submission will unlock automatically once approved.
          </p>
        )}

        {ver?.history?.length > 0 && (
          <div className="mt-6 border-t border-[#EFE8DA] pt-5">
            <h3 className="font-serif text-lg font-semibold text-charcoal">Verification History</h3>
            <ul className="mt-3 space-y-2 text-xs">
              {ver.history.map((h, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-2 rounded-lg bg-ivory px-3 py-2">
                  <span>
                    <strong>{h.action}</strong> {h.reason ? `— ${h.reason}` : ''}
                  </span>
                  <span className="text-charcoal-muted">{formatDateTime(h.timestamp)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {needsForm && (
          <form onSubmit={handleApplyOrResubmit} className="mt-8 space-y-4 border-t border-[#EFE8DA] pt-6">
            <h3 className="font-serif text-xl font-semibold text-charcoal">
              {ver ? 'Resubmit Verification Documents' : 'Apply to Become a Verified Property Owner'}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <select value={applyForm.ownerType} onChange={(e) => setApplyForm({ ...applyForm, ownerType: e.target.value })} className="input-luxury">
                <option value="Individual">Individual Owner</option>
                <option value="Builder">Builder / Developer</option>
                <option value="Agent">Real Estate Agent</option>
              </select>
              <select value={applyForm.identityDocumentType} onChange={(e) => setApplyForm({ ...applyForm, identityDocumentType: e.target.value })} className="input-luxury">
                <option value="PAN Card">PAN Card</option>
                <option value="Passport">Passport</option>
                <option value="Voter ID">Voter ID</option>
                <option value="Driving Licence">Driving Licence</option>
                <option value="Masked Aadhaar (Optional)">Masked Aadhaar (Optional)</option>
              </select>
            </div>
            <input required={!ver} placeholder="Complete Address" value={applyForm.street} onChange={(e) => setApplyForm({ ...applyForm, street: e.target.value })} className="input-luxury" />
            <div className="grid gap-3 sm:grid-cols-3">
              <input required={!ver} placeholder="City" value={applyForm.city} onChange={(e) => setApplyForm({ ...applyForm, city: e.target.value })} className="input-luxury" />
              <input required={!ver} placeholder="State" value={applyForm.state} onChange={(e) => setApplyForm({ ...applyForm, state: e.target.value })} className="input-luxury" />
              <input required={!ver} pattern="\d{6}" placeholder="PIN Code" value={applyForm.pinCode} onChange={(e) => setApplyForm({ ...applyForm, pinCode: e.target.value })} className="input-luxury" />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#D8C8A8] bg-ivory/60 p-4 text-center text-xs">
                <Upload className="mb-1 h-4 w-4 text-gold" />
                <span>{identityDoc ? identityDoc.name : 'Identity Doc *'}</span>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => setIdentityDoc(e.target.files?.[0] || null)} />
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#D8C8A8] bg-ivory/60 p-4 text-center text-xs">
                <Upload className="mb-1 h-4 w-4 text-gold" />
                <span>{addressProof ? addressProof.name : 'Address Proof *'}</span>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => setAddressProof(e.target.files?.[0] || null)} />
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#D8C8A8] bg-ivory/60 p-4 text-center text-xs">
                <Upload className="mb-1 h-4 w-4 text-gold" />
                <span>{businessDoc ? businessDoc.name : 'Business/Agent Doc'}</span>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => setBusinessDoc(e.target.files?.[0] || null)} />
              </label>
            </div>

            {!ver && (
              <label className="flex items-start gap-2 text-xs text-charcoal/85">
                <input type="checkbox" checked={applyForm.verificationConsent} onChange={(e) => setApplyForm({ ...applyForm, verificationConsent: e.target.checked })} className="mt-0.5 rounded border-gold text-gold" />
                I consent to Coxora Estate reviewing my submitted documents solely for verification.
              </label>
            )}

            <button type="submit" disabled={submitting} className="btn-gold">
              {submitting ? 'Submitting...' : ver ? 'Resubmit Documents' : 'Submit Verification Application'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
