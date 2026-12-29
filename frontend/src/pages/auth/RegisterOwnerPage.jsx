import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Upload, X, FileText, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { getApiError } from '../../utils/formatters';

const ALLOWED_EXT = ['.pdf', '.jpg', '.jpeg', '.png'];
const MAX_BYTES = 10 * 1024 * 1024;

function FileDropInput({ label, required, file, onSelect, onClear, helper }) {
  const handleChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const ext = f.name.slice(f.name.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) {
      toast.error('Only PDF, JPG, JPEG, and PNG files are allowed.');
      return;
    }
    if (f.size > MAX_BYTES) {
      toast.error('File must be smaller than 10 MB.');
      return;
    }
    onSelect(f);
  };

  return (
    <div className="rounded-xl border border-dashed border-[#D8C8A8] bg-ivory/60 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">
            {label} {required && <span className="text-rose-600">*</span>}
          </p>
          {helper && <p className="mt-0.5 text-[11px] text-charcoal-muted">{helper}</p>}
        </div>
        {file && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg p-1 text-rose-600 hover:bg-rose-50"
            title="Remove file"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {file ? (
        <div className="mt-3 flex items-center gap-3 rounded-lg bg-white p-2.5 text-xs">
          {file.type.startsWith('image/') ? (
            <img
              src={URL.createObjectURL(file)}
              alt="preview"
              className="h-10 w-10 rounded object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded bg-gold/10 text-gold">
              <FileText className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-charcoal">{file.name}</p>
            <p className="text-[11px] text-charcoal-muted">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
          <label className="cursor-pointer font-semibold text-gold hover:underline">
            Replace
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleChange} />
          </label>
        </div>
      ) : (
        <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#E2D6BE] bg-white px-4 py-2.5 text-xs font-medium text-charcoal hover:border-gold hover:text-gold">
          <Upload className="h-4 w-4" />
          Choose PDF, JPG, or PNG (max 10 MB)
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleChange} />
        </label>
      )}
    </div>
  );
}

