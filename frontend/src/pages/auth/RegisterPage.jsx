import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import BrandLogo from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { getApiError } from '../../utils/formatters';

export default function RegisterPage() {
  const { registerCustomer } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    if (!form.acceptTerms) {
      toast.error('Please accept the Terms & Conditions.');
      return;
    }
    setSubmitting(true);
    try {
      await registerCustomer({
        fullName: form.fullName,
        email: form.email,
        mobile: form.mobile,
        password: form.password,
        acceptTerms: form.acceptTerms,
      });
      toast.success('Account created! Welcome to Coxora Estate.');
      navigate('/');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-80px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-3xl border border-[#ECE4D3] bg-white p-8 shadow-luxury">
        <div className="text-center">
          <BrandLogo className="mx-auto w-[120px] h-auto" />
          <h1 className="mt-4 font-serif text-2xl font-bold text-charcoal">
            Create Customer Account
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            No identity documents required to browse, save, or enquire about properties.
          </p>
        </div>

        <div className="mt-5 flex gap-2 rounded-xl bg-ivory p-1">
          <span className="flex-1 rounded-lg bg-gold py-2 text-center text-xs font-semibold text-white">
            Buyer / Customer
          </span>
          <Link
            to="/register-owner"
            className="flex-1 rounded-lg py-2 text-center text-xs font-semibold text-charcoal hover:text-gold"
          >
            Property Owner / Seller
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="label-luxury">Full Name *</label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="input-luxury"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-luxury">Email Address *</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-luxury"
              />
            </div>
            <div>
              <label className="label-luxury">Mobile Number *</label>
              <input
                required
                type="tel"
                pattern="[6-9][0-9]{9}"
                placeholder="9876543210"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                className="input-luxury"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-luxury">Password *</label>
              <input
                required
                type="password"
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 8 chars, Aa1!"
                className="input-luxury"
              />
            </div>
            <div>
              <label className="label-luxury">Confirm Password *</label>
              <input
                required
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="input-luxury"
              />
            </div>
          </div>
          <p className="text-[11px] text-charcoal-muted">
            Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.
          </p>

          <label className="flex items-start gap-2 text-xs text-charcoal/85">
            <input
              type="checkbox"
              checked={form.acceptTerms}
              onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-gold text-gold focus:ring-gold"
            />
            <span>
              I agree to the{' '}
              <Link to="/terms-and-conditions" className="font-semibold text-gold hover:underline">
                Terms & Conditions
              </Link>{' '}
              and{' '}
              <Link to="/privacy-policy" className="font-semibold text-gold hover:underline">
                Privacy Policy
              </Link>.
            </span>
          </label>

          <button type="submit" disabled={submitting} className="btn-gold w-full">
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-charcoal-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-gold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
