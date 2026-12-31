import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Star, ArrowLeft, ArrowRight, Trash2, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/api';
import { useSite } from '../../context/SiteContext';
import {
  AMENITIES_OPTIONS,
  getApiError,
  resolveMediaUrl,
  handleMediaError,
} from '../../utils/formatters';
import { PageLoader } from '../../components/common/UI';

export default function AdminPropertyFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { categories } = useSite();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [removedImageIds, setRemovedImageIds] = useState([]);
  const [coverImageId, setCoverImageId] = useState('');
  const [imageFiles, setImageFiles] = useState([]);
  const [newSectionTitle, setNewSectionTitle] = useState('');

  const [form, setForm] = useState({
    title: '',
    projectName: '',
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
    bedrooms: '',
    bathrooms: '',
    balconies: '',
    floorNumber: '',
    totalFloors: '',
    furnishingStatus: 'N/A',
    facing: '',
    constructionStatus: 'N/A',
    availabilityStatus: 'Contact for Details',
    parking: '',
    reraNumber: '',
    imageUrls: '',
    amenities: [],
    specificationTemplate: '',
    structuredSpecifications: [],
    extraSpecificationsText: '',
    extraSpecificationsNote: '',
    isFeatured: false,
    isVerifiedListing: true,
    publishImmediately: true,
  });

  useEffect(() => {
    adminApi
      .get('/admin/specification-templates')
      .then((res) => setTemplates(res.data.data?.templates || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    adminApi
      .get(`/admin/properties/${id}`)
      .then((res) => {
        const p = res.data.data.property;
        const ordered = [...(p.images || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setExistingImages(ordered);
        const cov = ordered.find((i) => i.isCover) || ordered[0];
        setCoverImageId(cov ? String(cov._id) : '');

        setForm({
          title: p.title || '',
          projectName: p.projectName || '',
          category: p.category?._id || '',
          listingPurpose: p.listingPurpose || 'For Sale',
          description: p.description || '',
          price: p.price ?? '',
          negotiable: Boolean(p.negotiable),
          address: p.location?.address || '',
          city: p.location?.city || '',
          state: p.location?.state || '',
          locality: p.location?.locality || '',
          pinCode: p.location?.pinCode || '',
          area: p.specs?.area ?? '',
          areaUnit: p.specs?.areaUnit || 'Sq. Ft.',
          bedrooms: p.specs?.bedrooms ?? '',
          bathrooms: p.specs?.bathrooms ?? '',
          balconies: p.specs?.balconies ?? '',
          floorNumber: p.specs?.floorNumber || '',
          totalFloors: p.specs?.totalFloors || '',
          furnishingStatus: p.specs?.furnishingStatus || 'N/A',
          facing: p.specs?.facing || '',
          constructionStatus: p.specs?.constructionStatus || 'N/A',
          availabilityStatus: p.availabilityStatus || 'Contact for Details',
          parking: p.specs?.parking || '',
          reraNumber: p.specs?.reraNumber || '',
          imageUrls: '',
          amenities: p.amenities || [],
          specificationTemplate: p.specificationTemplate?._id || p.specificationTemplate || '',
          structuredSpecifications: p.structuredSpecifications || [],
          extraSpecificationsText: (p.extraSpecifications || []).join('\n'),
          extraSpecificationsNote: p.extraSpecificationsNote || '',
          isFeatured: Boolean(p.isFeatured),
          isVerifiedListing: Boolean(p.isVerifiedListing),
          publishImmediately: p.publicationStatus === 'Published',
        });
      })
      .catch((err) => toast.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  if (loading) return <PageLoader label="Loading property..." />;

  const applyTemplate = (tplId) => {
    const tpl = templates.find((t) => t._id === tplId);
    setForm((prev) => ({
      ...prev,
      specificationTemplate: tplId,
      ...(tpl
        ? {
            structuredSpecifications: tpl.sections.map((s) => ({ ...s, items: [...(s.items || [])] })),
            extraSpecificationsText: (tpl.extraSpecifications || []).join('\n'),
            extraSpecificationsNote: tpl.extraNote || prev.extraSpecificationsNote,
          }
        : {}),
    }));
    if (tpl) toast.success(`Applied "${tpl.name}" template.`);
  };

  const updateSectionItems = (idx, text) => {
    setForm((prev) => {
      const next = [...prev.structuredSpecifications];
      next[idx] = {
        ...next[idx],
        items: text
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      };
      return { ...prev, structuredSpecifications: next };
    });
  };

  const addCustomSection = () => {
    const title = newSectionTitle.trim();
    if (!title) return;
    setForm((prev) => ({
      ...prev,
      structuredSpecifications: [
        ...prev.structuredSpecifications,
        {
          key: title.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
          title,
          icon: 'CheckCircle2',
          items: [],
          order: prev.structuredSpecifications.length + 1,
        },
      ],
    }));
    setNewSectionTitle('');
  };

  const moveImage = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= existingImages.length) return;
    const next = [...existingImages];
    [next[idx], next[target]] = [next[target], next[idx]];
    setExistingImages(next);
  };

  const removeExistingImage = (imgId) => {
    setExistingImages((prev) => prev.filter((i) => String(i._id) !== String(imgId)));
    setRemovedImageIds((prev) => [...prev, String(imgId)]);
  };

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
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (k === 'amenities') fd.append(k, JSON.stringify(v));
      else if (k === 'structuredSpecifications') fd.append(k, JSON.stringify(v));
      else if (k === 'extraSpecificationsText') {
        fd.append(
          'extraSpecifications',
          JSON.stringify(
            String(v || '')
              .split('\n')
              .map((l) => l.trim())
              .filter(Boolean)
          )
        );
      } else {
        fd.append(k, String(v ?? ''));
      }
    });

    if (isEdit) {
      fd.append('imageOrder', JSON.stringify(existingImages.map((i) => String(i._id))));
      if (removedImageIds.length) fd.append('removeImageIds', JSON.stringify(removedImageIds));
      if (coverImageId) fd.append('coverImageId', coverImageId);
    }

    imageFiles.forEach((f) => fd.append('images', f));

    setSaving(true);
    try {
      if (isEdit) {
        await adminApi.patch(`/admin/properties/${id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Property updated.');
      } else {
        await adminApi.post('/admin/properties', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Property created successfully.');
      }
      navigate('/admin/properties');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="font-serif text-3xl font-bold text-charcoal">
        {isEdit ? 'Edit Property' : 'Add New Property'}
      </h1>
      <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-[#EAE0CC] bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label-luxury">Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-luxury" />
          </div>
          <div>
            <label className="label-luxury">Project Name</label>
            <input placeholder="e.g. Home 2, Home 4" value={form.projectName} onChange={(e) => setForm({ ...form, projectName: e.target.value })} className="input-luxury" />
          </div>
          <div>
            <label className="label-luxury">Category *</label>
            <select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-luxury">
              <option value="">Select Category</option>
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-luxury">Purpose *</label>
            <select value={form.listingPurpose} onChange={(e) => setForm({ ...form, listingPurpose: e.target.value })} className="input-luxury">
              <option>For Sale</option>
              <option>For Rent</option>
              <option>For Lease</option>
              <option>Pending Confirmation</option>
            </select>
          </div>
          <div>
            <label className="label-luxury">Availability Status</label>
            <select value={form.availabilityStatus} onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })} className="input-luxury">
              <option>Contact for Details</option>
              <option>Available</option>
              <option>Ready to Move</option>
              <option>Under Construction</option>
              <option>Reserved</option>
              <option>Sold</option>
              <option>Rented</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label-luxury">Description *</label>
            <textarea required rows="4" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-luxury" />
          </div>
          <div>
            <label className="label-luxury">Price (₹) — Leave blank for "Price on Request"</label>
            <input type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input-luxury" />
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="label-luxury">Area</label>
              <input type="number" min="0" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="input-luxury" />
            </div>
            <select value={form.areaUnit} onChange={(e) => setForm({ ...form, areaUnit: e.target.value })} className="input-luxury !w-28">
              <option>Sq. Ft.</option><option>Sq. Yd.</option><option>Sq. M.</option><option>Acres</option>
            </select>
          </div>
          <input placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-luxury sm:col-span-2" />
          <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-luxury" />
          <input placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-luxury" />
          <input placeholder="Locality" value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} className="input-luxury" />
          <input placeholder="PIN Code" value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} className="input-luxury" />
          <input type="number" placeholder="Bedrooms (BHK)" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} className="input-luxury" />
          <input type="number" placeholder="Bathrooms" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} className="input-luxury" />
          <input placeholder="Floor Number" value={form.floorNumber} onChange={(e) => setForm({ ...form, floorNumber: e.target.value })} className="input-luxury" />
          <input placeholder="Total Floors" value={form.totalFloors} onChange={(e) => setForm({ ...form, totalFloors: e.target.value })} className="input-luxury" />
        </div>

        {/* EXISTING PHOTOS MANAGER (REORDER / COVER / REMOVE) */}
        {isEdit && existingImages.length > 0 && (
          <div className="border-t border-[#EFE8DA] pt-5">
            <h2 className="font-serif text-lg font-semibold text-charcoal">
              Manage Property Photos ({existingImages.length})
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {existingImages.map((img, idx) => {
                const isCov = String(img._id) === coverImageId;
                return (
                  <div
                    key={img._id}
                    className={`overflow-hidden rounded-xl border-2 bg-ivory ${
                      isCov ? 'border-gold' : 'border-[#EAE0CC]'
                    }`}
                  >
                    <img
                      src={resolveMediaUrl(img.thumbnailUrl || img.url)}
                      alt={img.alt || ''}
                      onError={handleMediaError}
                      className="h-24 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-1 p-1.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setCoverImageId(String(img._id))}
                        className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-semibold ${
                          isCov ? 'bg-gold text-white' : 'bg-white text-charcoal'
                        }`}
                      >
                        <Star className="h-2.5 w-2.5" /> {isCov ? 'Cover' : 'Set'}
                      </button>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => moveImage(idx, -1)} className="rounded bg-white p-0.5"><ArrowLeft className="h-3 w-3" /></button>
                        <button type="button" onClick={() => moveImage(idx, 1)} className="rounded bg-white p-0.5"><ArrowRight className="h-3 w-3" /></button>
                        <button type="button" onClick={() => removeExistingImage(img._id)} className="rounded bg-rose-50 p-0.5 text-rose-600"><Trash2 className="h-3 w-3" /></button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ADD NEW IMAGES */}
        <div className="border-t border-[#EFE8DA] pt-5">
          <label className="label-luxury">Upload Additional Photos</label>
          <input type="file" multiple accept=".jpg,.jpeg,.png,.webp" onChange={(e) => setImageFiles(Array.from(e.target.files || []))} className="input-luxury" />
          <input placeholder="Or paste image URLs (comma-separated)" value={form.imageUrls} onChange={(e) => setForm({ ...form, imageUrls: e.target.value })} className="input-luxury mt-2" />
        </div>

        {/* SPECIFICATION TEMPLATES & CUSTOM SPECS */}
        <div className="border-t border-[#EFE8DA] pt-5 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-serif text-lg font-semibold text-charcoal">
                Property Specifications
              </h2>
              <p className="text-xs text-charcoal-muted">
                Choose a reusable template or customize sections below. Edits here will not overwrite shared templates.
              </p>
            </div>
            <select
              value={form.specificationTemplate}
              onChange={(e) => applyTemplate(e.target.value)}
              className="input-luxury !w-auto"
            >
              <option value="">Select Spec Template...</option>
              {templates.map((t) => (
                <option key={t._id} value={t._id}>{t.name}</option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {form.structuredSpecifications.map((sec, idx) => (
              <div key={sec.key || idx} className="rounded-xl border border-[#ECE4D3] bg-ivory/60 p-3">
                <p className="mb-1.5 text-xs font-semibold text-charcoal">{sec.title}</p>
                <textarea
                  rows="3"
                  value={(sec.items || []).join('\n')}
                  onChange={(e) => updateSectionItems(idx, e.target.value)}
                  placeholder="One specification point per line"
                  className="input-luxury text-xs"
                />
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              placeholder="Add custom specification category title..."
              value={newSectionTitle}
              onChange={(e) => setNewSectionTitle(e.target.value)}
              className="input-luxury"
            />
            <button type="button" onClick={addCustomSection} className="btn-outline-gold shrink-0">
              <Plus className="h-4 w-4" /> Add Section
            </button>
          </div>

          <div>
            <label className="label-luxury">Extra Specifications (one per line)</label>
            <textarea
              rows="3"
              value={form.extraSpecificationsText}
              onChange={(e) => setForm({ ...form, extraSpecificationsText: e.target.value })}
              className="input-luxury text-xs"
            />
          </div>
        </div>

        {/* Amenities */}
        <div>
          <label className="label-luxury">Amenities</label>
          <div className="flex flex-wrap gap-2">
            {AMENITIES_OPTIONS.map((am) => (
              <button
                key={am}
                type="button"
                onClick={() => toggleAmenity(am)}
                className={`rounded-full border px-3 py-1 text-xs ${
                  form.amenities.includes(am) ? 'border-gold bg-gold text-white' : 'border-[#E2D6BE]'
                }`}
              >
                {am}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
            Featured Property
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.isVerifiedListing} onChange={(e) => setForm({ ...form, isVerifiedListing: e.target.checked })} />
            Verified Listing Badge
          </label>
          {!isEdit && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.publishImmediately} onChange={(e) => setForm({ ...form, publishImmediately: e.target.checked })} />
              Publish Immediately
            </label>
          )}
        </div>

        <button type="submit" disabled={saving} className="btn-gold">
          {saving ? 'Saving...' : isEdit ? 'Update Property' : 'Create Property'}
        </button>
      </form>
    </div>
  );
}
