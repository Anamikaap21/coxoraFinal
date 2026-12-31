import { Link } from 'react-router-dom';
import { Phone, Clock } from 'lucide-react';
import WhatsAppIcon from '../common/WhatsAppIcon';
import { useSite } from '../../context/SiteContext';
import { OFFICIAL_CONTACTS, WORKING_HOURS, AVAILABILITY_MESSAGE } from '../../config/contact';

export default function Footer() {
  const { content, categories } = useSite();
  const footer = content?.footer || {};
  const social = content?.socialLinks || {};

  return (
    <footer className="border-t border-gold/25 bg-charcoal text-[#EAE3D7]">
      <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="inline-block">
              <img
                src="/assets/logo/coxora-estate-footer.png"
                alt="Coxora Estate"
                className="block h-auto w-[140px] select-none object-contain mix-blend-lighten"
              />
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-[#C4BCAE]">
              {footer.tagline || 'Curated Luxury Residences, Plots & Commercial Investments.'}
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-xs font-medium uppercase tracking-wider">
              {social.instagram && (
                <a href={social.instagram} target="_blank" rel="noopener noreferrer" className="text-gold-light transition hover:text-white">Instagram</a>
              )}
              {social.facebook && (
                <a href={social.facebook} target="_blank" rel="noopener noreferrer" className="text-gold-light transition hover:text-white">Facebook</a>
              )}
              {social.linkedin && (
                <a href={social.linkedin} target="_blank" rel="noopener noreferrer" className="text-gold-light transition hover:text-white">LinkedIn</a>
              )}
              {social.youtube && (
                <a href={social.youtube} target="_blank" rel="noopener noreferrer" className="text-gold-light transition hover:text-white">YouTube</a>
              )}
            </div>
          </div>

          <div>
            <h4 className="font-serif text-lg font-semibold text-gold-light">Explore</h4>
            <div className="mt-2 h-[1.5px] w-10 bg-gold/60" />
            <ul className="mt-5 space-y-2.5 text-sm text-[#C4BCAE]">
              <li><Link to="/buy" className="transition hover:text-gold-light">Buy Properties</Link></li>
              <li><Link to="/rent" className="transition hover:text-gold-light">Rent Properties</Link></li>
              <li><Link to="/sell" className="transition hover:text-gold-light">Sell With Us</Link></li>
              <li><Link to="/list-property" className="transition hover:text-gold-light">List Your Property</Link></li>
              <li><Link to="/about" className="transition hover:text-gold-light">About Coxora Estate</Link></li>
              <li><Link to="/contact" className="transition hover:text-gold-light">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-lg font-semibold text-gold-light">Property Types</h4>
            <div className="mt-2 h-[1.5px] w-10 bg-gold/60" />
            <ul className="mt-5 space-y-2.5 text-sm text-[#C4BCAE]">
              {(categories || []).slice(0, 6).map((cat) => (
                <li key={cat._id}>
                  <Link
                    to={`/properties?category=${encodeURIComponent(cat.slug)}`}
                    className="transition hover:text-gold-light"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-lg font-semibold text-gold-light">Contact Us</h4>
            <div className="mt-2 h-[1.5px] w-10 bg-gold/60" />
            <ul className="mt-5 space-y-3.5 text-sm text-[#EAE3D7]">
              {OFFICIAL_CONTACTS.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
                  <a
                    href={c.tel}
                    className="flex items-center gap-2 font-medium text-white transition hover:text-gold-light"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-gold" />
                    <span>{c.display}</span>
                  </a>
                  <a
                    href={c.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Chat on WhatsApp with ${c.display}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#25D366]/15 transition hover:bg-[#25D366]/25"
                  >
                    <WhatsAppIcon className="h-4 w-4" color="#25D366" />
                  </a>
                </li>
              ))}
              <li className="flex items-start gap-2.5 pt-1 text-xs text-[#C4BCAE]">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="font-semibold text-gold-light">{WORKING_HOURS}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#B5AD9E]">
                    {AVAILABILITY_MESSAGE}
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#A39A8B] sm:flex-row">
          <p>{footer.copyrightText || '© Coxora Estate. All rights reserved.'}</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/privacy-policy" className="transition hover:text-gold-light">Privacy Policy</Link>
            <Link to="/terms-and-conditions" className="transition hover:text-gold-light">Terms & Conditions</Link>
            <Link to="/admin/login" className="transition hover:text-gold-light">Admin Portal</Link>
          </div>
        </div>
        {footer.disclaimer && (
          <p className="mt-4 text-center text-[11px] text-[#837B6D]">{footer.disclaimer}</p>
        )}
      </div>
    </footer>
  );
}
