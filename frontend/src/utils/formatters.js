const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(
  /\/api\/?$/,
  ''
);
const MEDIA_FALLBACK_ORIGIN = import.meta.env.DEV ? 'https://coxoraestate.com' : '';

export const formatINR = (amount, purpose = '') => {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return 'Price on Request';

  let formatted;
  if (purpose === 'For Rent' || purpose === 'For Lease') {
    formatted = `₹${num.toLocaleString('en-IN')}`;
    return `${formatted} / mo`;
  }

  if (num >= 10000000) {
    formatted = `₹${(num / 10000000).toFixed(num % 10000000 === 0 ? 0 : 2)} Cr`;
  } else if (num >= 100000) {
    formatted = `₹${(num / 100000).toFixed(num % 100000 === 0 ? 0 : 2)} Lac`;
  } else {
    formatted = `₹${num.toLocaleString('en-IN')}`;
  }
  return formatted;
};

export const formatFullINR = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '—';
  return `₹${num.toLocaleString('en-IN')}`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const resolveMediaUrl = (url) => {
  if (!url) {
    return 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80';
  }
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/uploads/')) return `${API_ORIGIN}${url}`;
  return url;
};

export const handleMediaError = (event) => {
  const image = event.currentTarget;
  if (!MEDIA_FALLBACK_ORIGIN) return;

  const failedUrl = new URL(image.src);
  if (!failedUrl.pathname.startsWith('/uploads/')) return;

  const fallbackUrl = new URL(`${failedUrl.pathname}${failedUrl.search}`, MEDIA_FALLBACK_ORIGIN);
  if (
    failedUrl.origin === fallbackUrl.origin ||
    image.dataset.mediaFallbackFor === failedUrl.href
  ) {
    return;
  }

  image.dataset.mediaFallbackFor = failedUrl.href;
  image.src = fallbackUrl.href;
};

export const getCoverImage = (property, useThumb = true) => {
  if (!property?.images?.length) {
    return resolveMediaUrl('');
  }
  const cover = property.images.find((i) => i.isCover) || property.images[0];
  return resolveMediaUrl(useThumb && cover?.thumbnailUrl ? cover.thumbnailUrl : cover?.url);
};

export const statusBadgeClass = (status = '') => {
  const s = String(status).toLowerCase();
  if (['approved', 'published', 'confirmed', 'converted', 'completed', 'active', 'ready to move', 'available'].includes(s)) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (['pending', 'pending approval', 'under review', 'new', 'rescheduled', 'under construction', 'reserved', 'interested', 'negotiation', 'contacted'].includes(s)) {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (['rejected', 'suspended', 'cancelled', 'archived', 'resubmission required', 'sold', 'rented'].includes(s)) {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  return 'bg-stone-100 text-stone-700 border-stone-200';
};

export const getApiError = (err, fallback = 'Something went wrong. Please try again.') => {
  return err?.response?.data?.message || err?.message || fallback;
};

export const AMENITIES_OPTIONS = [
  'Swimming Pool',
  'Clubhouse',
  '24x7 Security',
  'Private Elevator',
  'Gymnasium',
  'Power Backup',
  'Landscaped Gardens',
  'CCTV Security',
  'Modular Kitchen',
  'EV Charging',
  'Parking',
  'Gated Community',
  'Intercom',
  'Rainwater Harvesting',
  'Kids Play Zone',
  'Concierge',
  'Conference Suites',
  'Central HVAC',
];
