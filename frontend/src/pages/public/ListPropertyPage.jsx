import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ShieldAlert, Upload, X, Star, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { publicApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSite } from '../../context/SiteContext';
import { AMENITIES_OPTIONS, getApiError } from '../../utils/formatters';
import { PageLoader, StatusBadge } from '../../components/common/UI';
import { usePageSEO } from '../../components/common/SEOHead';

export default function ListPropertyPage({ editMode = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading, isAuthenticated, isVerifiedOwner } = useAuth();
  const { categories } = useSite();

  usePageSEO({
    title: 'List Property in Noida | Coxora Estate',
    description:
      'List your home, flat, plot or commercial property in Noida with Coxora Estate. Submit property details for owner verification and moderated listing.',
    path: editMode && id ? `/my-listings/${encodeURIComponent(id)}/edit` : '/list-property',
    robots: editMode ? 'noindex,follow' : 'index,follow',
  });

  const [form, setForm] = useState({
    title: '',
    category: '',
    listingPurpose: 'For Sale',
    description: '',
    price: '',
    negotiable: false,
    address: '',
    city: '',
    state: '',
    locality: '',
    pinCode: '',
    area: '',
    areaUnit: 'Sq. Ft.',
    carpetArea: '',
    builtUpArea: '',
    plotArea: '',
    bedrooms: '',
    bathrooms: '',
    balconies: '',
    floorNumber: '',
    totalFloors: '',
    furnishingStatus: 'Semi-Furnished',
    facing: '',
    constructionStatus: 'Ready to Move',
    parking: '',
    possessionDate: '',
    reraNumber: '',
    videoUrl: '',
    amenities: [],
    ownershipDeclaration: false,
  });

  const [imageFiles, setImageFiles] = useState([]);
  const [coverIndex, setCoverIndex] = useState(0);
  const [docFiles, setDocFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [loadingListing, setLoadingListing] = useState(editMode);

  useEffect(() => {
    if (editMode && id && isAuthenticated) {
      publicApi
        .get(`/properties/my-listings/${id}`)
        .then((res) => {
          const p = res.data.data.property;
          setForm({
            title: p.title || '',
            category: p.category?._id || '',
            listingPurpose: p.listingPurpose || 'For Sale',
            description: p.description || '',
            price: p.price || '',
            negotiable: Boolean(p.negotiable),
            address: p.location?.address || '',
            city: p.location?.city || '',
            state: p.location?.state || '',
            locality: p.location?.locality || '',
            pinCode: p.location?.pinCode || '',
            area: p.specs?.area || '',
            areaUnit: p.specs?.areaUnit || 'Sq. Ft.',
            carpetArea: p.specs?.carpetArea || '',
            builtUpArea: p.specs?.builtUpArea || '',
            plotArea: p.specs?.plotArea || '',
            bedrooms: p.specs?.bedrooms ?? '',
            bathrooms: p.specs?.bathrooms ?? '',
            balconies: p.specs?.balconies ?? '',
            floorNumber: p.specs?.floorNumber || '',
            totalFloors: p.specs?.totalFloors || '',
            furnishingStatus: p.specs?.furnishingStatus || 'N/A',
            facing: p.specs?.facing || '',
            constructionStatus: p.specs?.constructionStatus || 'Ready to Move',
            parking: p.specs?.parking || '',
            possessionDate: p.specs?.possessionDate || '',
            reraNumber: p.specs?.reraNumber || '',
            videoUrl: p.videoUrl || '',
            amenities: p.amenities || [],
            ownershipDeclaration: true,
          });
        })
        .catch(() => toast.error('Could not load listing.'))
        .finally(() => setLoadingListing(false));
    }
  }, [editMode, id, isAuthenticated]);

  if (loading || loadingListing) return <PageLoader label="Preparing property submission..." />;

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold text-charcoal">List Your Property</h1>
        <p className="mt-3 text-sm text-charcoal-muted">
          List a home, flat, plot or commercial property with Coxora Estate. Property owners complete verification, submit listing details for review, and can publish once approved.
        </p>
        <ol className="mx-auto mt-5 max-w-sm space-y-2 text-left text-sm text-charcoal-muted">
          <li><span className="font-semibold text-charcoal">1.</span> Register and apply for property owner verification.</li>
          <li><span className="font-semibold text-charcoal">2.</span> Add the property location, specifications and photos.</li>
          <li><span className="font-semibold text-charcoal">3.</span> Submit the listing for Coxora Estate review.</li>
        </ol>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/login" state={{ from: '/list-property' }} className="btn-gold">Sign In</Link>
          <Link to="/register-owner" className="btn-outline-gold">Register as Owner</Link>
        </div>
      </div>
    );
  }

  if (user?.role === 'customer') {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="card-luxury p-8">
          <ShieldAlert className="mx-auto h-12 w-12 text-gold" />
          <h1 className="mt-4 font-serif text-2xl font-bold text-charcoal">
            Owner Verification Required
          </h1>
          <p className="mt-2 text-sm text-charcoal-muted">
            To protect buyers and tenants, only verified property owners may submit listings. Apply for owner verification in minutes.
          </p>
          <Link to="/verification-status" className="btn-gold mt-6">
            Apply for Owner Verification
          </Link>
        </div>
      </div>
    );
  }

  if (!isVerifiedOwner) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="card-luxury p-8">
          <ShieldAlert className="mx-auto h-12 w-12 text-amber-600" />
          <h1 className="mt-4 font-serif text-2xl font-bold text-charcoal">
            Verification Not Approved Yet
          </h1>
          <div className="mt-3">
            <StatusBadge status={user?.verificationStatus} />
          </div>
          <p className="mt-3 text-sm text-charcoal-muted">
            Only approved property owners can submit or edit listings. Check your verification status or resubmit documents if requested.
          </p>
          <Link to="/verification-status" className="btn-gold mt-6">
            View Verification Status
          </Link>
        </div>
      </div>
    );
  }

  const selectedCat = categories.find((c) => c._id === form.category);
  const showBedrooms = !selectedCat || selectedCat.hasBedrooms !== false;
  const showFloors = !selectedCat || selectedCat.hasFloorDetails !== false;
  const showFurnishing = !selectedCat || selectedCat.hasFurnishing !== false;

  const toggleAmenity = (am) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(am)
        ? prev.amenities.filter((a) => a !== am)
        : [...prev.amenities, am],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editMode && docFiles.length === 0) {
      toast.error('Please upload at least one mandatory property ownership document.');
      return;
    }
    if (!editMode && !form.ownershipDeclaration) {
      toast.error('Please confirm the ownership or authorization declaration.');
      return;
    }

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (k === 'amenities') fd.append(k, JSON.stringify(v));
      else fd.append(k, String(v));
    });
    fd.append('coverIndex', String(coverIndex));
    imageFiles.forEach((f) => fd.append('images', f));
    docFiles.forEach((f) => fd.append('ownershipDocuments', f));

    setSubmitting(true);
    try {
      if (editMode) {
        await publicApi.patch(`/properties/${id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Property updated successfully.');
      } else {
        await publicApi.post('/properties', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Property submitted for admin approval!');
      }
      navigate('/my-listings');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-[#EAE0CC] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Verified Owner Portal
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal">
          {editMode ? 'Edit Property Listing' : 'Submit a Property Listing'}
        </h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          All owner-submitted listings undergo administrative review before going live.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card-luxury space-y-6 p-6 sm:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label-luxury">Property Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Sunlit 3 BHK Residence with Park View" className="input-luxury" />
          </div>
          <div>
            <label className="label-luxury">Property Category *</label>
            <select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-luxury">
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-luxury">Listing Purpose *</label>
            <select value={form.listingPurpose} onChange={(e) => setForm({ ...form, listingPurpose: e.target.value })} className="input-luxury">
              <option value="For Sale">For Sale</option>
              <option value="For Rent">For Rent</option>
              <option value="For Lease">For Lease</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label-luxury">Description *</label>
          <textarea required rows="4" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-luxury" />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label-luxury">
              {form.listingPurpose === 'For Sale' ? 'Expected Price (₹) *' : 'Monthly Rent / Lease (₹) *'}
            </label>
            <input required type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input-luxury" />
          </div>
          <div>
            <label className="label-luxury">Area *</label>
            <input required type="number" min="1" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="input-luxury" />
          </div>
          <div>
            <label className="label-luxury">Area Unit</label>
            <select value={form.areaUnit} onChange={(e) => setForm({ ...form, areaUnit: e.target.value })} className="input-luxury">
              <option>Sq. Ft.</option>
              <option>Sq. Yd.</option>
              <option>Sq. M.</option>
              <option>Acres</option>
              <option>Bigha</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-charcoal">
          <input type="checkbox" checked={form.negotiable} onChange={(e) => setForm({ ...form, negotiable: e.target.checked })} className="rounded border-gold text-gold" />
          Price is negotiable
        </label>

        {/* Location */}
        <div className="border-t border-[#EFE8DA] pt-5">
          <h2 className="font-serif text-lg font-semibold text-charcoal">Location Details</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-luxury">Complete Address *</label>
              <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-luxury" />
            </div>
            <input required placeholder="City *" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-luxury" />
            <input required placeholder="State *" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-luxury" />
            <input placeholder="Locality" value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} className="input-luxury" />
            <input placeholder="PIN Code" value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} className="input-luxury" />
          </div>
        </div>

        {/* Conditional Specs */}
        <div className="border-t border-[#EFE8DA] pt-5">
          <h2 className="font-serif text-lg font-semibold text-charcoal">Specifications</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            {showBedrooms && (
              <>
                <input type="number" min="0" placeholder="Bedrooms (BHK)" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} className="input-luxury" />
                <input type="number" min="0" placeholder="Bathrooms" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} className="input-luxury" />
                <input type="number" min="0" placeholder="Balconies" value={form.balconies} onChange={(e) => setForm({ ...form, balconies: e.target.value })} className="input-luxury" />
              </>
            )}
            {showFloors && (
              <>
                <input placeholder="Floor Number" value={form.floorNumber} onChange={(e) => setForm({ ...form, floorNumber: e.target.value })} className="input-luxury" />
                <input placeholder="Total Floors" value={form.totalFloors} onChange={(e) => setForm({ ...form, totalFloors: e.target.value })} className="input-luxury" />
              </>
            )}
            {showFurnishing && (
              <select value={form.furnishingStatus} onChange={(e) => setForm({ ...form, furnishingStatus: e.target.value })} className="input-luxury">
                <option value="Unfurnished">Unfurnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Fully Furnished">Fully Furnished</option>
              </select>
            )}
            <select value={form.facing} onChange={(e) => setForm({ ...form, facing: e.target.value })} className="input-luxury">
              <option value="">Facing (Optional)</option>
              {['North', 'South', 'East', 'West', 'North-East', 'North-West', 'South-East', 'South-West'].map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            <select value={form.constructionStatus} onChange={(e) => setForm({ ...form, constructionStatus: e.target.value })} className="input-luxury">
              <option>Ready to Move</option>
              <option>Under Construction</option>
              <option>New Launch</option>
              <option>Resale</option>
              <option>N/A</option>
            </select>
            <input placeholder="Parking (e.g. 2 Covered)" value={form.parking} onChange={(e) => setForm({ ...form, parking: e.target.value })} className="input-luxury" />
            <input placeholder="RERA Number (if applicable)" value={form.reraNumber} onChange={(e) => setForm({ ...form, reraNumber: e.target.value })} className="input-luxury" />
            <input placeholder="Video URL (optional)" value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} className="input-luxury sm:col-span-2" />
          </div>
        </div>

        {/* Amenities */}
        <div className="border-t border-[#EFE8DA] pt-5">
          <h2 className="font-serif text-lg font-semibold text-charcoal">Amenities</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {AMENITIES_OPTIONS.map((am) => {
              const active = form.amenities.includes(am);
              return (
                <button
                  key={am}
                  type="button"
                  onClick={() => toggleAmenity(am)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-gold bg-gold text-white'
                      : 'border-[#E2D6BE] bg-white text-charcoal hover:border-gold'
                  }`}
                >
                  {am}
                </button>
              );
            })}
          </div>
        </div>

        {/* Property Images */}
        <div className="border-t border-[#EFE8DA] pt-5">
          <h2 className="font-serif text-lg font-semibold text-charcoal">Property Images</h2>
          <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#D8C8A8] bg-ivory/60 px-4 py-6 text-sm font-medium text-charcoal hover:border-gold">
            <Upload className="h-5 w-5 text-gold" />
            Upload Images (JPG, PNG, WEBP)
            <input
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(e) => setImageFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
            />
          </label>
          {imageFiles.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {imageFiles.map((file, idx) => (
                <div key={idx} className={`relative overflow-hidden rounded-xl border-2 ${idx === coverIndex ? 'border-gold' : 'border-transparent'}`}>
                  <img src={URL.createObjectURL(file)} alt="" className="h-24 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setCoverIndex(idx)}
                    className={`absolute bottom-1 left-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      idx === coverIndex ? 'bg-gold text-white' : 'bg-black/60 text-white'
                    }`}
                  >
                    <Star className="inline h-2.5 w-2.5" /> {idx === coverIndex ? 'Cover' : 'Set Cover'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute right-1 top-1 rounded-full bg-rose-600 p-1 text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Private Ownership Documents */}
        <div className="border-t border-[#EFE8DA] pt-5">
          <h2 className="font-serif text-lg font-semibold text-charcoal">
            Ownership Documents {!editMode && <span className="text-rose-600">*</span>}
          </h2>
          <p className="mt-1 text-xs text-charcoal-muted">
            Kept strictly private for admin verification only. Never displayed publicly.
          </p>
          <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#D8C8A8] bg-ivory/60 px-4 py-4 text-xs font-medium text-charcoal hover:border-gold">
            <FileText className="h-4 w-4 text-gold" />
            Upload Title Deed / Ownership Proof (PDF, JPG, PNG)
            <input
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => setDocFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
            />
          </label>
          {docFiles.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs">
              {docFiles.map((d, i) => (
                <li key={i} className="flex items-center justify-between rounded bg-ivory px-3 py-1.5">
                  <span className="truncate">{d.name}</span>
                  <button type="button" onClick={() => setDocFiles((prev) => prev.filter((_, idx) => idx !== i))} className="text-rose-600">
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <label className="flex items-start gap-2 text-xs text-charcoal/85">
          <input
            type="checkbox"
            checked={form.ownershipDeclaration}
            onChange={(e) => setForm({ ...form, ownershipDeclaration: e.target.checked })}
            className="mt-0.5 rounded border-gold text-gold"
          />
          I declare that I am the rightful owner or legally authorized representative for this property and that all submitted information is accurate.
        </label>

        <button type="submit" disabled={submitting} className="btn-gold w-full">
          {submitting
            ? 'Submitting...'
            : editMode
            ? 'Save Property Updates'
            : 'Submit Property for Approval'}
        </button>
      </form>
    </div>
  );
}
