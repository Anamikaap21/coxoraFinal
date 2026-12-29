import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Users,
  ShieldCheck,
  Building2,
  ClipboardCheck,
  MessageSquare,
  CalendarClock,
  Star,
  Home,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { PageLoader, StatusBadge } from '../../components/common/UI';
import { formatDate } from '../../utils/formatters';

const GOLD_PALETTE = ['#B68A42', '#DCC18B', '#222222', '#8A6427', '#5E5E5E', '#C9A96E'];

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .get('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading dashboard analytics..." />;
  if (!data) return <p className="text-sm text-rose-600">Unable to load dashboard metrics.</p>;

  const s = data.stats || {};
  const charts = data.charts || {};

  const kpis = [
    { label: 'Total Users', value: s.totalUsers, icon: Users },
    { label: 'Customers', value: s.totalCustomers, icon: Users },
    { label: 'Property Owners', value: s.totalOwners, icon: Home },
    { label: 'Verified Owners', value: s.verifiedOwners, icon: ShieldCheck },
    { label: 'Pending Owner Approvals', value: s.pendingOwnerApprovals, icon: ShieldCheck, highlight: s.pendingOwnerApprovals > 0 },
    { label: 'Total Properties', value: s.totalProperties, icon: Building2 },
    { label: 'Published Properties', value: s.publishedProperties, icon: Building2 },
    { label: 'Pending Property Approvals', value: s.pendingPropertyApprovals, icon: ClipboardCheck, highlight: s.pendingPropertyApprovals > 0 },
    { label: 'For Sale', value: s.propertiesForSale, icon: Star },
    { label: 'For Rent / Lease', value: s.propertiesForRent, icon: Star },
    { label: 'Sold Properties', value: s.soldProperties, icon: Building2 },
    { label: 'Rented Properties', value: s.rentedProperties, icon: Building2 },
    { label: 'Total Enquiries', value: s.totalEnquiries, icon: MessageSquare },
    { label: 'Scheduled Site Visits', value: s.scheduledSiteVisits, icon: CalendarClock },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-charcoal">Executive Dashboard</h1>
        <p className="text-sm text-charcoal-muted">
          Live database metrics across users, verifications, listings, and enquiries.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
        {kpis.map(({ label, value, icon: Icon, highlight }) => (
          <div
            key={label}
            className={`rounded-2xl border bg-white p-4 shadow-sm ${
              highlight ? 'border-gold ring-1 ring-gold/30' : 'border-[#EAE0CC]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
                {label}
              </span>
              <Icon className="h-4 w-4 text-gold" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-charcoal">{value ?? 0}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#EAE0CC] bg-white p-5">
          <h2 className="font-serif text-lg font-semibold text-charcoal">Monthly User Registrations</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyUsers || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE8DA" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#B68A42" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#EAE0CC] bg-white p-5">
          <h2 className="font-serif text-lg font-semibold text-charcoal">Monthly Property Submissions</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyProperties || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE8DA" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" fill="#B68A42" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#EAE0CC] bg-white p-5">
          <h2 className="font-serif text-lg font-semibold text-charcoal">Category Distribution</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.categoryDistribution || []}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label
                >
                  {(charts.categoryDistribution || []).map((_, idx) => (
                    <Cell key={idx} fill={GOLD_PALETTE[idx % GOLD_PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#EAE0CC] bg-white p-5">
          <h2 className="font-serif text-lg font-semibold text-charcoal">Enquiry Status Trends</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.enquiryTrends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE8DA" />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="count" fill="#222222" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#EAE0CC] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-charcoal">Recent Enquiries</h2>
            <Link to="/admin/enquiries" className="text-xs font-semibold text-gold hover:underline">View All</Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {(data.recentEnquiries || []).map((e) => (
              <div key={e._id} className="flex items-center justify-between gap-2 rounded-xl bg-ivory p-3 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-charcoal">{e.fullName} · {e.type}</p>
                  <p className="truncate text-charcoal-muted">{e.property?.title || 'General Enquiry'}</p>
                </div>
                <StatusBadge status={e.status} />
              </div>
            ))}
            {!(data.recentEnquiries || []).length && (
              <p className="text-xs text-charcoal-muted">No enquiries yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#EAE0CC] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-charcoal">Recent Owner Verifications</h2>
            <Link to="/admin/owner-verifications" className="text-xs font-semibold text-gold hover:underline">Review</Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {(data.recentVerifications || []).map((v) => (
              <div key={v._id} className="flex items-center justify-between gap-2 rounded-xl bg-ivory p-3 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-charcoal">{v.user?.fullName || 'Owner'}</p>
                  <p className="truncate text-charcoal-muted">{v.ownerType} · {formatDate(v.createdAt)}</p>
                </div>
                <StatusBadge status={v.status} />
              </div>
            ))}
            {!(data.recentVerifications || []).length && (
              <p className="text-xs text-charcoal-muted">No verification requests yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
