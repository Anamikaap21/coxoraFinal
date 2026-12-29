import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  PlusSquare,
  ClipboardCheck,
  ShieldCheck,
  UserCheck,
  Users,
  Tags,
  MapPin,
  MessageSquare,
  CalendarClock,
  BadgeDollarSign,
  KeyRound,
  Star,
  Image,
  Quote,
  FileText,
  Bell,
  ScrollText,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../components/common/BrandLogo';
import { useAdminAuth } from '../context/AdminAuthContext';

const adminLinks = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/properties', label: 'All Properties', icon: Building2 },
  { to: '/admin/properties/add', label: 'Add Property', icon: PlusSquare },
  { to: '/admin/property-approvals', label: 'Property Approvals', icon: ClipboardCheck },
  { to: '/admin/owner-verifications', label: 'Owner Verifications', icon: ShieldCheck },
  { to: '/admin/owners', label: 'Verified Owners', icon: UserCheck },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/users', label: 'All Users', icon: Users },
  { to: '/admin/categories', label: 'Property Categories', icon: Tags },
  { to: '/admin/locations', label: 'Locations', icon: MapPin },
  { to: '/admin/enquiries', label: 'Enquiries', icon: MessageSquare },
  { to: '/admin/site-visits', label: 'Site Visit Requests', icon: CalendarClock },
  { to: '/admin/sold-properties', label: 'Sold Properties', icon: BadgeDollarSign },
  { to: '/admin/rented-properties', label: 'Rented Properties', icon: KeyRound },
  { to: '/admin/featured-properties', label: 'Featured Properties', icon: Star },
  { to: '/admin/banners', label: 'Website Banners', icon: Image },
  { to: '/admin/testimonials', label: 'Testimonials', icon: Quote },
  { to: '/admin/content', label: 'Website Content', icon: FileText },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { admin, logoutAdmin } = useAdminAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutAdmin({ expired: false, redirect: true, broadcast: true });
    toast.success('Signed out of Admin Portal.');
  };

  const handleViewWebsite = async () => {
    // Returning to public website invalidates active admin session so /admin requires fresh login
    await logoutAdmin({ expired: false, redirect: false, broadcast: true });
    navigate('/', { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#1A1A1A] text-[#EAE4D8]">
      <div className="flex h-24 items-center justify-between border-b border-white/10 px-5">
        <Link to="/admin/dashboard" className="flex items-center">
          <BrandLogo className="w-[74px] h-auto" onDark />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="rounded-lg p-1.5 text-white/70 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="scrollbar-thin flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {adminLinks.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/admin/properties' || to === '/admin/dashboard'}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-gradient-to-r from-gold to-gold-dark text-white shadow-gold'
                  : 'text-[#CFC7B8] hover:bg-white/5 hover:text-gold-light'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-400 transition hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#F7F4ED]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/50 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#E8DFCE] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg border border-[#E5DCC8] p-2 text-charcoal lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden font-serif text-lg font-semibold text-charcoal sm:inline">
              Coxora Estate Admin
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleViewWebsite}
              className="hidden items-center gap-1.5 rounded-lg border border-[#E5DCC8] px-3 py-1.5 text-xs font-medium text-charcoal hover:border-gold hover:text-gold sm:inline-flex"
            >
              View Website <ExternalLink className="h-3.5 w-3.5" />
            </button>
            <div className="text-right">
              <p className="text-xs font-semibold text-charcoal">{admin?.fullName || 'Admin'}</p>
              <p className="text-[11px] text-charcoal-muted">{admin?.email}</p>
            </div>
          </div>
        </header>

        <main className="scrollbar-thin flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
