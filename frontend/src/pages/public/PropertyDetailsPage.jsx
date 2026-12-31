import { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Heart,
  Share2,
  BadgeCheck,
  PhoneCall,
  Calendar,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle2,
  Sparkles,
  Building2,
  Sofa,
  UtensilsCrossed,
  BedDouble,
  BedSingle,
  Sun,
  Bath,
  DoorOpen,
  Footprints,
  Zap,
  ArrowUpDown,
  Images,
  Info,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { publicApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  formatINR,
  formatFullINR,
  resolveMediaUrl,
  getApiError,
  handleMediaError,
} from '../../utils/formatters';
import { PageLoader, Modal, StatusBadge } from '../../components/common/UI';
import { usePageSEO } from '../../components/common/SEOHead';
import WhatsAppIcon from '../../components/common/WhatsAppIcon';
import { OFFICIAL_CONTACTS } from '../../config/contact';
import PropertyCard from '../../components/properties/PropertyCard';

const SPEC_ICON_MAP = {
  Building2,
  Sofa,
  UtensilsCrossed,
  BedDouble,
  BedSingle,
  Sun,
  Bath,
  DoorOpen,
  Footprints,
  Zap,
  ArrowUpDown,
  Sparkles,
  CheckCircle2,
};

export default function PropertyDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, favouriteIds, toggleFavourite } = useAuth();

  const [property, setProperty] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef(null);

  const [modalMode, setModalMode] = useState(null); // 'Enquiry' | 'Callback' | 'Visit'
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    message: '',
    preferredContactMethod: 'Phone Call',
    preferredDate: '',
    preferredTime: '11:00 AM',
  });
  const propertyLocation = [
    property?.location?.locality,
    property?.location?.city,
    property?.location?.state,
  ].filter(Boolean).join(', ');
  const transactionLabel = property?.listingPurpose === 'For Rent'
    ? 'for rent'
    : property?.listingPurpose === 'For Lease'
    ? 'for lease'
    : property?.listingPurpose === 'For Sale'
    ? 'for sale'
    : 'property listing';
  const sectorFromLocality = property?.location?.locality?.match(/\bSector\s+\d+[A-Za-z]?\b/i)?.[0];
  const sectorFromTitle = property?.title?.match(/\bSector\s+\d+[A-Za-z]?(?:,\s*[A-Z][A-Za-z]+)?/i)?.[0];
  const seoLocation = property
    ? sectorFromLocality && property.location?.city
      ? `${sectorFromLocality}, ${property.location.city}`
      : [property.location?.locality, property.location?.city].filter(Boolean).join(', ') ||
        sectorFromTitle ||
        ''
    : '';
  const propertyType =
    property?.title?.match(/\b(flat|apartment|plot|villa|house|office|shop|land)\b/i)?.[0] ||
    (property?.category?.name?.toLowerCase().includes('apartment') ? 'Apartment' : 'Property');
  const bedroomLabel = property?.specs?.bedrooms ? `${property.specs.bedrooms} BHK ` : '';
  const titleIncludesTransaction = /\bfor\s+(sale|rent|lease)\b/i.test(property?.title || '');
  const titleIncludesCity = Boolean(
    property?.location?.city &&
      property.title?.toLowerCase().includes(property.location.city.toLowerCase())
  );
  const coverImage = property?.images?.find((img) => img.isCover) || property?.images?.[0];
  const propertyCanonicalUrl = `https://coxoraestate.com/properties/${encodeURIComponent(slug)}`;
  const propertyDescription = property
    ? `${property.title}${titleIncludesTransaction ? '' : ` ${transactionLabel}`}${
        propertyLocation && !titleIncludesCity ? ` in ${propertyLocation}` : ''
      }. ${property.description || ''}`
    : 'View verified property details, specifications, photos and enquiry options from Coxora Estate.';

  usePageSEO({
    title: property
      ? `${bedroomLabel}${propertyType} ${transactionLabel}${
          seoLocation ? ` in ${seoLocation}` : ''
        } | Coxora Estate`
      : 'Property Listing | Coxora Estate',
    description: propertyDescription.replace(/\s+/g, ' ').slice(0, 157).trimEnd(),
    path: `/properties/${encodeURIComponent(slug)}`,
    robots: property ? 'index,follow' : 'noindex,follow',
    ogType: 'article',
    image: coverImage?.url,
    imageAlt: coverImage?.alt || property?.title || 'Coxora Estate property',
    schema: property
      ? {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: 'https://coxoraestate.com/',
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Properties',
              item: 'https://coxoraestate.com/properties',
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: property.title,
              item: propertyCanonicalUrl,
            },
          ],
        }
      : undefined,
  });

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      fullName: user?.fullName || prev.fullName,
      mobile: user?.mobile || prev.mobile,
    }));
  }, [user]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await publicApi.get(`/properties/${slug}`);
        setProperty(data.data.property);
        setRelated(data.data.relatedProperties || []);
        setActiveImg(0);
      } catch {
        setProperty(null);
      } finally {
        setLoading(false);
      }
    };
    load();
    window.scrollTo(0, 0);
  }, [slug]);

  const sortedImages = (() => {
    if (!property?.images?.length) {
      return [{ url: resolveMediaUrl(''), thumb: resolveMediaUrl(''), alt: 'Property', caption: '' }];
    }
    const ordered = [...property.images].sort((a, b) => {
      if (a.isCover && !b.isCover) return -1;
      if (!a.isCover && b.isCover) return 1;
      return (a.order ?? 0) - (b.order ?? 0);
    });
    return ordered.map((img, i) => ({
      url: resolveMediaUrl(img.url),
      thumb: resolveMediaUrl(img.thumbnailUrl || img.url),
      alt: img.alt || `${property.title} — Photo ${i + 1}`,
      caption: img.caption || '',
    }));
  })();

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') setActiveImg((i) => (i + 1) % sortedImages.length);
      if (e.key === 'ArrowLeft') setActiveImg((i) => (i === 0 ? sortedImages.length - 1 : i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, sortedImages.length]);

  const onTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };
  const onTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) setActiveImg((i) => (i + 1) % sortedImages.length);
      else setActiveImg((i) => (i === 0 ? sortedImages.length - 1 : i - 1));
    }
    touchStartX.current = null;
  };

  if (loading) return <PageLoader label="Loading property details..." />;
  if (!property) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-serif text-3xl font-bold text-charcoal">Property Not Found</h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          This listing may have been removed or is no longer publicly available.
        </p>
        <Link to="/properties" className="btn-gold mt-6">
          Browse Properties
        </Link>
      </div>
    );
  }

  const isSaved = favouriteIds.includes(String(property._id));
  const cat = property.category || {};
  const locationText = [
    property.location?.address,
    property.location?.locality,
    property.location?.city,
    property.location?.state,
    property.location?.pinCode,
  ]
    .filter(Boolean)
    .join(', ');

  const handleSave = async () => {
    try {
      const res = await toggleFavourite(property._id);
      if (res.requiresAuth) {
        toast.error('Please log in to save properties.');
        navigate('/login');
        return;
      }
      toast.success(res.saved ? 'Saved to your favourites.' : 'Removed from favourites.');
    } catch {
      toast.error('Could not update favourites.');
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: property.title, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Property link copied to clipboard.');
      }
    } catch {
      // cancelled
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (modalMode === 'Visit') {
        await publicApi.post('/site-visits', {
          propertyId: property._id,
          preferredDate: form.preferredDate,
          preferredTime: form.preferredTime,
          fullName: form.fullName,
          mobile: form.mobile,
          message: form.message,
        });
        toast.success('Site visit request submitted. Our team will confirm shortly.');
      } else {
        await publicApi.post('/enquiries', {
          propertyId: property._id,
          type: modalMode === 'Callback' ? 'Callback' : 'Enquiry',
          fullName: form.fullName,
          mobile: form.mobile,
          interestedPropertyType: property.title,
          message: form.message,
          preferredContactMethod: form.preferredContactMethod,
        });
        toast.success(
          modalMode === 'Callback'
            ? 'Callback request received.'
            : 'Your enquiry has been sent successfully.'
        );
      }
      setModalMode(null);
      setForm((prev) => ({ ...prev, message: '' }));
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const specRows = [
    { label: 'Property Type', value: cat.name },
    property.projectName ? { label: 'Project Name', value: property.projectName } : null,
    { label: 'Listing Purpose', value: property.listingPurpose },
    property.specs?.area
      ? {
          label: 'Area',
          value: `${property.specs.area.toLocaleString('en-IN')} ${property.specs.areaUnit || 'Sq. Ft.'}`,
        }
      : { label: 'Area', value: 'Contact for Details' },
    cat.hasBedrooms !== false && property.specs?.bedrooms != null
      ? { label: 'Configuration', value: `${property.specs.bedrooms} BHK` }
      : null,
    cat.hasBedrooms !== false && property.specs?.bathrooms != null
      ? { label: 'Bathrooms', value: property.specs.bathrooms }
      : null,
    cat.hasBedrooms !== false && property.specs?.balconies != null
      ? { label: 'Balconies', value: property.specs.balconies }
      : null,
    property.specs?.floorNumber ? { label: 'Floor Number', value: property.specs.floorNumber } : null,
    property.specs?.totalFloors ? { label: 'Total Floors', value: property.specs.totalFloors } : null,
    cat.hasFurnishing !== false && property.specs?.furnishingStatus && property.specs.furnishingStatus !== 'N/A'
      ? { label: 'Furnishing', value: property.specs.furnishingStatus }
      : null,
    property.specs?.facing ? { label: 'Facing', value: property.specs.facing } : null,
    property.specs?.parking ? { label: 'Parking', value: property.specs.parking } : null,
    property.specs?.constructionStatus && property.specs.constructionStatus !== 'N/A'
      ? { label: 'Construction Status', value: property.specs.constructionStatus }
      : null,
    property.specs?.reraNumber ? { label: 'RERA Registration', value: property.specs.reraNumber } : null,
  ].filter(Boolean);

  const structuredSpecs = (property.structuredSpecifications || []).filter((section) => {
    if (property.specs?.bedrooms === 1 && section.key === 'other_bedrooms') return false;
    return section.items?.length > 0;
  });

  const extraSpecs = property.extraSpecifications || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-5 flex flex-wrap items-center gap-2 text-xs text-charcoal-muted">
        <Link to="/" className="hover:text-gold">Home</Link>
        <span>/</span>
        <Link to="/properties" className="hover:text-gold">Properties</Link>
        <span>/</span>
        <span className="truncate font-medium text-charcoal">{property.title}</span>
      </nav>

      {/* Title Header */}
      <div className="flex flex-col justify-between gap-4 pb-6 lg:flex-row lg:items-end">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-charcoal px-3 py-1 text-xs font-semibold text-white">
              {property.listingPurpose}
            </span>
            <StatusBadge status={property.availabilityStatus} />
            {property.isVerifiedListing && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified Listing
              </span>
            )}
          </div>
          <h1 className="font-serif text-2xl font-bold text-charcoal sm:text-4xl">
            {property.title}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-charcoal-muted">
            <MapPin className="h-4 w-4 text-gold" />
            {locationText || 'Location details available on request'}
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 lg:items-end">
          <div className="text-3xl font-bold text-gold">
            {formatINR(property.price, property.listingPurpose)}
          </div>
          {property.price ? (
            <p className="text-xs text-charcoal-muted">
              {formatFullINR(property.price)} {property.negotiable ? '· Negotiable' : ''}
            </p>
          ) : (
            <p className="text-xs text-charcoal-muted">Contact Coxora Estate for pricing</p>
          )}
          <div className="mt-1 flex gap-2">
            <button type="button" onClick={handleSave} className="btn-outline-gold !px-3.5 !py-1.5 text-xs">
              <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
              {isSaved ? 'Saved' : 'Save'}
            </button>
            <button type="button" onClick={handleShare} className="btn-outline-gold !px-3.5 !py-1.5 text-xs">
              <Share2 className="h-3.5 w-3.5" /> Share
            </button>
          </div>
        </div>
      </div>

      {/* Modern Multi-Photo Gallery Grid */}
      <div className="grid gap-3 md:grid-cols-4 md:grid-rows-2">
        <div
          onClick={() => {
            setActiveImg(0);
            setLightboxOpen(true);
          }}
          className="group relative h-[300px] cursor-pointer overflow-hidden rounded-2xl bg-beige md:col-span-2 md:row-span-2 md:h-[460px]"
        >
          <img
            src={sortedImages[0].url}
            alt={sortedImages[0].alt}
            onError={handleMediaError}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
          <span className="absolute bottom-3 left-3 rounded-full bg-black/65 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
            {sortedImages[0].caption || 'Cover View'}
          </span>
        </div>

        {sortedImages.slice(1, 5).map((img, i) => {
          const idx = i + 1;
          const isLastPreview = i === 3 && sortedImages.length > 5;
          return (
            <div
              key={idx}
              onClick={() => {
                setActiveImg(idx);
                setLightboxOpen(true);
              }}
              className="group relative hidden h-[224px] cursor-pointer overflow-hidden rounded-2xl bg-beige md:block"
            >
              <img
                src={img.thumb}
                alt={img.alt}
                loading="lazy"
                onError={handleMediaError}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              {isLastPreview && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-sm font-semibold text-white backdrop-blur-[1px]">
                  <Images className="mr-2 h-4 w-4" /> +{sortedImages.length - 5} more
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Supporting Thumbnail Strip + View All Photos */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="scrollbar-thin flex gap-2 overflow-x-auto pb-1">
          {sortedImages.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setActiveImg(idx);
                setLightboxOpen(true);
              }}
              className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                idx === activeImg ? 'border-gold' : 'border-transparent opacity-80 hover:opacity-100'
              }`}
            >
              <img
                src={img.thumb}
                alt={img.alt}
                loading="lazy"
                onError={handleMediaError}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          className="btn-outline-gold !px-4 !py-2 text-xs"
        >
          <Images className="h-4 w-4" /> View All Photos ({sortedImages.length})
        </button>
      </div>

      {/* Main Content + Sticky Enquiry Box */}
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          <div className="card-luxury p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-semibold text-charcoal">Property Overview</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-charcoal/85">
              {property.description}
            </p>
            <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {specRows.map((row) => (
                <div key={row.label} className="rounded-xl border border-[#EFE8DA] bg-ivory/70 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
                    {row.label}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-charcoal">{row.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* STRUCTURED SPECIFICATIONS */}
          {structuredSpecs.length > 0 && (
            <div className="card-luxury p-6 sm:p-8">
              <div className="mb-6">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                  Architectural & Interior Details
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-charcoal sm:text-3xl">
                  Property Specifications
                </h2>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {structuredSpecs.map((section) => {
                  const Icon = SPEC_ICON_MAP[section.icon] || CheckCircle2;
                  return (
                    <div
                      key={section.key}
                      className="rounded-2xl border border-[#ECE4D3] bg-ivory/60 p-5 transition hover:border-gold/50"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-bronze">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="font-serif text-lg font-semibold text-charcoal">
                          {section.title}
                        </h3>
                      </div>
                      <ul className="mt-3.5 space-y-2 text-sm text-charcoal/85">
                        {section.items.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>

              {extraSpecs.length > 0 && (
                <div className="mt-6 rounded-2xl border border-gold/40 bg-beige/40 p-5">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="h-5 w-5 text-bronze" />
                    <h3 className="font-serif text-lg font-semibold text-charcoal">
                      Extra Specifications
                    </h3>
                  </div>
                  <ul className="mt-3 grid gap-2 text-sm text-charcoal/90 sm:grid-cols-2">
                    {extraSpecs.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-bronze" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  {property.extraSpecificationsNote && (
                    <p className="mt-3 flex items-start gap-1.5 text-xs text-charcoal-muted">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                      {property.extraSpecificationsNote}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {property.amenities?.length > 0 && (
            <div className="card-luxury p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-semibold text-charcoal">Amenities</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {property.amenities.map((am) => (
                  <div key={am} className="flex items-center gap-2 text-sm text-charcoal/85">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-gold" />
                    <span>{am}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Enquiry Box */}
        <aside id="enquire" className="lg:sticky lg:top-24 lg:self-start">
          <div className="card-luxury space-y-4 p-6">
            <h3 className="font-serif text-xl font-semibold text-charcoal">
              Interested in this property?
            </h3>
            <p className="text-xs leading-relaxed text-charcoal-muted">
              Connect with Coxora Estate for pricing, exact floor availability, or a guided site visit.
            </p>
            <button type="button" onClick={() => setModalMode('Enquiry')} className="btn-gold w-full">
              <MessageSquare className="h-4 w-4" /> Enquire Now
            </button>
            <button type="button" onClick={() => setModalMode('Visit')} className="btn-outline-gold w-full">
              <Calendar className="h-4 w-4" /> Schedule Site Visit
            </button>
            <button type="button" onClick={() => setModalMode('Callback')} className="btn-dark w-full">
              <PhoneCall className="h-4 w-4" /> Request Callback
            </button>

            <div className="space-y-2 border-t border-[#EFE8DA] pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-mutedbrown">
                Call or WhatsApp Directly
              </p>
              {OFFICIAL_CONTACTS.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-lg border border-[#E6DAC4] bg-ivory/70 px-3 py-2 text-xs font-semibold"
                >
                  <a href={c.tel} className="text-charcoal transition hover:text-bronze">
                    {c.display}
                  </a>
                  <a
                    href={c.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Chat on WhatsApp with ${c.display}`}
                  >
                    <WhatsAppIcon className="h-4 w-4" color="#25D366" />
                  </a>
                </div>
              ))}
            </div>

            <div className="border-t border-[#EFE8DA] pt-4 text-xs text-charcoal-muted">
              <p>Property Code: <strong className="text-charcoal">{property.propertyCode}</strong></p>
              <p className="mt-1">All photographs shown are original images for this specific unit.</p>
            </div>
          </div>
        </aside>
      </div>

      {/* Related Properties */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-[#EAE0CC] pt-12">
          <h2 className="font-serif text-2xl font-bold text-charcoal sm:text-3xl">
            Related Properties
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {related.slice(0, 3).map((p) => (
              <PropertyCard key={p._id} property={p} />
            ))}
          </div>
        </section>
      )}

      {/* Enquiry / Callback / Site Visit Modal */}
      <Modal
        open={Boolean(modalMode)}
        onClose={() => setModalMode(null)}
        title={
          modalMode === 'Visit'
            ? 'Schedule a Site Visit'
            : modalMode === 'Callback'
            ? 'Request a Callback'
            : 'Send Property Enquiry'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="rounded-lg bg-ivory px-3 py-2 text-xs font-medium text-charcoal">
            {property.title}
          </p>
          <div>
            <label className="label-luxury">Full Name *</label>
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-luxury" />
          </div>
          <div>
            <label className="label-luxury">Mobile Number (10-digit) *</label>
            <input required type="tel" pattern="[6-9][0-9]{9}" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="9876543210" className="input-luxury" />
          </div>
          {modalMode === 'Visit' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label-luxury">Preferred Date *</label>
                <input required type="date" min={new Date().toISOString().split('T')[0]} value={form.preferredDate} onChange={(e) => setForm({ ...form, preferredDate: e.target.value })} className="input-luxury" />
              </div>
              <div>
                <label className="label-luxury">Preferred Time *</label>
                <select value={form.preferredTime} onChange={(e) => setForm({ ...form, preferredTime: e.target.value })} className="input-luxury">
                  <option>10:00 AM</option><option>11:00 AM</option><option>12:30 PM</option>
                  <option>02:30 PM</option><option>04:00 PM</option><option>05:30 PM</option>
                </select>
              </div>
            </div>
          ) : (
            <div>
              <label className="label-luxury">Preferred Contact Method</label>
              <select value={form.preferredContactMethod} onChange={(e) => setForm({ ...form, preferredContactMethod: e.target.value })} className="input-luxury">
                <option>Phone Call</option><option>WhatsApp</option>
              </select>
            </div>
          )}
          <div>
            <label className="label-luxury">Message</label>
            <textarea rows="3" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-luxury" />
          </div>
          <button type="submit" disabled={submitting} className="btn-gold w-full">
            {submitting ? 'Submitting...' : modalMode === 'Visit' ? 'Request Site Visit' : 'Submit Request'}
          </button>
        </form>
      </Modal>

      {/* Fullscreen Lightbox with Keyboard + Mobile Swipe */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 p-4"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div className="absolute left-5 right-5 top-5 flex items-center justify-between text-white">
            <span className="text-sm font-medium">
              {activeImg + 1} / {sortedImages.length}
              {sortedImages[activeImg].caption ? ` — ${sortedImages[activeImg].caption}` : ''}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
              aria-label="Close gallery"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveImg((i) => (i === 0 ? sortedImages.length - 1 : i - 1))}
            className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white hover:bg-white/25"
            aria-label="Previous photo"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <img
            src={sortedImages[activeImg].url}
            alt={sortedImages[activeImg].alt}
            onError={handleMediaError}
            className="max-h-[78vh] max-w-full rounded-xl object-contain"
          />

          <button
            type="button"
            onClick={() => setActiveImg((i) => (i + 1) % sortedImages.length)}
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-3 text-white hover:bg-white/25"
            aria-label="Next photo"
          >
            <ChevronRight className="h-6 w-6" />
          </button>

          <div className="mt-4 flex max-w-full gap-2 overflow-x-auto px-2 pb-1">
            {sortedImages.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImg(idx)}
                className={`h-12 w-16 shrink-0 overflow-hidden rounded border-2 ${
                  idx === activeImg ? 'border-gold' : 'border-transparent opacity-60 hover:opacity-100'
                }`}
              >
                <img
                  src={img.thumb}
                  alt=""
                  onError={handleMediaError}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
