import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  ShieldCheck,
  Building2,
  MapPin,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Handshake,
  Quote,
  Sparkles,
} from 'lucide-react';
import { publicApi } from '../../services/api';
import { useSite } from '../../context/SiteContext';
import { usePageSEO } from '../../components/common/SEOHead';
import PropertyCard from '../../components/properties/PropertyCard';
import { SkeletonCard } from '../../components/common/UI';
import { getCoverImage, handleMediaError } from '../../utils/formatters';

const homeSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: 'Coxora Estate',
      url: 'https://coxoraestate.com/',
      logo: 'https://coxoraestate.com/assets/logo/coxora-estate-header.png',
    },
    {
      '@type': 'WebSite',
      name: 'Coxora Estate',
      url: 'https://coxoraestate.com/',
    },
  ],
};

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } },
};

export default function HomePage() {
  const { categories, locations } = useSite();
  const navigate = useNavigate();

  usePageSEO({
    title: 'Homes, Flats, Plots for Sale & Rent | Coxora Estate',
    description:
      'Explore homes, flats, plots and commercial property for sale or rent. Compare listing details and connect with verified owners through Coxora Estate.',
    path: '/',
    schema: homeSchema,
  });

  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState({
    purpose: 'For Sale',
    category: '',
    city: '',
    maxPrice: '',
  });

  useEffect(() => {
    const loadHome = async () => {
      try {
        const [featRes, latestRes, rentRes, testRes] = await Promise.all([
          publicApi.get('/properties/featured?limit=6'),
          publicApi.get('/properties?limit=6&sort=newest'),
          publicApi.get('/properties?purpose=For+Rent&limit=3'),
          publicApi.get('/content/testimonials'),
        ]);
        setFeatured(featRes.data.data?.properties || []);
        setLatest(latestRes.data.data?.properties || []);
        setRentals(rentRes.data.data?.properties || []);
        setTestimonials(testRes.data.data?.testimonials || []);
      } catch {
        // graceful empty states
      } finally {
        setLoading(false);
      }
    };
    loadHome();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    Object.entries(search).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    navigate(`/properties?${params.toString()}`);
  };

  // Use actual imported property image in hero showcase when available
  const heroPrimary = featured[0] || latest[0] || null;
  const heroSecondary = featured[1] || latest[1] || null;
  const heroPrimaryImg = heroPrimary
    ? getCoverImage(heroPrimary, false)
    : 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85';
  const heroSecondaryImg = heroSecondary
    ? getCoverImage(heroSecondary, false)
    : 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80';

  return (
    <div className="bg-ivory">
      {/* EDITORIAL LUXURY HERO */}
      <section className="relative overflow-hidden bg-[#FAF7F0] pb-16 pt-10 lg:pb-24 lg:pt-14">
        {/* Subtle decorative arc inspired by the golden C-emblem */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full border border-gold/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full border border-gold-light/25"
        />

        <div className="relative z-10 mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-[1.08fr_1fr] lg:gap-14">
            {/* Left Editorial Content */}
            <motion.div initial="hidden" animate="visible" variants={fadeUp}>
              <p className="section-eyebrow">
                <span className="h-[1px] w-8 bg-gold" />
                Coxora Estate — Redefining Real Estate
              </p>

              <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.08] text-charcoal sm:text-5xl lg:text-[62px]">
                Exceptional Spaces.
                <br />
                <span className="bg-gradient-to-r from-[#795426] via-[#B68A42] to-[#C8A15A] bg-clip-text italic text-transparent">
                  Extraordinary Living.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-mutedbrown sm:text-[17px]">
                Discover thoughtfully designed homes, premium apartments, and exceptional investment opportunities with Coxora Estate.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link to="/properties" className="btn-gold !px-7 !py-3">
                  Explore Properties <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/list-property" className="btn-outline-gold !px-7 !py-3">
                  List Your Property
                </Link>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-6 border-t border-[#E6DAC4] pt-6 text-xs font-medium text-mutedbrown">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-gold" />
                  Document-Verified Owners
                </span>
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-gold" />
                  Original Property Galleries
                </span>
                <span className="inline-flex items-center gap-2">
                  <Handshake className="h-4 w-4 text-gold" />
                  Dedicated Advisory
                </span>
              </div>
            </motion.div>

            {/* Right Architectural Composition */}
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className="relative"
            >
              {/* Gold architectural backdrop frame */}
              <div
                aria-hidden="true"
                className="absolute -bottom-3 -right-3 top-5 left-5 hidden rounded-2xl border border-gold/40 bg-beige/40 sm:block"
              />
              <div className="relative overflow-hidden rounded-2xl border border-[#E6DAC4] bg-white shadow-luxury">
                <img
                  src={heroPrimaryImg}
                  alt={heroPrimary?.title || 'Coxora Estate Residence'}
                  onError={handleMediaError}
                  className="h-[340px] w-full object-cover sm:h-[430px] lg:h-[470px]"
                />
                {heroPrimary && (
                  <Link
                    to={`/properties/${heroPrimary.slug}`}
                    className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 rounded-xl border border-white/40 bg-[#FAF7F0]/92 px-4 py-3 backdrop-blur-md transition hover:bg-white sm:right-auto sm:min-w-[290px]"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-bronze">
                        Featured Listing
                      </p>
                      <p className="truncate font-serif text-base font-semibold text-charcoal">
                        {heroPrimary.title}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-gold" />
                  </Link>
                )}
              </div>

              {/* Floating inset detail photo */}
              {heroSecondary && (
                <Link
                  to={`/properties/${heroSecondary.slug}`}
                  className="absolute -bottom-6 -left-6 hidden w-44 overflow-hidden rounded-xl border-2 border-[#FAF7F0] bg-white shadow-luxury transition hover:-translate-y-1 xl:block"
                >
                  <img
                    src={heroSecondaryImg}
                    alt={heroSecondary.title}
                    onError={handleMediaError}
                    className="h-28 w-full object-cover"
                  />
                  <p className="truncate px-2.5 py-1.5 text-[11px] font-semibold text-charcoal">
                    {heroSecondary.title}
                  </p>
                </Link>
              )}
            </motion.div>
          </div>

          {/* FLOATING PROPERTY SEARCH PANEL */}
          <motion.form
            onSubmit={handleSearch}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.15 }}
            className="relative z-20 mt-12 rounded-xl border border-gold/30 bg-white p-4 shadow-luxury sm:p-5 lg:mt-14"
          >
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-[1fr_1.15fr_1.25fr_1fr_auto]">
              <div>
                <label className="label-luxury">Buy / Rent</label>
                <select
                  value={search.purpose}
                  onChange={(e) => setSearch({ ...search, purpose: e.target.value })}
                  className="input-luxury"
                >
                  <option value="For Sale">Buy</option>
                  <option value="For Rent">Rent</option>
                  <option value="For Lease">Lease</option>
                </select>
              </div>
              <div>
                <label className="label-luxury">Property Type</label>
                <select
                  value={search.category}
                  onChange={(e) => setSearch({ ...search, category: e.target.value })}
                  className="input-luxury"
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-luxury">Location</label>
                <input
                  type="text"
                  placeholder="City or locality"
                  value={search.city}
                  onChange={(e) => setSearch({ ...search, city: e.target.value })}
                  className="input-luxury"
                />
              </div>
              <div>
                <label className="label-luxury">Max Budget (₹)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="Any Budget"
                  value={search.maxPrice}
                  onChange={(e) => setSearch({ ...search, maxPrice: e.target.value })}
                  className="input-luxury"
                />
              </div>
              <div className="flex items-end">
                <button type="submit" className="btn-gold h-[42px] w-full whitespace-nowrap lg:px-7">
                  <Search className="h-4 w-4" />
                  Search Properties
                </button>
              </div>
            </div>
          </motion.form>
        </div>
      </section>

      <div className="gold-divider" />

      {/* FEATURED PROPERTIES (Actual Listings First) */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="section-eyebrow">
                <span className="h-[1px] w-6 bg-gold" /> Handpicked Residences
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
                Featured Properties
              </h2>
            </div>
            <Link to="/properties?featured=true" className="btn-outline-gold !py-2 text-xs">
              View All Featured <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loading
              ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
              : featured.map((p) => <PropertyCard key={p._id} property={p} />)}
          </div>
          {!loading && featured.length === 0 && (
            <p className="py-10 text-center text-sm text-mutedbrown">
              Curated featured listings will appear here.
            </p>
          )}
        </div>
      </section>

      {/* PROPERTY CATEGORIES */}
      <section className="bg-beige/45 py-20">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="section-eyebrow">
                <span className="h-[1px] w-6 bg-gold" /> Curated Portfolio
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
                Explore Property Categories
              </h2>
            </div>
            <Link to="/properties" className="inline-flex items-center gap-1.5 text-sm font-semibold text-bronze hover:text-gold">
              All Categories <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {categories.slice(0, 8).map((cat) => (
              <Link
                key={cat._id}
                to={`/properties?category=${encodeURIComponent(cat.slug)}`}
                className="group card-luxury flex items-center justify-between p-5"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold/12 text-bronze transition group-hover:bg-gold group-hover:text-white">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3.5 font-serif text-lg font-semibold text-charcoal group-hover:text-bronze">
                    {cat.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-mutedbrown">{cat.propertyCount || 0} listings</p>
                </div>
                <ArrowRight className="h-4 w-4 text-gold opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* LATEST PROPERTIES */}
      <section className="bg-ivory py-20">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="section-eyebrow">
                <span className="h-[1px] w-6 bg-gold" /> Recently Added
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
                Latest Residences & Spaces
              </h2>
            </div>
            <Link to="/properties?sort=newest" className="inline-flex items-center gap-1.5 text-sm font-semibold text-bronze hover:text-gold">
              Browse Portfolio <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {loading
              ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
              : latest.map((p) => <PropertyCard key={p._id} property={p} />)}
          </div>
        </div>
      </section>

      {/* RENTAL PROPERTIES */}
      {rentals.length > 0 && (
        <section className="bg-white py-20">
          <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="section-eyebrow">
                  <span className="h-[1px] w-6 bg-gold" /> Lease & Rent
                </p>
                <h2 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
                  Properties Available for Rent
                </h2>
              </div>
              <Link to="/rent" className="inline-flex items-center gap-1.5 text-sm font-semibold text-bronze hover:text-gold">
                View All Rentals <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {rentals.map((p) => <PropertyCard key={p._id} property={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* EXPLORE BY LOCATION */}
      {locations.length > 0 && (
        <section className="bg-beige/35 py-20">
          <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="section-eyebrow justify-center">
                <span className="h-[1px] w-6 bg-gold" /> Prime Destinations <span className="h-[1px] w-6 bg-gold" />
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
                Explore Properties by Location
              </h2>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {locations.map((loc) => (
                <Link
                  key={loc._id}
                  to={`/properties?city=${encodeURIComponent(loc.city)}`}
                  className="group relative h-64 overflow-hidden rounded-xl border border-[#E6DAC4] bg-charcoal"
                >
                  <img
                    src={loc.image || heroPrimaryImg}
                    alt={loc.city}
                    loading="lazy"
                    onError={handleMediaError}
                    className="h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal/85 via-charcoal/25 to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5 text-white">
                    <div className="flex items-center gap-1.5 text-gold-light">
                      <MapPin className="h-3.5 w-3.5" />
                      <span className="text-[11px] font-semibold uppercase tracking-[0.18em]">{loc.state}</span>
                    </div>
                    <h3 className="mt-1 font-serif text-2xl font-semibold">{loc.city}</h3>
                    <p className="mt-0.5 text-xs text-white/80">{loc.propertyCount || 0} listings</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* WHY CHOOSE & HOW IT WORKS */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="section-eyebrow justify-center">
              <span className="h-[1px] w-6 bg-gold" /> The Coxora Standard <span className="h-[1px] w-6 bg-gold" />
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-4xl">
              Why Choose Coxora Estate
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: 'Mandatory Verification',
                desc: 'Every property owner undergoes document verification and every listing is moderated prior to publication.',
              },
              {
                icon: FileCheck2,
                title: 'Authentic Specifications',
                desc: 'Structured architectural specifications and original photography presented clearly with zero fabricated claims.',
              },
              {
                icon: Handshake,
                title: 'Dedicated Advisory',
                desc: 'Personal coordination from enquiry and guided site visits through final residential or commercial closure.',
              },
            ].map((item) => (
              <div key={item.title} className="card-luxury bg-ivory/50 p-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gold/15 text-bronze">
                  <item.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-serif text-2xl font-semibold text-charcoal">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-mutedbrown">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 rounded-2xl border border-[#E6DAC4] bg-ivory p-8 sm:p-12">
            <h3 className="text-center font-serif text-3xl font-semibold text-charcoal">
              How It Works
            </h3>
            <div className="mx-auto mt-2 h-[1.5px] w-14 bg-gold" />
            <div className="mt-10 grid gap-8 md:grid-cols-4">
              {[
                { step: '01', title: 'Discover', desc: 'Explore verified homes, apartments, and spaces with refined filters.' },
                { step: '02', title: 'Enquire', desc: 'Submit an enquiry or callback request directly from any property.' },
                { step: '03', title: 'Visit', desc: 'Schedule a guided site visit confirmed by the Coxora Estate desk.' },
                { step: '04', title: 'Acquire', desc: 'Proceed confidently with transparent documentation and support.' },
              ].map((s) => (
                <div key={s.step}>
                  <span className="font-serif text-4xl font-semibold text-gold/45">{s.step}</span>
                  <h4 className="mt-1 font-serif text-xl font-semibold text-charcoal">{s.title}</h4>
                  <p className="mt-1.5 text-sm text-mutedbrown">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS (Admin-managed only) */}
      {testimonials.length > 0 && (
        <section className="bg-beige/40 py-20">
          <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="section-eyebrow justify-center">Client Perspectives</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-charcoal sm:text-4xl">Testimonials</h2>
            </div>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {testimonials.slice(0, 3).map((t) => (
                <div key={t._id} className="card-luxury p-7">
                  <Quote className="h-8 w-8 text-gold/40" />
                  <p className="mt-4 text-sm italic leading-relaxed text-charcoal/85">"{t.quote}"</p>
                  <div className="mt-5 border-t border-[#EFE8DA] pt-3">
                    <p className="text-sm font-semibold text-charcoal">{t.name}</p>
                    <p className="text-xs text-mutedbrown">{[t.role, t.city].filter(Boolean).join(' · ')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* LIST YOUR PROPERTY CTA */}
      <section className="bg-ivory py-20">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl border border-gold/30 bg-charcoal px-6 py-16 text-center text-white sm:px-14">
            <div className="relative z-10 mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/40 bg-gold/15 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-light">
                <CheckCircle2 className="h-3.5 w-3.5" /> Verified Owners, Builders & Agents
              </span>
              <h2 className="mt-5 font-serif text-3xl font-semibold sm:text-5xl">
                List Your Property With Coxora Estate
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/80 sm:text-base">
                Complete mandatory owner verification once and present your residential or commercial properties to discerning buyers.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3.5">
                <Link to="/list-property" className="btn-gold !px-7 !py-3">List Your Property</Link>
                <Link to="/register-owner" className="btn-outline-gold !border-gold-light !px-7 !py-3 !text-gold-light hover:!bg-gold-light hover:!text-charcoal">
                  Register as Property Owner
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
