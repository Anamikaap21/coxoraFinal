import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import BrandLogo from '../../components/common/BrandLogo';
import { publicApi } from '../../services/api';
import { getApiError } from '../../utils/formatters';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentMsg, setSentMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await publicApi.post('/auth/forgot-password', { email });
      setSentMsg(data.message);
      toast.success('Reset instructions processed.');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-80px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#ECE4D3] bg-white p-8 shadow-luxury">
        <BrandLogo className="mx-auto h-11 w-auto" />
        <h1 className="mt-5 text-center font-serif text-2xl font-bold text-charcoal">Forgot Password</h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="label-luxury">Registered Email</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-luxury" />
          </div>
          <button type="submit" disabled={loading} className="btn-gold w-full">
            {loading ? 'Sending...' : 'Send Reset Instructions'}
          </button>
        </form>
        {sentMsg && <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{sentMsg}</p>}
        <p className="mt-5 text-center text-sm text-charcoal-muted">
          <Link to="/login" className="font-semibold text-gold hover:underline">Back to Login</Link>
        </p>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [form, setForm] = useState({ token: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await publicApi.post('/auth/reset-password', { token: form.token, password: form.password });
      toast.success('Password reset successfully. Please log in.');
      setForm({ token: '', password: '', confirmPassword: '' });
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-80px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#ECE4D3] bg-white p-8 shadow-luxury">
        <BrandLogo className="mx-auto h-11 w-auto" />
        <h1 className="mt-5 text-center font-serif text-2xl font-bold text-charcoal">Reset Password</h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="label-luxury">Reset Token</label>
            <input required value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} className="input-luxury" />
          </div>
          <div>
            <label className="label-luxury">New Password</label>
            <input required type="password" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-luxury" />
          </div>
          <div>
            <label className="label-luxury">Confirm Password</label>
            <input required type="password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="input-luxury" />
          </div>
          <button type="submit" disabled={loading} className="btn-gold w-full">
            {loading ? 'Updating...' : 'Reset Password'}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-charcoal-muted">
          <Link to="/login" className="font-semibold text-gold hover:underline">Back to Login</Link>
        </p>
      </div>
    </div>
  );
}
