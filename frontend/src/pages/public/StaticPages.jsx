import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, Phone, Clock, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { publicApi } from '../../services/api';
import { useSite } from '../../context/SiteContext';
import { usePageSEO } from '../../components/common/SEOHead';
import { getApiError } from '../../utils/formatters';
import WhatsAppIcon from '../../components/common/WhatsAppIcon';
import { OFFICIAL_CONTACTS, WORKING_HOURS, AVAILABILITY_MESSAGE } from '../../config/contact';

export function SellPage() {
  usePageSEO({
    title: 'Sell or List Property in Noida | Coxora Estate',
    description:
      'Sell or list your home, plot or commercial property in Noida with owner verification, listing moderation and enquiry coordination from Coxora Estate.',
    path: '/sell',
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-3xl bg-[#1E1E1E] px-6 py-16 text-center text-white sm:px-14">
        <span className="inline-block rounded-full border border-gold-light/50 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-gold-light">
          Sell or Lease With Confidence
        </span>
        <h1 className="mt-5 font-serif text-3xl font-bold sm:text-5xl">
          Sell or List Your Property in Noida
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
          Register as a verified property owner, builder, or agent. Once approved by the Coxora Estate team, submit your listings with full photography and ownership verification.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/list-property" className="btn-gold">Start Listing Your Property</Link>
          <Link to="/register-owner" className="btn-outline-gold !border-gold-light !text-gold-light hover:!bg-gold-light hover:!text-charcoal">
            Apply for Owner Verification
          </Link>
        </div>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {[
          { icon: ShieldCheck, title: '1. Verify Once', desc: 'Upload identity and address proofs securely through our private verification portal.' },
          { icon: Building2, title: '2. Submit Property', desc: 'Provide rich specifications, photography, and ownership proof for moderation.' },
          { icon: CheckCircle2, title: '3. Go Live', desc: 'Approved properties are published immediately with enquiry and visit coordination.' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card-luxury p-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold/10 text-gold">
              <Icon className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-serif text-xl font-semibold text-charcoal">{title}</h3>
            <p className="mt-2 text-sm text-charcoal-muted">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  const { content } = useSite();
  const about = content?.about || {};
  usePageSEO({
    title: 'About Coxora Estate | Property in Noida',
    description:
      'Learn how Coxora Estate connects buyers, tenants and property owners through curated listings, owner verification and real estate advisory in Noida.',
    path: '/about',
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">About Coxora Estate</p>
      <h1 className="mt-2 font-serif text-3xl font-bold text-charcoal sm:text-5xl">
        {about.heading || 'Refined Real Estate Advisory'}
      </h1>
      <p className="mt-6 text-base leading-relaxed text-charcoal/85">
        {about.summary ||
          'Coxora Estate connects discerning buyers, tenants, and verified property owners across India through a curated, transparent, and document-verified property platform.'}
      </p>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <div className="card-luxury p-8">
          <h2 className="font-serif text-2xl font-semibold text-charcoal">Our Mission</h2>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
            {about.mission || 'To bring trust, architectural appreciation, and structured verification to every property journey.'}
          </p>
        </div>
        <div className="card-luxury p-8">
          <h2 className="font-serif text-2xl font-semibold text-charcoal">Our Vision</h2>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
            {about.vision || 'To become India’s most trusted destination for curated luxury residences, land parcels, and commercial investments.'}
          </p>
        </div>
      </div>

      <div className="mt-10 card-luxury flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-serif text-xl font-semibold text-charcoal">Speak With Coxora Estate</h3>
          <p className="text-xs text-mutedbrown">Call or message us directly on WhatsApp.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {OFFICIAL_CONTACTS.map((c) => (
            <div key={c.id} className="flex items-center gap-2 rounded-lg border border-[#E6DAC4] bg-ivory px-3 py-2 text-xs font-semibold">
              <a href={c.tel} className="inline-flex items-center gap-1.5 text-charcoal hover:text-bronze">
                <Phone className="h-3.5 w-3.5 text-gold" /> {c.display}
              </a>
              <a href={c.whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${c.display}`}>
                <WhatsAppIcon className="h-4 w-4" color="#25D366" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { content, categories } = useSite();
  usePageSEO({
    title: 'Contact Coxora Estate | Noida Property Enquiries',
    description:
      'Contact Coxora Estate about buying, renting or listing property in Noida. Call, WhatsApp or send a property enquiry to our advisory desk.',
    path: '/contact',
  });

  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    interestedPropertyType: '',
    message: '',
  });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await publicApi.post('/enquiries', {
        type: 'General Contact',
        fullName: form.fullName,
        mobile: form.mobile,
        interestedPropertyType: form.interestedPropertyType,
        message: form.message,
        preferredContactMethod: 'Phone Call',
      });
      toast.success('Thank you! Your enquiry has been received.');
      setForm({ fullName: '', mobile: '', interestedPropertyType: '', message: '' });
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-start">
        <div className="space-y-6">
          <div>
            <p className="section-eyebrow">
              <span className="h-[1px] w-6 bg-gold" /> Direct Advisory
            </p>
            <h1 className="mt-2 font-serif text-3xl font-bold text-charcoal sm:text-5xl">
              Get in Touch with Coxora Estate
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-mutedbrown">
              Connect directly with our property advisory desk by phone or WhatsApp, or share your requirements through the enquiry form.
            </p>
          </div>

          <div className="space-y-4">
            {OFFICIAL_CONTACTS.map((c) => (
              <div key={c.id} className="card-luxury p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-bronze">
                  {c.label}
                </p>
                <a
                  href={c.tel}
                  className="mt-1 inline-flex items-center gap-2 font-serif text-2xl font-semibold text-charcoal transition hover:text-bronze"
                >
                  <Phone className="h-5 w-5 text-gold" />
                  {c.display}
                </a>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <a href={c.tel} className="btn-outline-gold !px-4 !py-2 text-xs">
                    <Phone className="h-3.5 w-3.5" /> Call Now
                  </a>
                  <a
                    href={c.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-[#25D366]/50 bg-[#25D366]/10 px-4 py-2 text-xs font-semibold text-[#167A3E] transition hover:bg-[#25D366] hover:text-white"
                  >
                    <WhatsAppIcon className="h-4 w-4" color="currentColor" /> WhatsApp
                  </a>
                </div>
              </div>
            ))}

            <div className="card-luxury flex items-start gap-3.5 p-5 text-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-bronze">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-bronze">Availability</p>
                <p className="mt-0.5 font-serif text-lg font-semibold text-charcoal">{WORKING_HOURS}</p>
                <p className="mt-1 text-xs leading-relaxed text-mutedbrown">{AVAILABILITY_MESSAGE}</p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card-luxury space-y-4 p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-semibold text-charcoal">Send an Enquiry</h2>
          <p className="text-xs text-mutedbrown">No email required — simply leave your name and mobile number.</p>
          <div>
            <label className="label-luxury">Full Name *</label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Your full name"
              className="input-luxury"
            />
          </div>
          <div>
            <label className="label-luxury">Mobile Number *</label>
            <input
              required
              type="tel"
              pattern="[6-9][0-9]{9}"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              placeholder="10-digit mobile number"
              className="input-luxury"
            />
          </div>
          <div>
            <label className="label-luxury">Interested Property or Property Type</label>
            <input
              list="coxora-property-options"
              value={form.interestedPropertyType}
              onChange={(e) => setForm({ ...form, interestedPropertyType: e.target.value })}
              placeholder="e.g. Home 2 — 2 BHK, Home 4 — 1 BHK, Residential Plot"
              className="input-luxury"
            />
            <datalist id="coxora-property-options">
              <option value="Home 4 — 1 BHK, Unit 1" />
              <option value="Home 4 — 1 BHK, Unit 2" />
              <option value="Home 2 — 2 BHK, 1200 Sq. Ft." />
              <option value="Home 2 — 2 BHK, 1100 Sq. Ft." />
              {(categories || []).map((cat) => (
                <option key={cat._id} value={cat.name} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label-luxury">Message *</label>
            <textarea
              required
              rows="4"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Share your budget, preferred floor, or visit timing..."
              className="input-luxury"
            />
          </div>
          <button type="submit" disabled={sending} className="btn-gold w-full">
            {sending ? 'Submitting...' : 'Submit Enquiry'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  usePageSEO({
    title: 'Privacy Policy | Coxora Estate',
    description: 'Read how Coxora Estate protects contact details and private owner verification documents.',
    path: '/privacy-policy',
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-serif text-3xl font-bold text-charcoal">Privacy Policy</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-charcoal/85">
        <p>Coxora Estate respects your privacy. Personal identity and property ownership documents uploaded for verification are stored strictly outside publicly accessible directories and are accessible only to authorized administrators and the document owner.</p>
        <p>We do not sell personal contact information or publicly display private verification documents. Customers may browse and enquire without uploading identity documents.</p>
      </div>
    </div>
  );
}

export function TermsPage() {
  usePageSEO({
    title: 'Terms and Conditions | Coxora Estate',
    description: 'Review the terms for property listings, owner verification and enquiries on Coxora Estate.',
    path: '/terms-and-conditions',
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-serif text-3xl font-bold text-charcoal">Terms & Conditions</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-charcoal/85">
        <p>All property owners submitting listings confirm they hold valid ownership or authorization to list the property. Coxora Estate reserves the right to approve, reject, unpublish, or archive any listing.</p>
        <p>Online purchases and payments are not processed directly on this platform. Transactions proceed through enquiries, site visits, and offline legal verification.</p>
      </div>
    </div>
  );
}

export function UnauthorizedPage() {
  usePageSEO({
    title: 'Access Denied | Coxora Estate',
    description: 'You do not have permission to view this Coxora Estate page.',
    path: '/unauthorized',
    robots: 'noindex,follow',
  });

  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="font-serif text-4xl font-bold text-charcoal">403 — Access Denied</h1>
      <p className="mt-3 text-sm text-charcoal-muted">You do not have permission to view this page.</p>
      <Link to="/" className="btn-gold mt-6">Return Home</Link>
    </div>
  );
}

export function NotFoundPage() {
  usePageSEO({
    title: 'Page Not Found | Coxora Estate',
    description: 'The Coxora Estate page you requested could not be found.',
    path: window.location.pathname,
    robots: 'noindex,follow',
  });

  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="font-serif text-6xl font-bold text-gold">404</p>
      <h1 className="mt-2 font-serif text-3xl font-bold text-charcoal">Page Not Found</h1>
      <p className="mt-3 text-sm text-charcoal-muted">The page you are looking for does not exist or has been moved.</p>
      <Link to="/" className="btn-gold mt-6">Back to Home</Link>
    </div>
  );
}
