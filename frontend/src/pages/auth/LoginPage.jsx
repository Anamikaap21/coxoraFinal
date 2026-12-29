import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { getApiError } from '../../utils/formatters';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(form);
      toast.success('Welcome back to Coxora Estate.');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-80px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#ECE4D3] bg-white p-8 shadow-luxury">
        <div className="text-center">
          <BrandLogo className="mx-auto w-[124px] h-auto" />
          <h1 className="mt-5 font-serif text-2xl font-bold text-charcoal">Sign In to Your Account</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Access your saved properties, enquiries, and listings.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label className="label-luxury">Email Address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="input-luxury pl-9"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="label-luxury">Password</label>
              <Link to="/forgot-password" className="text-xs font-medium text-gold hover:underline">
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
              <input
                required
                type={showPwd ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Enter your password"
                className="input-luxury pl-9 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-muted hover:text-charcoal"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-gold w-full">
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 space-y-2 border-t border-[#F0E8D8] pt-5 text-center text-sm text-charcoal-muted">
          <p>
            New buyer or tenant?{' '}
            <Link to="/register" className="font-semibold text-gold hover:underline">
              Register as Customer
            </Link>
          </p>
          <p>
            Own a property to list?{' '}
            <Link to="/register-owner" className="font-semibold text-gold hover:underline">
              Register as Property Owner
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
