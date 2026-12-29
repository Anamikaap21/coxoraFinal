import { X, AlertTriangle, Inbox } from 'lucide-react';
import { statusBadgeClass } from '../../utils/formatters';

export function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 py-16">
      <img
        src="/assets/logo/coxora-estate-logo.webp"
        alt="Coxora Estate"
        className="h-16 w-16 rounded-xl object-contain opacity-90 shadow-sm"
      />
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-gold/25 border-t-gold" />
      <p className="text-sm font-medium text-charcoal-muted">{label}</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#ECE4D3] bg-white">
      <div className="h-56 w-full animate-pulse bg-[#EFE8DA]" />
      <div className="space-y-3 p-5">
        <div className="h-4 w-2/3 animate-pulse rounded bg-[#EFE8DA]" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-[#F5EFE2]" />
        <div className="h-6 w-1/3 animate-pulse rounded bg-[#EFE8DA]" />
        <div className="flex gap-2 pt-2">
          <div className="h-9 flex-1 animate-pulse rounded-lg bg-[#F5EFE2]" />
          <div className="h-9 flex-1 animate-pulse rounded-lg bg-[#EFE8DA]" />
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'No items found', description = '', action = null }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD2B8] bg-white/70 px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gold/10 text-gold">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="font-serif text-xl font-semibold text-charcoal">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm text-charcoal-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
        status
      )}`}
    >
      {status || '—'}
    </span>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div
        className={`max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-2xl border border-[#ECE4D3] bg-white shadow-2xl`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EFE8DA] bg-white px-6 py-4">
          <h3 className="font-serif text-xl font-semibold text-charcoal">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-charcoal-muted transition hover:bg-ivory hover:text-charcoal"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  danger = false,
  loading = false,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="flex gap-4">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            danger ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className="text-sm leading-relaxed text-charcoal-muted">{message}</p>
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onClose} className="btn-outline-gold !py-2">
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`inline-flex items-center justify-center rounded-lg px-5 py-2 text-sm font-semibold text-white transition disabled:opacity-60 ${
            danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-gold hover:bg-gold-dark'
          }`}
        >
          {loading ? 'Processing...' : confirmText}
        </button>
      </div>
    </Modal>
  );
}
