import React, { useEffect, useState } from 'react';
import apiClient from '../apiClient';
import { X, Search, Loader2, ArrowRightLeft, Send, PlusCircle, ArrowDownToLine } from 'lucide-react';

const TABS = [
  { id: 'id-to-id', label: 'ID TO ID', icon: Send },
  { id: 'wallet-to-wallet', label: 'WALLET TO WALLET', icon: ArrowRightLeft },
  { id: 'add-money', label: 'ADD MONEY', icon: PlusCircle },
  { id: 'withdraw', label: 'WITHDRAW', icon: ArrowDownToLine }
];

const SOURCE_BUCKETS = [
  { key: 'mainWallet', label: 'Main Wallet' },
  { key: 'uplineWallet', label: 'Upline Wallet' },
  { key: 'downlineWallet', label: 'Downline Wallet' },
  { key: 'performanceWallet', label: 'Performance Wallet' },
  { key: 'bookingWallet', label: 'Booking Wallet' },
  { key: 'magicIncome', label: 'Magic Income' },
  { key: 'matrixIncome', label: 'Matrix Income' },
  { key: 'infinityGrowthFund', label: 'Infinity Growth Fund' }
];

const FundOperationsModal = ({ isOpen, initialTab = 'id-to-id', wallet, onClose, onSuccess }) => {
  const [tab, setTab] = useState(initialTab);
  const [bankInfo, setBankInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [idForm, setIdForm] = useState({ recipientIdentifier: '', walletType: 'mainWallet', amount: '', transactionPassword: '' });
  const [recipientPreview, setRecipientPreview] = useState(null);

  const [w2wForm, setW2wForm] = useState({ sourceBucket: 'uplineWallet', targetBucket: 'mainWallet', amount: '' });
  const [addForm, setAddForm] = useState({ amount: '', utrNumber: '', paymentMethod: 'UPI' });
  const [withdrawForm, setWithdrawForm] = useState({ amount: '', bucket: 'mainWallet' });

  useEffect(() => {
    setTab(initialTab);
    setError('');
    setMessage('');
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    apiClient.get('/settings')
      .then((res) => setBankInfo(res.data?.companyBank || null))
      .catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const lookupRecipient = async () => {
    if (!idForm.recipientIdentifier.trim()) return;
    setError('');
    try {
      const res = await apiClient.get(`/users/lookup/${encodeURIComponent(idForm.recipientIdentifier.trim())}`);
      setRecipientPreview(res.data);
    } catch (err) {
      setRecipientPreview(null);
      setError(err?.message || 'User not found');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      if (tab === 'id-to-id') {
        const res = await apiClient.post('/wallet/transfer-id', idForm);
        setMessage(res.message || 'Transfer completed');
      } else if (tab === 'wallet-to-wallet') {
        const res = await apiClient.post('/wallet/transfer-internal', w2wForm);
        setMessage(res.message || 'Internal transfer completed');
      } else if (tab === 'add-money') {
        const res = await apiClient.post('/wallet/add-money', addForm);
        setMessage(res.message || 'Add money request submitted');
      } else if (tab === 'withdraw') {
        const res = await apiClient.post('/wallet/withdraw', withdrawForm);
        setMessage(res.message || 'Withdrawal requested');
      }
      onSuccess?.();
    } catch (err) {
      setError(err?.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="card max-w-xl w-full overflow-hidden border-slate-200 shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Fund Operations</h3>
            <p className="text-xs text-slate-500">
              Main Wallet Balance: ₹{Number(wallet?.mainWallet || 0).toLocaleString()}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 p-2 bg-slate-100 border-b border-slate-200">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => { setTab(t.id); setError(''); setMessage(''); }}
                className={`py-2 px-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  tab === t.id ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 hidden sm:inline" />
                {t.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 bg-white">
          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{error}</div>}
          {message && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-2 rounded-lg text-sm">{message}</div>}

          {tab === 'id-to-id' && (
            <div className="space-y-3">
              <div>
                <label className="label-text">Recipient ID or Mobile</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={idForm.recipientIdentifier}
                    onChange={(e) => setIdForm({ ...idForm, recipientIdentifier: e.target.value })}
                    placeholder="e.g. u_sr_big or 9000000001"
                    className="input-field"
                  />
                  <button type="button" onClick={lookupRecipient} className="btn-secondary shrink-0 flex items-center gap-1 text-xs">
                    <Search className="w-3.5 h-3.5" /> Lookup
                  </button>
                </div>
                {recipientPreview && (
                  <p className="text-xs text-emerald-600 font-medium mt-1">
                    Verified: {recipientPreview.name} ({recipientPreview.role})
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Select Wallet</label>
                  <select
                    value={idForm.walletType}
                    onChange={(e) => setIdForm({ ...idForm, walletType: e.target.value })}
                    className="input-field"
                  >
                    <option value="mainWallet">Main Wallet</option>
                    <option value="uplineWallet">Income Wallet</option>
                    <option value="performanceWallet">Bonus Wallet</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Amount (₹)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={idForm.amount}
                    onChange={(e) => setIdForm({ ...idForm, amount: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="label-text">Transaction Password (T-PIN, default: 1234)</label>
                <input
                  type="password"
                  value={idForm.transactionPassword}
                  onChange={(e) => setIdForm({ ...idForm, transactionPassword: e.target.value })}
                  placeholder="Enter T-PIN if configured"
                  className="input-field"
                />
              </div>

              <button type="submit" disabled={loading} className="w-full btn-primary flex justify-center items-center gap-2">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Send Funds
              </button>
            </div>
          )}

          {tab === 'wallet-to-wallet' && (
            <div className="space-y-3">
              <div>
                <label className="label-text">Select Source Wallet</label>
                <select
                  value={w2wForm.sourceBucket}
                  onChange={(e) => setW2wForm({ ...w2wForm, sourceBucket: e.target.value })}
                  className="input-field"
                >
                  {SOURCE_BUCKETS.map((b) => (
                    <option key={b.key} value={b.key}>
                      {b.label} (₹{Number(wallet?.[b.key] || 0).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-text">Select Target Wallet</label>
                <select
                  value={w2wForm.targetBucket}
                  onChange={(e) => setW2wForm({ ...w2wForm, targetBucket: e.target.value })}
                  className="input-field"
                >
                  <option value="mainWallet">Main Wallet</option>
                  <option value="stitchingWallet">Stitching Wallet</option>
                </select>
              </div>
              <div>
                <label className="label-text">Amount to Transfer (₹)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={w2wForm.amount}
                  onChange={(e) => setW2wForm({ ...w2wForm, amount: e.target.value })}
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={loading} className="w-full btn-primary flex justify-center items-center gap-2">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Proceed to Transfer
              </button>
            </div>
          )}

          {tab === 'add-money' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <p className="font-bold text-amber-700 uppercase tracking-wider mb-1">Company Bank &amp; UPI Details</p>
                <p className="text-slate-600">Bank: <span className="text-slate-900 font-semibold">{bankInfo?.bankName || 'HDFC Bank'}</span> · {bankInfo?.accountTitle || "Lord's Bespoke Official"}</p>
                <p className="text-slate-600">A/C: <span className="text-slate-900 font-semibold">{bankInfo?.accountNumber || '50200012345678'}</span> · IFSC: <span className="text-slate-900 font-semibold">{bankInfo?.ifsc || 'HDFC0001234'}</span></p>
                <p className="text-slate-600">UPI ID: <span className="text-amber-700 font-semibold">{bankInfo?.upiId || 'lordsbespoke@hdfcbank'}</span></p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Amount Paid (₹)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={addForm.amount}
                    onChange={(e) => setAddForm({ ...addForm, amount: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Payment Method</label>
                  <select
                    value={addForm.paymentMethod}
                    onChange={(e) => setAddForm({ ...addForm, paymentMethod: e.target.value })}
                    className="input-field"
                  >
                    <option value="UPI">UPI</option>
                    <option value="BANK">Bank Transfer</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label-text">UTR / Transaction ID (12-digit)</label>
                <input
                  type="text"
                  required
                  value={addForm.utrNumber}
                  onChange={(e) => setAddForm({ ...addForm, utrNumber: e.target.value })}
                  placeholder="Enter UTR reference number"
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={loading} className="w-full btn-primary flex justify-center items-center gap-2">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Submit Request
              </button>
            </div>
          )}

          {tab === 'withdraw' && (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                Minimum withdrawal is ₹500. Ensure your Bank Account or UPI ID is saved in Digital ID &amp; Profile.
              </div>
              <div>
                <label className="label-text">Withdraw From</label>
                <select
                  value={withdrawForm.bucket}
                  onChange={(e) => setWithdrawForm({ ...withdrawForm, bucket: e.target.value })}
                  className="input-field"
                >
                  <option value="mainWallet">Main Wallet (₹{Number(wallet?.mainWallet || 0).toLocaleString()})</option>
                  <option value="stitchingWallet">Stitching Wallet (₹{Number(wallet?.stitchingWallet || 0).toLocaleString()})</option>
                </select>
              </div>
              <div>
                <label className="label-text">Withdrawal Amount (₹)</label>
                <input
                  type="number"
                  min="500"
                  required
                  value={withdrawForm.amount}
                  onChange={(e) => setWithdrawForm({ ...withdrawForm, amount: e.target.value })}
                  placeholder="Min ₹500"
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={loading} className="w-full btn-primary flex justify-center items-center gap-2">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Proceed to Withdraw
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default FundOperationsModal;
