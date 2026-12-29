import { useEffect, useState } from 'react';
import { Trash2, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/api';
import { formatDateTime, getApiError } from '../../utils/formatters';
import { PageLoader, StatusBadge } from '../../components/common/UI';

export function AdminCategoriesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', group: 'Residential', hasBedrooms: true, hasFloorDetails: true, hasFurnishing: true });

  const load = () => adminApi.get('/admin/categories').then((r) => setItems(r.data.data?.categories || [])).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try {
      await adminApi.post('/admin/categories', form);
      toast.success('Category added.');
      setForm({ name: '', group: 'Residential', hasBedrooms: true, hasFloorDetails: true, hasFurnishing: true });
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const toggleActive = async (c) => {
    await adminApi.patch(`/admin/categories/${c._id}`, { isActive: !c.isActive });
    load();
  };

  if (loading) return <PageLoader />;
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-bold text-charcoal">Property Categories</h1>
      <form onSubmit={add} className="flex flex-wrap gap-3 rounded-2xl border border-[#EAE0CC] bg-white p-5">
        <input required placeholder="Category name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-luxury !w-64" />
        <select value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} className="input-luxury !w-44">
          <option>Residential</option><option>Plots & Land</option><option>Commercial</option>
        </select>
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={form.hasBedrooms} onChange={(e) => setForm({ ...form, hasBedrooms: e.target.checked })} /> BHK Fields</label>
        <button type="submit" className="btn-gold">Add Category</button>
      </form>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {items.map((c) => (
          <div key={c._id} className="flex items-center justify-between rounded-xl border border-[#EAE0CC] bg-white p-4 text-sm">
            <div>
              <p className="font-semibold text-charcoal">{c.name}</p>
              <p className="text-xs text-charcoal-muted">{c.group}</p>
            </div>
            <button type="button" onClick={() => toggleActive(c)} className={`rounded-full px-3 py-1 text-xs font-semibold ${c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
              {c.isActive ? 'Active' : 'Inactive'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminLocationsPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ city: '', state: '', localities: '', image: '' });
  const load = () => adminApi.get('/admin/locations').then((r) => setItems(r.data.data?.locations || []));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try {
      await adminApi.post('/admin/locations', form);
      toast.success('Location added.');
      setForm({ city: '', state: '', localities: '', image: '' });
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-bold text-charcoal">Locations</h1>
      <form onSubmit={add} className="grid gap-3 rounded-2xl border border-[#EAE0CC] bg-white p-5 sm:grid-cols-4">
        <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-luxury" />
        <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-luxury" />
        <input placeholder="Localities (comma-sep)" value={form.localities} onChange={(e) => setForm({ ...form, localities: e.target.value })} className="input-luxury" />
        <button type="submit" className="btn-gold">Add Location</button>
      </form>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((l) => (
          <div key={l._id} className="rounded-xl border border-[#EAE0CC] bg-white p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-serif text-lg font-semibold text-charcoal">{l.city}</p>
                <p className="text-xs text-charcoal-muted">{l.state}</p>
              </div>
              <button type="button" onClick={async () => { await adminApi.delete(`/admin/locations/${l._id}`); load(); }} className="text-rose-500">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-charcoal-muted">{(l.localities || []).join(', ')}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminBannersPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title: '', subtitle: '', imageUrl: '', ctaText: 'Explore Properties', ctaLink: '/properties' });
  const load = () => adminApi.get('/admin/banners').then((r) => setItems(r.data.data?.banners || []));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try {
      await adminApi.post('/admin/banners', form);
      toast.success('Banner added.');
      setForm({ title: '', subtitle: '', imageUrl: '', ctaText: 'Explore Properties', ctaLink: '/properties' });
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-bold text-charcoal">Website Banners</h1>
      <form onSubmit={add} className="grid gap-3 rounded-2xl border border-[#EAE0CC] bg-white p-5 sm:grid-cols-2">
        <input required placeholder="Banner Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-luxury" />
        <input required placeholder="Image URL" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="input-luxury" />
        <input placeholder="Subtitle" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="input-luxury sm:col-span-2" />
        <button type="submit" className="btn-gold sm:col-span-2">Add Banner</button>
      </form>
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((b) => (
          <div key={b._id} className="overflow-hidden rounded-2xl border border-[#EAE0CC] bg-white">
            <img src={b.imageUrl} alt="" className="h-36 w-full object-cover" />
            <div className="flex items-center justify-between p-4">
              <div>
                <p className="font-semibold text-charcoal">{b.title}</p>
                <p className="text-xs text-charcoal-muted">{b.subtitle}</p>
              </div>
              <button type="button" onClick={async () => { await adminApi.delete(`/admin/banners/${b._id}`); load(); }} className="text-rose-500">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminTestimonialsPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: '', role: 'Buyer', city: '', quote: '' });
  const load = () => adminApi.get('/admin/testimonials').then((r) => setItems(r.data.data?.testimonials || []));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try {
      await adminApi.post('/admin/testimonials', form);
      toast.success('Testimonial added.');
      setForm({ name: '', role: 'Buyer', city: '', quote: '' });
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-bold text-charcoal">Testimonials</h1>
      <p className="text-sm text-charcoal-muted">Publish only verified client testimonials here.</p>
      <form onSubmit={add} className="grid gap-3 rounded-2xl border border-[#EAE0CC] bg-white p-5 sm:grid-cols-3">
        <input required placeholder="Client Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-luxury" />
        <input placeholder="Role (e.g. Homebuyer)" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="input-luxury" />
        <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-luxury" />
        <textarea required rows="2" placeholder="Quote" value={form.quote} onChange={(e) => setForm({ ...form, quote: e.target.value })} className="input-luxury sm:col-span-3" />
        <button type="submit" className="btn-gold">Add Testimonial</button>
      </form>
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((t) => (
          <div key={t._id} className="flex justify-between gap-4 rounded-xl border border-[#EAE0CC] bg-white p-4 text-sm">
            <div>
              <p className="italic text-charcoal/85">"{t.quote}"</p>
              <p className="mt-2 text-xs font-semibold text-charcoal">{t.name} · {t.role} {t.city && `· ${t.city}`}</p>
            </div>
            <button type="button" onClick={async () => { await adminApi.delete(`/admin/testimonials/${t._id}`); load(); }} className="text-rose-500">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminContentPage() {
  const [content, setContent] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi.get('/admin/content').then((r) => setContent(r.data.data?.content));
  }, []);

  if (!content) return <PageLoader />;

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.patch('/admin/content', content);
      toast.success('Website content saved & synced!');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="mx-auto max-w-4xl space-y-6">
      <h1 className="font-serif text-3xl font-bold text-charcoal">Website Content</h1>
      <div className="space-y-4 rounded-2xl border border-[#EAE0CC] bg-white p-6">
        <h2 className="font-serif text-lg font-semibold">Hero Section</h2>
        <input value={content.hero?.heading || ''} onChange={(e) => setContent({ ...content, hero: { ...content.hero, heading: e.target.value } })} className="input-luxury" placeholder="Hero Heading" />
        <textarea rows="2" value={content.hero?.subheading || ''} onChange={(e) => setContent({ ...content, hero: { ...content.hero, subheading: e.target.value } })} className="input-luxury" placeholder="Hero Subheading" />
        <input value={content.hero?.backgroundImage || ''} onChange={(e) => setContent({ ...content, hero: { ...content.hero, backgroundImage: e.target.value } })} className="input-luxury" placeholder="Hero Background Image URL" />
      </div>
      <div className="space-y-4 rounded-2xl border border-[#EAE0CC] bg-white p-6">
        <h2 className="font-serif text-lg font-semibold">Official Contact Details</h2>
        <input value={content.contact?.officeAddress || ''} onChange={(e) => setContent({ ...content, contact: { ...content.contact, officeAddress: e.target.value } })} className="input-luxury" placeholder="Office Address" />
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={content.contact?.businessEmail || ''} onChange={(e) => setContent({ ...content, contact: { ...content.contact, businessEmail: e.target.value } })} className="input-luxury" placeholder="Business Email" />
          <input value={content.contact?.phonePrimary || ''} onChange={(e) => setContent({ ...content, contact: { ...content.contact, phonePrimary: e.target.value } })} className="input-luxury" placeholder="Primary Phone" />
        </div>
        <input value={content.contact?.workingHours || ''} onChange={(e) => setContent({ ...content, contact: { ...content.contact, workingHours: e.target.value } })} className="input-luxury" placeholder="Working Hours" />
      </div>
      <button type="submit" disabled={saving} className="btn-gold">
        {saving ? 'Saving...' : 'Save Website Content'}
      </button>
    </form>
  );
}

export function AdminNotificationsPage() {
  const [items, setItems] = useState([]);
  const load = () => adminApi.get('/admin/notifications').then((r) => setItems(r.data.data?.notifications || []));
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold text-charcoal">Admin Notifications</h1>
        <button type="button" onClick={async () => { await adminApi.patch('/admin/notifications/all/read'); load(); }} className="btn-outline-gold !py-1.5 text-xs">
          <Check className="h-3.5 w-3.5" /> Mark All Read
        </button>
      </div>
      <div className="space-y-2.5">
        {items.map((n) => (
          <div key={n._id} className={`rounded-xl border p-4 text-sm ${n.isRead ? 'border-[#EAE0CC] bg-white' : 'border-gold bg-gold/5'}`}>
            <div className="flex justify-between gap-2">
              <p className="font-semibold text-charcoal">{n.title}</p>
              <span className="text-[11px] text-charcoal-muted">{formatDateTime(n.createdAt)}</span>
            </div>
            <p className="mt-1 text-xs text-charcoal-muted">{n.message}</p>
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-charcoal-muted">No notifications yet.</p>}
      </div>
    </div>
  );
}

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    adminApi.get('/admin/audit-logs').then((r) => setLogs(r.data.data?.logs || []));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-bold text-charcoal">Audit Logs</h1>
      <div className="overflow-x-auto rounded-2xl border border-[#EAE0CC] bg-white">
        <table className="min-w-full divide-y divide-[#EFE8DA] text-left text-xs">
          <thead className="bg-ivory text-[11px] uppercase text-charcoal-muted">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5EFE2]">
            {logs.map((l) => (
              <tr key={l._id}>
                <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                <td className="px-4 py-3">{l.actorEmail || l.actorRole}</td>
                <td className="px-4 py-3"><StatusBadge status={l.action} /></td>
                <td className="px-4 py-3">{l.targetModel} {l.targetId ? `(${l.targetId.slice(-6)})` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const [settings, setSettings] = useState(null);
  useEffect(() => {
    adminApi.get('/admin/settings').then((r) => setSettings(r.data.data?.settings));
  }, []);

  if (!settings) return <PageLoader />;
  const save = async (e) => {
    e.preventDefault();
    try {
      await adminApi.patch('/admin/settings', settings);
      toast.success('Platform settings saved.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  return (
    <form onSubmit={save} className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-[#EAE0CC] bg-white p-6">
      <h1 className="font-serif text-3xl font-bold text-charcoal">Platform Settings</h1>
      <label className="flex items-center justify-between text-sm">
        <span>Allow New Owner Registrations</span>
        <input type="checkbox" checked={settings.allowOwnerRegistration} onChange={(e) => setSettings({ ...settings, allowOwnerRegistration: e.target.checked })} />
      </label>
      <label className="flex items-center justify-between text-sm">
        <span>Require Re-approval on Material Edit</span>
        <input type="checkbox" checked={settings.requireReapprovalOnEdit} onChange={(e) => setSettings({ ...settings, requireReapprovalOnEdit: e.target.checked })} />
      </label>
      <div>
        <label className="label-luxury">Admin Inactivity Timeout (minutes)</label>
        <input type="number" min="5" max="240" value={settings.adminInactivityMinutes} onChange={(e) => setSettings({ ...settings, adminInactivityMinutes: Number(e.target.value) })} className="input-luxury" />
      </div>
      <div>
        <label className="label-luxury">Document Retention Policy (days)</label>
        <input type="number" min="30" value={settings.documentRetentionDays} onChange={(e) => setSettings({ ...settings, documentRetentionDays: Number(e.target.value) })} className="input-luxury" />
      </div>
      <button type="submit" className="btn-gold">Save Settings</button>
    </form>
  );
}
