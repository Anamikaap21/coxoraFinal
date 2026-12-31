import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  ChevronDown,
  User,
  Heart,
  MessageSquare,
  Calendar,
  ShieldCheck,
  Building2,
  LogOut,
  PlusCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/buy', label: 'Buy' },
  { to: '/rent', label: 'Rent' },
  { to: '/sell', label: 'Sell' },
  { to: '/properties', label: 'Properties' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
];

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    setDropdownOpen(false);
    setMobileOpen(false);
    toast.success('Logged out successfully.');
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `nav-underline text-[14.5px] font-semibold tracking-[0.01em] whitespace-nowrap transition-colors ${
      isActive
        ? 'nav-underline-active text-[#795426]'
        : 'text-[#292520] hover:text-[#795426]'
    }`;

  return (
    <>
      <header
        style={{
          backgroundColor: '#FEFAF1',
          borderBottom: '1px solid #B68A42',
          boxShadow: scrolled
            ? '0 8px 28px rgba(41, 37, 32, 0.16)'
            : '0 4px 20px rgba(41, 37, 32, 0.10)',
        }}
        className="fixed top-0 left-0 right-0 z-50 transition-shadow duration-300"
      >
        <div className="mx-auto flex h-[86px] max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-[96px] lg:px-8">
          {/* Left: Prominent Official Logo (No border, no box, vertically centered) */}
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            aria-label="Coxora Estate Home"
            className="flex shrink-0 items-center rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#FEFAF1]"
          >
            <img
              src="/assets/logo/coxora-estate-header.png"
              alt="Coxora Estate"
              className="h-[76px] w-[90px] object-contain sm:h-[82px] sm:w-[102px] lg:h-[90px] lg:w-[124px]"
            />
          </Link>

          {/* Center: High-Contrast Navigation Links */}
          <nav className="hidden items-center gap-6 lg:flex lg:-translate-x-1 xl:-translate-x-2 xl:gap-8">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Buttons */}
          <div className="hidden items-center gap-3 lg:flex">
            <Link
              to="/list-property"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-[#B68A42] bg-[#FAF7F0] px-4 py-2 text-[13px] font-semibold tracking-wide text-[#795426] transition-all duration-300 hover:bg-[#B68A42] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 whitespace-nowrap"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              List Your Property
            </Link>

            {!isAuthenticated ? (
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-[#795426] to-[#A67A34] px-5 py-2 text-[13px] font-semibold tracking-wide text-white shadow-sm transition-all duration-300 hover:from-[#65451E] hover:to-[#8C6426] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 whitespace-nowrap"
              >
                Login / Register
              </Link>
            ) : (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-md border border-[#B68A42]/60 bg-white px-3 py-1.5 text-xs font-semibold text-[#292520] transition hover:border-[#B68A42] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#B68A42] to-[#795426] text-xs font-bold text-white">
                    {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                  <span className="max-w-[100px] truncate">{user?.fullName?.split(' ')[0]}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#795426]" />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-[#B68A42]/40 bg-[#FFFCF5] py-2 shadow-luxury">
                    <div className="border-b border-[#EFE8DA] px-4 py-2.5">
                      <p className="truncate text-sm font-semibold text-[#292520]">{user?.fullName}</p>
                      <p className="truncate text-xs text-mutedbrown">{user?.email}</p>
                      <span className="mt-1 inline-block rounded-full bg-gold/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#795426]">
                        {user?.role === 'owner'
                          ? `Owner · ${user?.verificationStatus}`
                          : 'Customer'}
                      </span>
                    </div>
                    <div className="py-1 text-sm">
                      {[
                        { to: '/profile', icon: User, label: 'My Profile' },
                        { to: '/saved-properties', icon: Heart, label: 'Saved Properties' },
                        { to: '/my-enquiries', icon: MessageSquare, label: 'My Enquiries' },
                        { to: '/my-site-visits', icon: Calendar, label: 'My Site Visits' },
                        { to: '/verification-status', icon: ShieldCheck, label: 'Verification Status' },
                        ...(user?.role === 'owner'
                          ? [{ to: '/my-listings', icon: Building2, label: 'My Listings' }]
                          : []),
                      ].map(({ to, icon: Icon, label }) => (
                        <Link
                          key={to}
                          to={to}
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 font-medium text-[#292520] transition hover:bg-[#F0E8DC]/70 hover:text-[#795426]"
                        >
                          <Icon className="h-4 w-4 text-[#B68A42]" /> {label}
                        </Link>
                      ))}
                    </div>
                    <div className="border-t border-[#EFE8DA] pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" /> Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile Hamburger Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-md border border-[#B68A42]/60 bg-[#FAF7F0] p-2 text-[#292520] transition hover:border-[#B68A42] hover:text-[#795426] lg:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Menu Drawer — opens cleanly BELOW the fixed navbar */}
      {mobileOpen && (
        <div className="fixed inset-x-0 bottom-0 top-[86px] z-40 flex flex-col lg:hidden">
          <div
            className="max-h-full w-full overflow-y-auto border-b border-[#B68A42] bg-[#FFFCF5] px-4 py-5 shadow-2xl"
          >
            <nav className="flex flex-col space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-md px-3.5 py-2.5 text-[15px] font-semibold transition ${
                      isActive
                        ? 'bg-[#B68A42]/15 text-[#795426]'
                        : 'text-[#292520] hover:bg-[#F0E8DC]/70 hover:text-[#795426]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              {isAuthenticated && (
                <div className="mt-3 space-y-1 border-t border-[#E6DAC4] pt-3 text-sm font-medium">
                  <Link to="/profile" onClick={() => setMobileOpen(false)} className="block rounded-md px-3.5 py-2 text-[#292520] hover:bg-[#F0E8DC]/60">My Profile</Link>
                  <Link to="/saved-properties" onClick={() => setMobileOpen(false)} className="block rounded-md px-3.5 py-2 text-[#292520] hover:bg-[#F0E8DC]/60">Saved Properties</Link>
                  <Link to="/my-enquiries" onClick={() => setMobileOpen(false)} className="block rounded-md px-3.5 py-2 text-[#292520] hover:bg-[#F0E8DC]/60">My Enquiries</Link>
                  <Link to="/my-site-visits" onClick={() => setMobileOpen(false)} className="block rounded-md px-3.5 py-2 text-[#292520] hover:bg-[#F0E8DC]/60">My Site Visits</Link>
                  <Link to="/verification-status" onClick={() => setMobileOpen(false)} className="block rounded-md px-3.5 py-2 text-[#292520] hover:bg-[#F0E8DC]/60">Verification Status</Link>
                  {user?.role === 'owner' && (
                    <Link to="/my-listings" onClick={() => setMobileOpen(false)} className="block rounded-md px-3.5 py-2 text-[#292520] hover:bg-[#F0E8DC]/60">My Listings</Link>
                  )}
                </div>
              )}
            </nav>

            <div className="mt-5 flex flex-col gap-2.5 border-t border-[#E6DAC4] pt-4">
              <Link
                to="/list-property"
                onClick={() => setMobileOpen(false)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#B68A42] bg-[#FAF7F0] px-4 py-2.5 text-sm font-semibold text-[#795426] hover:bg-[#B68A42] hover:text-white"
              >
                <PlusCircle className="h-4 w-4" />
                List Your Property
              </Link>
              {!isAuthenticated ? (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex w-full items-center justify-center rounded-md bg-gradient-to-r from-[#795426] to-[#A67A34] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Login / Register
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-md border border-rose-200 bg-rose-50 py-2.5 text-sm font-semibold text-rose-600"
                >
                  Logout
                </button>
              )}
            </div>
          </div>
          <div
            className="flex-1 bg-black/35 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}
    </>
  );
}
