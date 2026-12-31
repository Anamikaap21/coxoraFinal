import { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, LayoutGrid, List, X, Building2 } from 'lucide-react';
import { publicApi } from '../../services/api';
import { useSite } from '../../context/SiteContext';
import { usePageSEO } from '../../components/common/SEOHead';
import PropertyCard from '../../components/properties/PropertyCard';
import { SkeletonCard, EmptyState } from '../../components/common/UI';
import { AMENITIES_OPTIONS } from '../../utils/formatters';

export default function PropertiesPage({ defaultPurpose = '', pageTitle = '' }) {
  const { categories, locations } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [properties, setProperties] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    purpose: searchParams.get('purpose') || defaultPurpose || '',
    category: searchParams.get('category') || '',
    city: searchParams.get('city') || (defaultPurpose ? 'Noida' : ''),
    state: searchParams.get('state') || '',
    locality: searchParams.get('locality') || '',
    q: searchParams.get('q') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    minArea: searchParams.get('minArea') || '',
    maxArea: searchParams.get('maxArea') || '',
    bedrooms: searchParams.get('bedrooms') || '',
    furnishing: searchParams.get('furnishing') || '',
    constructionStatus: searchParams.get('constructionStatus') || '',
    availability: searchParams.get('availability') || '',
    verifiedOnly: searchParams.get('verifiedOnly') || '',
    featured: searchParams.get('featured') || '',
    amenities: searchParams.get('amenities') ? searchParams.get('amenities').split(',') : [],
    sort: searchParams.get('sort') || 'newest',
    page: Number(searchParams.get('page')) || 1,
  });

  // Debounced search suggestions
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestRef = useRef(null);

  useEffect(() => {
    if (defaultPurpose) {
      setFilters((prev) => ({ ...prev, purpose: defaultPurpose, page: 1 }));
    }
  }, [defaultPurpose]);

  useEffect(() => {
    const q = filters.q.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const { data } = await publicApi.get(`/properties/search?q=${encodeURIComponent(q)}`);
        setSuggestions(data.data?.suggestions || []);
      } catch {
        setSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.q]);

  useEffect(() => {
    const handler = (e) => {
      if (suggestRef.current && !suggestRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const fetchProperties = useCallback(async (currentFilters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(currentFilters).forEach(([k, v]) => {
        if (k === 'amenities') {
          if (Array.isArray(v) && v.length > 0) params.set('amenities', v.join(','));
        } else if (v !== '' && v !== null && v !== undefined) {
          params.set(k, String(v));
        }
      });
      params.set('limit', '12');

      const { data } = await publicApi.get(`/properties?${params.toString()}`);
      setProperties(data.data?.properties || []);
      setMeta(data.meta || { total: 0, page: 1, totalPages: 1 });
    } catch {
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProperties(filters);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (k === 'amenities') {
        if (v.length) params.set(k, v.join(','));
      } else if (v && !(k === 'page' && v === 1) && !(k === 'sort' && v === 'newest')) {
        params.set(k, String(v));
      }
    });
    setSearchParams(params, { replace: true });
  }, [filters, fetchProperties, setSearchParams]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const toggleAmenity = (am) => {
    setFilters((prev) => {
      const exists = prev.amenities.includes(am);
      return {
        ...prev,
        page: 1,
        amenities: exists ? prev.amenities.filter((a) => a !== am) : [...prev.amenities, am],
      };
    });
  };

  const clearAll = () => {
    setFilters({
      purpose: defaultPurpose || '',
      category: '',
      city: defaultPurpose ? 'Noida' : '',
      state: '',
      locality: '',
      q: '',
      minPrice: '',
      maxPrice: '',
      minArea: '',
      maxArea: '',
      bedrooms: '',
      furnishing: '',
      constructionStatus: '',
      availability: '',
      verifiedOnly: '',
      featured: '',
      amenities: [],
      sort: 'newest',
      page: 1,
    });
  };

  const city = filters.city || 'Noida';
  const heading = defaultPurpose
    ? `${pageTitle || (defaultPurpose === 'For Sale' ? 'Properties for Sale' : 'Properties for Rent')} in ${city}`
    : filters.city
    ? `Properties in ${filters.city}`
    : 'Explore All Properties';
  const canonicalPath = defaultPurpose === 'For Sale'
    ? '/buy'
    : defaultPurpose === 'For Rent'
    ? '/rent'
    : '/properties';
  const indexableFilters = [...searchParams.entries()].every(([key, value]) => {
    if (key === 'sort') return true;
    if (key === 'page') return value === '1';
    if (defaultPurpose && key === 'purpose') return value === defaultPurpose;
    if (defaultPurpose && key === 'city') return value.toLowerCase() === 'noida';
    return false;
  });
  const seoTitle = defaultPurpose === 'For Sale'
    ? `Property for Sale in ${city} | Coxora Estate`
    : defaultPurpose === 'For Rent'
    ? `Property for Rent in ${city} | Coxora Estate`
    : 'Browse Homes, Flats & Property Listings | Coxora Estate';
  const pageIntro = defaultPurpose
    ? `Use the filters to find properties ${defaultPurpose.toLowerCase()} in ${city}. Review photos, specifications, pricing and availability on each listing.`
    : 'Browse current property listings with Coxora Estate. Filter by city, category, budget and property features to compare options.';

  usePageSEO({
    title: seoTitle,
    description: defaultPurpose === 'For Rent'
      ? `Browse homes, flats and commercial property for rent in ${city}. Compare verified-owner listings and enquire with Coxora Estate.`
      : defaultPurpose === 'For Sale'
      ? `Explore homes, flats, plots and commercial property for sale in ${city}. Compare verified-owner listings and enquire with Coxora Estate.`
      : 'Browse homes, flats, plots and commercial property listings. Filter by location, property type and budget, compare details, and enquire with Coxora Estate.',
    path: canonicalPath,
    robots: meta.total > 0 && indexableFilters ? 'index,follow' : 'noindex,follow',
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#EAE0CC] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Coxora Estate Portfolio
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
            {heading}
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            {meta.total} {meta.total === 1 ? 'property' : 'properties'} available
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Debounced search */}
          <div className="relative w-full sm:w-64" ref={suggestRef}>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
            <input
              type="text"
              value={filters.q}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                updateFilter('q', e.target.value);
                setShowSuggestions(true);
              }}
              placeholder="Search title, city, locality..."
              className="input-luxury pl-9"
            />
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-[#ECE4D3] bg-white shadow-luxury">
                {suggestions.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setShowSuggestions(false);
                      if (s.type === 'city') {
                        updateFilter('city', s.value);
                      } else if (s.slug) {
                        navigate(`/properties/${s.slug}`);
                      }
                    }}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-ivory"
                  >
                    <span className="truncate font-medium text-charcoal">{s.label}</span>
                    <span className="ml-2 shrink-0 text-[10px] uppercase tracking-wider text-gold">
                      {s.type}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <select
            value={filters.sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="input-luxury !w-auto"
          >
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="featured">Featured Properties</option>
          </select>

          <div className="flex rounded-lg border border-[#E5DCC8] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setView('grid')}
              aria-label="Grid view"
              className={`rounded-md p-2 ${view === 'grid' ? 'bg-gold text-white' : 'text-charcoal-muted'}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              aria-label="List view"
              className={`rounded-md p-2 ${view === 'list' ? 'bg-gold text-white' : 'text-charcoal-muted'}`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className="btn-outline-gold !py-2 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>
        </div>
      </div>

      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-charcoal-muted">
        {pageIntro}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[290px_1fr]">
        {/* Sidebar Filters */}
        <aside
          className={`${
            showFilters ? 'block' : 'hidden'
          } rounded-2xl border border-[#ECE4D3] bg-white p-5 lg:block lg:self-start`}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-charcoal">Refine Search</h2>
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold hover:underline"
            >
              <X className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="label-luxury">Listing Purpose</label>
              <select
                value={filters.purpose}
                onChange={(e) => updateFilter('purpose', e.target.value)}
                className="input-luxury"
              >
                <option value="">All Purposes</option>
                <option value="For Sale">For Sale</option>
                <option value="For Rent">For Rent</option>
                <option value="For Lease">For Lease</option>
              </select>
            </div>

            <div>
              <label className="label-luxury">Category</label>
              <select
                value={filters.category}
                onChange={(e) => updateFilter('category', e.target.value)}
                className="input-luxury"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-luxury">City</label>
              <select
                value={filters.city}
                onChange={(e) => updateFilter('city', e.target.value)}
                className="input-luxury"
              >
                <option value="">All Cities</option>
                {locations.map((loc) => (
                  <option key={loc._id} value={loc.city}>
                    {loc.city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-luxury">Locality</label>
              <input
                type="text"
                placeholder="e.g. Bandra West"
                value={filters.locality}
                onChange={(e) => updateFilter('locality', e.target.value)}
                className="input-luxury"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label-luxury">Min Price</label>
                <input
                  type="number"
                  min="0"
                  placeholder="₹"
                  value={filters.minPrice}
                  onChange={(e) => updateFilter('minPrice', e.target.value)}
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="label-luxury">Max Price</label>
                <input
                  type="number"
                  min="0"
                  placeholder="₹"
                  value={filters.maxPrice}
                  onChange={(e) => updateFilter('maxPrice', e.target.value)}
                  className="input-luxury"
                />
              </div>
            </div>

            <div>
              <label className="label-luxury">BHK Configuration</label>
              <select
                value={filters.bedrooms}
                onChange={(e) => updateFilter('bedrooms', e.target.value)}
                className="input-luxury"
              >
                <option value="">Any BHK</option>
                <option value="1">1 BHK</option>
                <option value="2">2 BHK</option>
                <option value="3">3 BHK</option>
                <option value="4+">4+ BHK</option>
              </select>
            </div>

            <div>
              <label className="label-luxury">Furnishing</label>
              <select
                value={filters.furnishing}
                onChange={(e) => updateFilter('furnishing', e.target.value)}
                className="input-luxury"
              >
                <option value="">Any</option>
                <option value="Fully Furnished">Fully Furnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Unfurnished">Unfurnished</option>
              </select>
            </div>

            <div>
              <label className="label-luxury">Construction Status</label>
              <select
                value={filters.constructionStatus}
                onChange={(e) => updateFilter('constructionStatus', e.target.value)}
                className="input-luxury"
              >
                <option value="">Any</option>
                <option value="Ready to Move">Ready to Move</option>
                <option value="Under Construction">Under Construction</option>
                <option value="New Launch">New Launch</option>
              </select>
            </div>

            <div>
              <label className="label-luxury">Availability</label>
              <select
                value={filters.availability}
                onChange={(e) => updateFilter('availability', e.target.value)}
                className="input-luxury"
              >
                <option value="">Any</option>
                <option value="Available">Available</option>
                <option value="Ready to Move">Ready to Move</option>
                <option value="Under Construction">Under Construction</option>
                <option value="Reserved">Reserved</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-sm text-charcoal">
              <input
                type="checkbox"
                checked={filters.verifiedOnly === 'true'}
                onChange={(e) => updateFilter('verifiedOnly', e.target.checked ? 'true' : '')}
                className="h-4 w-4 rounded border-gold text-gold focus:ring-gold"
              />
              Verified Listings Only
            </label>

            <div>
              <label className="label-luxury">Amenities</label>
              <div className="scrollbar-thin max-h-40 space-y-1.5 overflow-y-auto pr-1">
                {AMENITIES_OPTIONS.slice(0, 10).map((am) => (
                  <label key={am} className="flex items-center gap-2 text-xs text-charcoal/85">
                    <input
                      type="checkbox"
                      checked={filters.amenities.includes(am)}
                      onChange={() => toggleAmenity(am)}
                      className="rounded border-[#D8CCB4] text-gold focus:ring-gold"
                    />
                    {am}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Results */}
        <div>
          {loading ? (
            <div className={view === 'grid' ? 'grid gap-6 md:grid-cols-2' : 'space-y-5'}>
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : properties.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No matching properties found"
              description="Try adjusting your budget, city, or category filters to explore more properties."
              action={
                <button type="button" onClick={clearAll} className="btn-gold">
                  Clear All Filters
                </button>
              }
            />
          ) : (
            <>
              <div className={view === 'grid' ? 'grid gap-6 md:grid-cols-2' : 'space-y-5'}>
                {properties.map((p) => (
                  <PropertyCard key={p._id} property={p} view={view} />
                ))}
              </div>

              {/* Pagination */}
              {meta.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={meta.page <= 1}
                    onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                    className="btn-outline-gold !px-4 !py-2 text-xs"
                  >
                    Previous
                  </button>
                  <span className="px-4 text-sm font-medium text-charcoal">
                    Page {meta.page} of {meta.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={meta.page >= meta.totalPages}
                    onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                    className="btn-outline-gold !px-4 !py-2 text-xs"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
