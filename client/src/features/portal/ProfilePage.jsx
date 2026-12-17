import React, { useEffect, useState } from 'react';
import apiClient from '../../shared/apiClient';
import { useAuth } from '../auth/AuthContext';
import { IdCard, ShieldCheck, Loader2 } from 'lucide-react';

const ProfilePage = () => {
  const { refreshUser } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    address: '',
    newPassword: '',
    newTransactionPassword: '',
    bankName: '',
    accountHolderName: '',
    accountNumber: '',
    ifscCode: '',
    upiId: '',
    panNumber: '',
    aadharNumber: ''
  });

  useEffect(() => {
    apiClient.get('/users/me')
      .then((res) => {
        const u = res.data;
        setProfileData(u);
        setForm({
          name: u.name || '',
          mobile: u.mobile || '',
          email: u.email || '',
          address: u.profile?.address || '',
          newPassword: '',
          newTransactionPassword: '',
          bankName: u.bankDetails?.bankName || '',
          accountHolderName: u.bankDetails?.accountHolderName || '',
          accountNumber: u.bankDetails?.accountNumber || '',
          ifscCode: u.bankDetails?.ifscCode || '',
          upiId: u.bankDetails?.upiId || '',
          panNumber: u.kyc?.panNumber || '',
          aadharNumber: u.kyc?.aadharNumber || ''
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMsg('');
    try {
      const res = await apiClient.patch('/users/me', {
        name: form.name,
        mobile: form.mobile,
        email: form.email,
        address: form.address,
        newPassword: form.newPassword || undefined,
        newTransactionPassword: form.newTransactionPassword || undefined,
        bankDetails: {
          bankName: form.bankName,
          accountHolderName: form.accountHolderName,
          accountNumber: form.accountNumber,
          ifscCode: form.ifscCode,
          upiId: form.upiId
        },
        kyc: (form.panNumber || form.aadharNumber)
          ? { panNumber: form.panNumber, aadharNumber: form.aadharNumber }
          : undefined
      });
      setProfileData(res.data);
      setForm((prev) => ({ ...prev, newPassword: '', newTransactionPassword: '' }));
      await refreshUser();
      setMsg('Digital ID & Profile saved successfully!');
    } catch (err) {
      setError(err?.message || 'Error saving profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-amber-600">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Digital ID Card */}
      <div className="card p-6 border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <IdCard className="w-7 h-7" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-700">Digital ID · {profileData?.userCode}</p>
            <h2 className="text-xl font-extrabold text-slate-900">{profileData?.name}</h2>
            <p className="text-xs text-slate-500">
              Role: {profileData?.role} · Member Since: {profileData?.createdAt ? new Date(profileData.createdAt).toLocaleDateString() : 'Active'}
            </p>
          </div>
        </div>

        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold self-start ${
          profileData?.kyc?.status === 'APPROVED'
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : profileData?.kyc?.status === 'PENDING'
            ? 'bg-amber-50 text-amber-700 border border-amber-200'
            : 'bg-slate-100 text-slate-600'
        }`}>
          <ShieldCheck className="w-3.5 h-3.5" />
          KYC: {profileData?.kyc?.status || 'NOT_SUBMITTED'}
        </span>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{msg}</div>}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-700">Personal Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">User ID (Locked)</label>
              <input type="text" disabled value={profileData?.userCode || ''} className="input-field bg-slate-100 text-slate-500" />
            </div>
            <div>
              <label className="label-text">Role (Locked)</label>
              <input type="text" disabled value={profileData?.role || ''} className="input-field bg-slate-100 text-slate-500" />
            </div>
            <div>
              <label className="label-text">Full Name *</label>
              <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Phone Number *</label>
              <input type="text" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Email Address (Gmail)</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Address</label>
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" />
            </div>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-700">Security Settings</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">New Login Password (leave blank to keep)</label>
              <input
                type="password"
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                placeholder="Min 4 characters"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">New Fund Transfer Password (T-PIN)</label>
              <input
                type="password"
                value={form.newTransactionPassword}
                onChange={(e) => setForm({ ...form, newTransactionPassword: e.target.value })}
                placeholder="e.g. 1234"
                className="input-field"
              />
            </div>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-700">Bank &amp; Payment Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Bank Name</label>
              <input type="text" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Account Holder Name</label>
              <input type="text" value={form.accountHolderName} onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Account Number</label>
              <input type="text" value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">IFSC Code</label>
              <input type="text" value={form.ifscCode} onChange={(e) => setForm({ ...form, ifscCode: e.target.value })} className="input-field" />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">UPI ID</label>
              <input type="text" value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} className="input-field" />
            </div>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-700">KYC Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">PAN Card Number</label>
              <input type="text" value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value })} className="input-field uppercase" />
            </div>
            <div>
              <label className="label-text">Aadhaar Card Number</label>
              <input type="text" value={form.aadharNumber} onChange={(e) => setForm({ ...form, aadharNumber: e.target.value })} className="input-field" />
            </div>
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          Save Changes
        </button>
      </form>
    </div>
  );
};

export default ProfilePage;
