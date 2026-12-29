import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../../components/common/BrandLogo';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { getApiError } from '../../utils/formatters';

export default function AdminLoginPage() {
  const { loginAdmin, logoutAdmin, sessionMessage } = useAdminAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  // Entering /admin or /admin/login ALWAYS invalidates any old lingering admin session
  // and requires fresh credentials before granting access to the dashboard.
  useEffect(() => {
    logoutAdmin({ expired: false, redirect: false, broadcast: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await loginAdmin(form);
      toast.success('Welcome to Coxora Estate Admin Portal.');
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#181818] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#222222] p-8 shadow-2xl">
        <div className="text-center">
          <div className="flex justify-center">
            <BrandLogo className="w-[120px] h-auto" onDark />
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-gold-light">
            <ShieldCheck className="h-3.5 w-3.5" /> Restricted Admin Portal
          </div>
          <h1 className="mt-3 font-serif text-2xl font-bold text-white">Administrator Sign In</h1>
          <p className="mt-1 text-xs text-white/60">
            Fresh credentials are required to access the admin panel. Sessions expire after 15 minutes of inactivity.
          </p>
        </div>

        {sessionMessage && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{sessionMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/75">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                required
                type="email"
                autoComplete="off"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-white/15 bg-[#181818] px-9 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-gold focus:outline-none"
                placeholder="Enter administrator email"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/75">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                required
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-lg border border-white/15 bg-[#181818] px-9 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-gold focus:outline-none"
                placeholder="Enter administrator password"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-gold w-full">
            {submitting ? 'Authenticating...' : 'Sign In to Admin Panel'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-white/50">
          <Link to="/" className="hover:text-gold-light">← Return to Public Website</Link>
        </p>
      </div>
    </div>
  );
}
