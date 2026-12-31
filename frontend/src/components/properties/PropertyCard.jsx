import { Link, useNavigate } from 'react-router-dom';
import { Heart, MapPin, BedDouble, Maximize2, BadgeCheck, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { formatINR, getCoverImage, handleMediaError } from '../../utils/formatters';

export default function PropertyCard({ property, view = 'grid', onEnquire }) {
  const { favouriteIds, toggleFavourite } = useAuth();
  const navigate = useNavigate();

  const isSaved = favouriteIds.includes(String(property._id));
  const showBedrooms =
    property.specs?.bedrooms !== null &&
    property.specs?.bedrooms !== undefined &&
    property.category?.hasBedrooms !== false;

  const handleFavourite = async (e) => {
    e.preventDefault();
    e.stopPropagation();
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

  const imageEl = (
    <div
      className={`relative overflow-hidden bg-beige ${
        view === 'list' ? 'h-56 w-full shrink-0 sm:h-auto sm:w-80' : 'aspect-[4/3] w-full'
      }`}
    >
      <img
        src={getCoverImage(property)}
        alt={property.title}
        loading="lazy"
        onError={handleMediaError}
        className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-charcoal/50 via-transparent to-transparent" />
      <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
        <span className="rounded-md bg-charcoal/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory backdrop-blur-sm">
          {property.listingPurpose}
        </span>
        {property.isVerifiedListing && (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-700/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
            <BadgeCheck className="h-3 w-3" />
            Verified
          </span>
        )}
        {property.isDemo && (
          <span className="inline-flex items-center gap-1 rounded-md bg-gold/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
            <Sparkles className="h-3 w-3" />
            Demo
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={handleFavourite}
        aria-label={isSaved ? 'Remove from saved' : 'Save property'}
        className={`absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition ${
          isSaved
            ? 'bg-rose-600 text-white'
            : 'bg-white/90 text-charcoal hover:bg-white hover:text-rose-600'
        }`}
      >
        <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
      </button>

      <div className="absolute bottom-3 left-3.5">
        <span className="rounded-md bg-[#FAF7F0]/95 px-2.5 py-0.5 text-[11px] font-semibold text-charcoal">
          {property.availabilityStatus}
        </span>
      </div>
    </div>
  );

  return (
    <article
      className={`group card-luxury overflow-hidden bg-[#FAF7F0]/45 transition-transform duration-300 hover:-translate-y-1 ${
        view === 'list' ? 'flex flex-col sm:flex-row' : 'flex flex-col'
      }`}
    >
      <Link to={`/properties/${property.slug}`} className={view === 'list' ? 'sm:flex' : 'block'}>
        {imageEl}
      </Link>

      <div className="flex flex-1 flex-col justify-between bg-white p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-bronze">
              {property.category?.name || 'Property'}
            </span>
            <span className="shrink-0 font-serif text-xl font-bold text-charcoal">
              {formatINR(property.price, property.listingPurpose)}
            </span>
          </div>

          <Link to={`/properties/${property.slug}`}>
            <h3 className="mt-1.5 line-clamp-2 font-serif text-xl font-semibold leading-snug text-charcoal transition group-hover:text-bronze">
              {property.title}
            </h3>
          </Link>

          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-mutedbrown">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-gold" />
            <span className="truncate">
              {[property.location?.locality, property.location?.city, property.location?.state]
                .filter(Boolean)
                .join(', ') || 'Location on Request'}
            </span>
          </p>

          <div className="mt-3.5 flex flex-wrap items-center gap-4 border-t border-[#EFE8DA] pt-3 text-xs font-medium text-charcoal/85">
            {showBedrooms && (
              <span className="inline-flex items-center gap-1.5">
                <BedDouble className="h-4 w-4 text-gold" />
                {property.specs.bedrooms} BHK
              </span>
            )}
            {property.specs?.area ? (
              <span className="inline-flex items-center gap-1.5">
                <Maximize2 className="h-3.5 w-3.5 text-gold" />
                {property.specs.area.toLocaleString('en-IN')} {property.specs.areaUnit || 'Sq. Ft.'}
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex gap-2.5">
          <Link to={`/properties/${property.slug}`} className="btn-outline-gold flex-1 !px-3 !py-2 text-xs">
            View Details
          </Link>
          <button
            type="button"
            onClick={() =>
              onEnquire ? onEnquire(property) : navigate(`/properties/${property.slug}#enquire`)
            }
            className="btn-gold flex-1 !px-3 !py-2 text-xs"
          >
            Enquire Now
          </button>
        </div>
      </div>
    </article>
  );
}