export default function RegisterOwnerPage() {
  const { registerOwner } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    street: '',
    city: '',
    state: '',
    pinCode: '',
    ownerType: 'Individual',
    identityDocumentType: 'PAN Card',
    verificationConsent: false,
    acceptTerms: false,
  });

  const [identityDoc, setIdentityDoc] = useState(null);
  const [addressProof, setAddressProof] = useState(null);
  const [businessDoc, setBusinessDoc] = useState(null);
  const [supportingDoc, setSupportingDoc] = useState(null);
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const needsBusinessDoc = form.ownerType === 'Builder' || form.ownerType === 'Agent';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    if (!identityDoc || !addressProof) {
      toast.error('Both mandatory Identity Document and Address Proof are required.');
      return;
    }
    if (needsBusinessDoc && !businessDoc) {
      toast.error('Business/Agent Registration document is required for Builders and Agents.');
      return;
    }
    if (!form.verificationConsent || !form.acceptTerms) {
      toast.error('Please accept verification consent and Terms & Conditions.');
      return;
    }

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
    fd.append('identityDocument', identityDoc);
    fd.append('addressProof', addressProof);
    if (businessDoc) fd.append('businessDocument', businessDoc);
    if (supportingDoc) fd.append('supportingDocuments', supportingDoc);

    setSubmitting(true);
    setProgress(0);
    try {
      await registerOwner(fd, (ev) => {
        if (ev.total) setProgress(Math.round((ev.loaded * 100) / ev.total));
      });
      toast.success('Registration submitted! Your verification is now pending admin review.');
      navigate('/verification-status');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="rounded-3xl border border-[#ECE4D3] bg-white p-6 shadow-luxury sm:p-10">
        <div className="text-center">
          <BrandLogo className="mx-auto w-[120px] h-auto" />
          <h1 className="mt-4 font-serif text-3xl font-bold text-charcoal">
            Property Owner Registration
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Mandatory document verification keeps Coxora Estate safe and trustworthy.
          </p>
        </div>

        <div className="mt-5 flex gap-2 rounded-xl bg-ivory p-1">
          <Link
            to="/register"
            className="flex-1 rounded-lg py-2 text-center text-xs font-semibold text-charcoal hover:text-gold"
          >
            Buyer / Customer
          </Link>
          <span className="flex-1 rounded-lg bg-gold py-2 text-center text-xs font-semibold text-white">
            Property Owner / Seller
          </span>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-gold/30 bg-gold/5 p-3.5 text-xs text-charcoal">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          <span>
            Documents are stored privately outside public directories and are accessible only to authorized administrators for verification.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-luxury">Full Name *</label>
              <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-luxury" />
            </div>
            <div>
              <label className="label-luxury">Owner Type *</label>
              <select value={form.ownerType} onChange={(e) => setForm({ ...form, ownerType: e.target.value })} className="input-luxury">
                <option value="Individual">Individual Owner</option>
                <option value="Builder">Builder / Developer</option>
                <option value="Agent">Real Estate Agent</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-luxury">Email Address *</label>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-luxury" />
            </div>
            <div>
              <label className="label-luxury">Mobile Number *</label>
              <input required type="tel" pattern="[6-9][0-9]{9}" placeholder="9876543210" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="input-luxury" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-luxury">Password *</label>
              <input required type="password" minLength={8} placeholder="Min 8 chars, Aa1!" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-luxury" />
            </div>
            <div>
              <label className="label-luxury">Confirm Password *</label>
              <input required type="password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="input-luxury" />
            </div>
          </div>

          <div>
            <label className="label-luxury">Complete Address *</label>
            <input required value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} className="input-luxury" />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-luxury">City *</label>
              <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-luxury" />
            </div>
            <div>
              <label className="label-luxury">State *</label>
              <input required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-luxury" />
            </div>
            <div>
              <label className="label-luxury">PIN Code *</label>
              <input required pattern="\d{6}" placeholder="110001" value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} className="input-luxury" />
            </div>
          </div>

          <div className="border-t border-[#EFE8DA] pt-5">
            <h2 className="font-serif text-lg font-semibold text-charcoal">
              Mandatory Verification Documents
            </h2>
            <div className="mt-3">
              <label className="label-luxury">Identity Document Type *</label>
              <select
                value={form.identityDocumentType}
                onChange={(e) => setForm({ ...form, identityDocumentType: e.target.value })}
                className="input-luxury"
              >
                <option value="PAN Card">PAN Card</option>
                <option value="Passport">Passport</option>
                <option value="Voter ID">Voter ID</option>
                <option value="Driving Licence">Driving Licence</option>
                <option value="Masked Aadhaar (Optional)">Masked Aadhaar (Optional)</option>
              </select>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FileDropInput
                label="Identity Document"
                required
                file={identityDoc}
                onSelect={setIdentityDoc}
                onClear={() => setIdentityDoc(null)}
                helper={form.identityDocumentType}
              />
              <FileDropInput
                label="Address Proof"
                required
                file={addressProof}
                onSelect={setAddressProof}
                onClear={() => setAddressProof(null)}
                helper="Utility bill, passport, bank statement, etc."
              />
              <FileDropInput
                label={form.ownerType === 'Builder' ? 'Business Registration' : 'Agent Registration'}
                required={needsBusinessDoc}
                file={businessDoc}
                onSelect={setBusinessDoc}
                onClear={() => setBusinessDoc(null)}
                helper={needsBusinessDoc ? 'Mandatory for Builders & Agents' : 'Optional for Individuals'}
              />
              <FileDropInput
                label="Additional Supporting Document"
                required={false}
                file={supportingDoc}
                onSelect={setSupportingDoc}
                onClear={() => setSupportingDoc(null)}
                helper="Optional"
              />
            </div>
          </div>

          <div className="space-y-2.5 text-xs text-charcoal/85">
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={form.verificationConsent}
                onChange={(e) => setForm({ ...form, verificationConsent: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-gold text-gold focus:ring-gold"
              />
              <span>
                I consent to Coxora Estate securely storing and reviewing my submitted documents solely for owner verification.
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={form.acceptTerms}
                onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-gold text-gold focus:ring-gold"
              />
              <span>
                I accept the{' '}
                <Link to="/terms-and-conditions" className="font-semibold text-gold hover:underline">
                  Terms & Conditions
                </Link>{' '}
                and{' '}
                <Link to="/privacy-policy" className="font-semibold text-gold hover:underline">
                  Privacy Policy
                </Link>.
              </span>
            </label>
          </div>

          {submitting && progress > 0 && (
            <div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-gold/15">
                <div className="h-full bg-gold transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-1 text-center text-xs text-charcoal-muted">Uploading... {progress}%</p>
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-gold w-full">
            {submitting ? 'Submitting Registration...' : 'Submit Owner Registration'}
          </button>
        </form>
      </div>
    </div>
  );
}
