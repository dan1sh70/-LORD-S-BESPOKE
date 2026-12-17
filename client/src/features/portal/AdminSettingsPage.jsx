import React, { useCallback, useEffect, useState } from 'react';
import apiClient from '../../shared/apiClient';
import {
  Users,
  CheckSquare,
  Wallet,
  ShieldCheck,
  Sliders,
  Lock,
  AlertTriangle,
  Play,
  Search,
  Edit3,
  Plus,
  X,
  Save,
  Loader2
} from 'lucide-react';

const MODULES = [
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'requests', label: 'All Requests', icon: CheckSquare },
  { id: 'wallets', label: 'Wallet Management', icon: Wallet },
  { id: 'admin-wallets', label: 'Admin Wallets', icon: ShieldCheck },
  { id: 'income', label: 'Income Settings', icon: Sliders },
  { id: 'permissions', label: 'Permissions', icon: Lock },
  { id: 'system', label: 'System Settings', icon: AlertTriangle }
];

const INCOME_TABS = [
  { id: 'stitching', label: 'Stitching Rates' },
  { id: 'worker', label: 'Worker Income' },
  { id: 'deductions', label: 'Deductions' },
  { id: 'upline', label: 'Upline Income' },
  { id: 'downline', label: 'Downline Income' },
  { id: 'magic', label: 'Magic Bonus' },
  { id: 'matrix', label: 'Matrix Income' },
  { id: 'investment', label: 'Investment' },
  { id: 'material', label: 'Material' }
];

const ROLES = ['ADMIN', 'SHOWROOM', 'MASTER_CUTTER', 'TAILOR', 'FINISHER', 'PRESS', 'DELIVERY'];

const AdminSettingsPage = () => {
  const [activeModule, setActiveModule] = useState('users');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  // Data
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({ name: '', mobile: '', password: 'password123', role: 'TAILOR', designation: '' });

  const [requests, setRequests] = useState({ addMoneyRequests: [], withdrawals: [], kycUsers: [] });
  const [reqTab, setReqTab] = useState('add-money');

  const [walletOverview, setWalletOverview] = useState({ summary: {}, wallets: [], adminWallets: [] });
  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ type: 'CREDIT', bucket: 'mainWallet', amount: '', reason: '' });

  const [settings, setSettings] = useState(null);
  const [incomeTab, setIncomeTab] = useState('stitching');
  const [selectedQuality, setSelectedQuality] = useState('Normal');

  const notify = (msg) => {
    setToast(msg);
    setError('');
    setTimeout(() => setToast(''), 3500);
  };

  const loadAll = useCallback(async () => {
    try {
      const [uRes, rRes, wRes, sRes] = await Promise.all([
        apiClient.get('/users'),
        apiClient.get('/wallet/requests'),
        apiClient.get('/wallet/admin-overview'),
        apiClient.get('/settings')
      ]);
      setUsers(uRes.data || []);
      setRequests(rRes.data || { addMoneyRequests: [], withdrawals: [], kycUsers: [] });
      setWalletOverview(wRes.data || { summary: {}, wallets: [], adminWallets: [] });
      setSettings(sRes.data);
    } catch (err) {
      setError(err?.message || 'Error loading admin console');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const runDemoOrder = async () => {
    try {
      const res = await apiClient.post('/orders/demo');
      notify(`Demo order ${res.data?.orderNumber} created!`);
    } catch (err) {
      setError(err?.message || 'Failed to run demo order');
    }
  };

  const saveEditUser = async (e) => {
    e.preventDefault();
    try {
      await apiClient.patch(`/users/${editingUser._id}`, {
        name: editingUser.name,
        mobile: editingUser.mobile,
        role: editingUser.role,
        designation: editingUser.designation,
        permissions: editingUser.permissions,
        newPassword: editingUser.newPassword || undefined,
        newTransactionPassword: editingUser.newTransactionPassword || undefined
      });
      setEditingUser(null);
      notify('User profile updated');
      loadAll();
    } catch (err) {
      setError(err?.message || 'Update failed');
    }
  };

  const createNewUser = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/auth/register', newUserForm);
      setShowAddUser(false);
      setNewUserForm({ name: '', mobile: '', password: 'password123', role: 'TAILOR', designation: '' });
      notify('New partner created');
      loadAll();
    } catch (err) {
      setError(err?.message || 'Failed to register user');
    }
  };

  const handleRequestAction = async (kind, id, status) => {
    try {
      const rejectionReason = status === 'REJECTED' ? window.prompt('Reason for rejection:') || 'Rejected by Admin' : undefined;
      await apiClient.patch(`/wallet/requests/${kind}/${id}`, { status, rejectionReason });
      notify(`Request ${status.toLowerCase()}`);
      loadAll();
    } catch (err) {
      setError(err?.message || 'Action failed');
    }
  };

  const submitWalletAdjust = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/wallet/admin-adjust', {
        userId: adjustModal.userId._id,
        ...adjustForm
      });
      setAdjustModal(null);
      setAdjustForm({ type: 'CREDIT', bucket: 'mainWallet', amount: '', reason: '' });
      notify('Wallet adjusted');
      loadAll();
    } catch (err) {
      setError(err?.message || 'Adjustment failed');
    }
  };

  const saveIncomeSettings = async () => {
    try {
      const res = await apiClient.patch('/settings', settings);
      setSettings(res.data);
      notify('Income & rate settings saved');
    } catch (err) {
      setError(err?.message || 'Save failed');
    }
  };

  const handleFactoryReset = async () => {
    if (!window.confirm('Factory Reset will wipe orders, wallets, and requests and restore the 21 demo personas. Continue?')) return;
    try {
      await apiClient.post('/settings/factory-reset');
      notify('System reset to clean demo state');
      loadAll();
    } catch (err) {
      setError(err?.message || 'Reset failed');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-amber-600">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.userCode || '').toLowerCase().includes(q) ||
      (u.mobile || '').toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q)
    );
  });

  const qualities = settings?.clothQualities || [];
  const garments = settings?.garmentTypes || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Super Admin Control Center</h2>
          <p className="text-xs text-slate-500 mt-0.5">Manage partners, requests, wallets, rate matrices &amp; system settings</p>
        </div>
        <button type="button" onClick={runDemoOrder} className="btn-primary text-xs flex items-center gap-1.5 self-start">
          <Play className="w-3.5 h-3.5" /> Run Demo Order
        </button>
      </div>

      {toast && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{toast}</div>}
      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      {/* Module Selector */}
      <div className="flex flex-wrap gap-2">
        {MODULES.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveModule(m.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer ${
                activeModule === m.id
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {m.label}
            </button>
          );
        })}
      </div>

      {/* 1. USER MANAGEMENT */}
      {activeModule === 'users' && (
        <div className="card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search Name, ID, Phone or Role..."
                className="input-field pl-9"
              />
            </div>
            <button type="button" onClick={() => setShowAddUser(true)} className="btn-primary text-xs flex items-center gap-1.5 self-start">
              <Plus className="w-4 h-4" /> Add Partner
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">User Info</th>
                  <th className="px-4 py-3 text-left">Role</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredUsers.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{u.name} <span className="text-xs text-amber-700">({u.userCode})</span></p>
                      <p className="text-xs text-slate-500">{u.mobile} · {u.designation}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                        u.permissions?.blocked || u.status !== 'active'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        {u.permissions?.blocked ? 'BLOCKED' : u.status?.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setEditingUser({ ...u, permissions: { blocked: false, withdrawalAccess: true, incomeGeneration: true, ...(u.permissions || {}) } })}
                        className="btn-secondary text-xs py-1 px-2.5 flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. ALL REQUESTS */}
      {activeModule === 'requests' && (
        <div className="card p-5 space-y-4">
          <div className="flex gap-2">
            {[
              { id: 'add-money', label: `Add Money (${requests.addMoneyRequests?.length || 0})` },
              { id: 'withdrawal', label: `Withdrawals (${requests.withdrawals?.length || 0})` },
              { id: 'kyc', label: `KYC Requests (${requests.kycUsers?.length || 0})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setReqTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  reqTab === t.id ? 'bg-amber-600 text-white shadow-xs' : 'bg-slate-50 text-slate-600 border border-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">User Info</th>
                  <th className="px-4 py-3 text-left">Request Details</th>
                  <th className="px-4 py-3 text-left">Amount / Docs</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {reqTab === 'add-money' && (requests.addMoneyRequests || []).map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-3 text-xs"><strong className="text-slate-900">{r.userId?.name}</strong><br /><span className="text-slate-500">{r.userId?.mobile}</span></td>
                    <td className="px-4 py-3 text-xs">UTR: <strong className="text-amber-700">{r.utrNumber}</strong> ({r.paymentMethod})</td>
                    <td className="px-4 py-3 font-bold text-emerald-600">₹{Number(r.amount).toLocaleString()}</td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-700">{r.status}</td>
                    <td className="px-4 py-3 flex gap-2">
                      {r.status === 'PENDING' && (
                        <>
                          <button type="button" onClick={() => handleRequestAction('add-money', r._id, 'APPROVED')} className="btn-primary text-xs py-1 px-2.5">Approve</button>
                          <button type="button" onClick={() => handleRequestAction('add-money', r._id, 'REJECTED')} className="btn-danger text-xs py-1 px-2.5">Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}

                {reqTab === 'withdrawal' && (requests.withdrawals || []).map((w) => (
                  <tr key={w._id}>
                    <td className="px-4 py-3 text-xs"><strong className="text-slate-900">{w.userId?.name}</strong><br /><span className="text-slate-500">{w.userId?.mobile}</span></td>
                    <td className="px-4 py-3 text-xs">Bucket: {w.bucket}<br /><span className="text-slate-500">UPI: {w.userId?.bankDetails?.upiId || 'Bank'}</span></td>
                    <td className="px-4 py-3 font-bold text-amber-700">₹{Number(w.amount).toLocaleString()}</td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-700">{w.status}</td>
                    <td className="px-4 py-3 flex gap-2">
                      {w.status === 'PENDING' && (
                        <>
                          <button type="button" onClick={() => handleRequestAction('withdrawal', w._id, 'APPROVED')} className="btn-primary text-xs py-1 px-2.5">Approve</button>
                          <button type="button" onClick={() => handleRequestAction('withdrawal', w._id, 'REJECTED')} className="btn-danger text-xs py-1 px-2.5">Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}

                {reqTab === 'kyc' && (requests.kycUsers || []).map((k) => (
                  <tr key={k._id}>
                    <td className="px-4 py-3 text-xs"><strong className="text-slate-900">{k.name}</strong><br /><span className="text-slate-500">{k.userCode}</span></td>
                    <td className="px-4 py-3 text-xs">PAN: {k.kyc?.panNumber}</td>
                    <td className="px-4 py-3 text-xs">Aadhaar: {k.kyc?.aadharNumber}</td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-700">{k.kyc?.status}</td>
                    <td className="px-4 py-3 flex gap-2">
                      {k.kyc?.status === 'PENDING' && (
                        <>
                          <button type="button" onClick={() => handleRequestAction('kyc', k._id, 'APPROVED')} className="btn-primary text-xs py-1 px-2.5">Approve</button>
                          <button type="button" onClick={() => handleRequestAction('kyc', k._id, 'REJECTED')} className="btn-danger text-xs py-1 px-2.5">Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. WALLET MANAGEMENT */}
      {activeModule === 'wallets' && (
        <div className="card p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] text-slate-500 uppercase font-semibold">Total Main Wallets</p>
              <p className="text-xl font-extrabold text-amber-700 mt-1">₹{Number(walletOverview.summary?.totalMainWallet || 0).toLocaleString()}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] text-slate-500 uppercase font-semibold">Total Stitching</p>
              <p className="text-xl font-extrabold text-emerald-600 mt-1">₹{Number(walletOverview.summary?.totalStitchingWallet || 0).toLocaleString()}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] text-slate-500 uppercase font-semibold">Total Upline/Downline</p>
              <p className="text-xl font-extrabold text-sky-600 mt-1">
                ₹{Number((walletOverview.summary?.totalUplineWallet || 0) + (walletOverview.summary?.totalDownlineWallet || 0)).toLocaleString()}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] text-slate-500 uppercase font-semibold">Matrix &amp; Growth</p>
              <p className="text-xl font-extrabold text-purple-600 mt-1">
                ₹{Number((walletOverview.summary?.totalMatrixIncome || 0) + (walletOverview.summary?.totalGrowthFund || 0)).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">Partner</th>
                  <th className="px-4 py-3 text-left">Main Wallet</th>
                  <th className="px-4 py-3 text-left">Stitching</th>
                  <th className="px-4 py-3 text-left">Lifetime</th>
                  <th className="px-4 py-3 text-left">Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {(walletOverview.wallets || []).map((w) => (
                  <tr key={w._id}>
                    <td className="px-4 py-3 text-xs">
                      <strong className="text-slate-900">{w.userId?.name || 'User'}</strong> ({w.userId?.userCode || ''})
                      <p className="text-slate-500">{w.userId?.role}</p>
                    </td>
                    <td className="px-4 py-3 font-bold text-amber-700">₹{Number(w.mainWallet || 0).toLocaleString()}</td>
                    <td className="px-4 py-3 text-slate-700">₹{Number(w.stitchingWallet || 0).toLocaleString()}</td>
                    <td className="px-4 py-3 text-emerald-600 font-semibold">₹{Number(w.totalLifetimeIncome || 0).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => setAdjustModal(w)} className="btn-secondary text-xs py-1 px-2.5">
                        Credit / Debit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. ADMIN WALLETS */}
      {activeModule === 'admin-wallets' && (
        <div className="card p-5 space-y-4">
          <h3 className="text-sm font-bold uppercase text-amber-700">Admin Treasury &amp; System Pools</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Live Matrix Pool Fund</p>
              <p className="text-2xl font-extrabold text-amber-700 mt-1">₹{Number(settings?.liveMatrixFund || 0).toLocaleString()}</p>
            </div>
            {(walletOverview.adminWallets || []).map((aw) => (
              <div key={aw._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">{aw.userId?.name} ({aw.userId?.userCode})</p>
                <p className="text-2xl font-extrabold text-emerald-600 mt-1">₹{Number(aw.mainWallet || 0).toLocaleString()}</p>
                <p className="text-[11px] text-slate-500 mt-1">Lifetime: ₹{Number(aw.totalLifetimeIncome || 0).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. INCOME SETTINGS (9 SUB-TABS) */}
      {activeModule === 'income' && settings && (
        <div className="card p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {INCOME_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setIncomeTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    incomeTab === t.id ? 'bg-amber-600 text-white shadow-xs' : 'bg-slate-50 text-slate-600 border border-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={saveIncomeSettings} className="btn-primary text-xs flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" /> Save Settings
            </button>
          </div>

          {(incomeTab === 'stitching' || incomeTab === 'worker') && (
            <div className="flex flex-wrap gap-1.5">
              {qualities.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setSelectedQuality(q)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                    selectedQuality === q ? 'bg-amber-50 text-amber-800 border border-amber-300' : 'bg-slate-50 text-slate-600 border border-slate-200'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {incomeTab === 'stitching' && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {garments.map((g) => (
                <div key={g} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="label-text">{g} (₹)</label>
                  <input
                    type="number"
                    value={settings.stitchingRates?.[selectedQuality]?.[g] ?? 500}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSettings({
                        ...settings,
                        stitchingRates: {
                          ...settings.stitchingRates,
                          [selectedQuality]: { ...(settings.stitchingRates?.[selectedQuality] || {}), [g]: val }
                        }
                      });
                    }}
                    className="input-field"
                  />
                </div>
              ))}
            </div>
          )}

          {incomeTab === 'worker' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Object.entries(settings.workerIncomeRates?.[selectedQuality] || {}).map(([stage, pct]) => (
                  <div key={stage} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="label-text">{stage} (%)</label>
                    <input
                      type="number"
                      value={pct}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setSettings({
                          ...settings,
                          workerIncomeRates: {
                            ...settings.workerIncomeRates,
                            [selectedQuality]: { ...(settings.workerIncomeRates?.[selectedQuality] || {}), [stage]: val }
                          }
                        });
                      }}
                      className="input-field"
                    />
                  </div>
                ))}
              </div>
              <p className="text-xs text-emerald-600 font-bold">
                Net Profit Remaining: {100 - Object.values(settings.workerIncomeRates?.[selectedQuality] || {}).reduce((s, v) => s + Number(v || 0), 0)}%
              </p>
            </div>
          )}

          {incomeTab === 'deductions' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold uppercase text-amber-700">Worker Payout Deductions (%)</h4>
                {Object.entries(settings.deductions?.worker || {}).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-4">
                    <span className="text-xs text-slate-600">{k}</span>
                    <input
                      type="number"
                      value={v}
                      onChange={(e) => setSettings({
                        ...settings,
                        deductions: {
                          ...settings.deductions,
                          worker: { ...settings.deductions.worker, [k]: Number(e.target.value) }
                        }
                      })}
                      className="input-field w-28"
                    />
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold uppercase text-amber-700">Matrix Fund Deductions On Credit (%)</h4>
                {Object.entries(settings.deductions?.matrixCredit || {}).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-4">
                    <span className="text-xs text-slate-600">{k}</span>
                    <input
                      type="number"
                      value={v}
                      onChange={(e) => setSettings({
                        ...settings,
                        deductions: {
                          ...settings.deductions,
                          matrixCredit: { ...settings.deductions.matrixCredit, [k]: Number(e.target.value) }
                        }
                      })}
                      className="input-field w-28"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {(incomeTab === 'upline' || incomeTab === 'downline' || incomeTab === 'magic') && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {(settings[incomeTab === 'upline' ? 'uplineLevels' : incomeTab === 'downline' ? 'downlineLevels' : 'magicLevels'] || []).map((pct, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="label-text">Level {idx + 1} (%)</label>
                  <input
                    type="number"
                    value={pct}
                    onChange={(e) => {
                      const field = incomeTab === 'upline' ? 'uplineLevels' : incomeTab === 'downline' ? 'downlineLevels' : 'magicLevels';
                      const copy = [...settings[field]];
                      copy[idx] = Number(e.target.value);
                      setSettings({ ...settings, [field]: copy });
                    }}
                    className="input-field"
                  />
                </div>
              ))}
            </div>
          )}

          {incomeTab === 'matrix' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(settings.matrixLevels || []).map((lvl, idx) => (
                <div key={lvl.level} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <p className="text-xs font-bold text-amber-700">Matrix Level {lvl.level}</p>
                  <input
                    type="number"
                    value={lvl.targetAmount}
                    onChange={(e) => {
                      const copy = [...settings.matrixLevels];
                      copy[idx] = { ...copy[idx], targetAmount: Number(e.target.value) };
                      setSettings({ ...settings, matrixLevels: copy });
                    }}
                    className="input-field"
                  />
                </div>
              ))}
            </div>
          )}

          {incomeTab === 'investment' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="label-text">Investment Return Multiplier (x)</label>
                  <input
                    type="number"
                    value={settings.investmentReturnMultiplier || 3}
                    onChange={(e) => setSettings({ ...settings, investmentReturnMultiplier: Number(e.target.value) })}
                    className="input-field"
                  />
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="label-text">Pool Profit Share (%)</label>
                  <input
                    type="number"
                    value={settings.investmentPoolSharePct || 1}
                    onChange={(e) => setSettings({ ...settings, investmentPoolSharePct: Number(e.target.value) })}
                    className="input-field"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await apiClient.post('/investments/distribute-pool');
                    notify(res.message || 'Pool profits distributed');
                    loadAll();
                  } catch (err) {
                    setError(err?.message || 'Distribution failed');
                  }
                }}
                className="btn-secondary text-xs"
              >
                Distribute 1% Pool Profit Cycle Now
              </button>
            </div>
          )}

          {incomeTab === 'material' && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {garments.map((g) => (
                <div key={g} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="label-text">{g} Material (%)</label>
                  <input
                    type="number"
                    value={settings.materialCosts?.[g] ?? 10}
                    onChange={(e) => setSettings({
                      ...settings,
                      materialCosts: { ...(settings.materialCosts || {}), [g]: Number(e.target.value) }
                    })}
                    className="input-field"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. PERMISSIONS MATRIX */}
      {activeModule === 'permissions' && (
        <div className="card p-5 overflow-x-auto">
          <h3 className="text-sm font-bold uppercase text-amber-700 mb-3">Role-Based Access Matrix</h3>
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-left">Book Orders</th>
                <th className="px-4 py-3 text-left">Measurements &amp; QC</th>
                <th className="px-4 py-3 text-left">Wallets &amp; Withdraw</th>
                <th className="px-4 py-3 text-left">Admin Config</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {ROLES.map((r) => (
                <tr key={r}>
                  <td className="px-4 py-3 font-bold text-amber-700">{r}</td>
                  <td className="px-4 py-3 text-slate-700">{['ADMIN', 'SHOWROOM'].includes(r) ? 'Full' : 'View'}</td>
                  <td className="px-4 py-3 text-slate-700">{['ADMIN', 'MASTER_CUTTER'].includes(r) ? 'Full' : 'Stage Only'}</td>
                  <td className="px-4 py-3 text-slate-700">Allowed (per user flag)</td>
                  <td className="px-4 py-3 text-slate-700">{r === 'ADMIN' ? 'Super Admin Only' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 7. SYSTEM SETTINGS */}
      {activeModule === 'system' && (
        <div className="card p-6 border-red-200 bg-red-50/30 space-y-4">
          <h3 className="text-base font-bold text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" /> Danger Zone · Factory Reset System
          </h3>
          <p className="text-sm text-slate-600">
            Resets all orders, wallets, transactions, investments, and requests back to the clean 21-persona demo state.
          </p>
          <button type="button" onClick={handleFactoryReset} className="btn-danger text-sm">
            Reset System
          </button>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-md w-full overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Edit User Profile ({editingUser.userCode})</h3>
              <button type="button" onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveEditUser} className="p-5 space-y-3">
              <div>
                <label className="label-text">Full Name</label>
                <input type="text" value={editingUser.name} onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label-text">Mobile</label>
                <input type="text" value={editingUser.mobile} onChange={(e) => setEditingUser({ ...editingUser, mobile: e.target.value })} className="input-field" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label-text">Role</label>
                  <select value={editingUser.role} onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })} className="input-field">
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label-text">Designation</label>
                  <input type="text" value={editingUser.designation || ''} onChange={(e) => setEditingUser({ ...editingUser, designation: e.target.value })} className="input-field" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label-text">Reset Login Password</label>
                  <input type="password" placeholder="Optional" value={editingUser.newPassword || ''} onChange={(e) => setEditingUser({ ...editingUser, newPassword: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="label-text">Reset T-PIN</label>
                  <input type="password" placeholder="Optional" value={editingUser.newTransactionPassword || ''} onChange={(e) => setEditingUser({ ...editingUser, newTransactionPassword: e.target.value })} className="input-field" />
                </div>
              </div>
              <div className="space-y-2 pt-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingUser.permissions?.blocked)}
                    onChange={(e) => setEditingUser({ ...editingUser, permissions: { ...editingUser.permissions, blocked: e.target.checked } })}
                  />
                  Block Account
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingUser.permissions?.withdrawalAccess !== false}
                    onChange={(e) => setEditingUser({ ...editingUser, permissions: { ...editingUser.permissions, withdrawalAccess: e.target.checked } })}
                  />
                  Withdrawal Access Enabled
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingUser.permissions?.incomeGeneration !== false}
                    onChange={(e) => setEditingUser({ ...editingUser, permissions: { ...editingUser.permissions, incomeGeneration: e.target.checked } })}
                  />
                  Income Generation Enabled
                </label>
              </div>
              <button type="submit" className="w-full btn-primary text-xs mt-2">Save Changes</button>
            </form>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-md w-full overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Add New Partner</h3>
              <button type="button" onClick={() => setShowAddUser(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={createNewUser} className="p-5 space-y-3">
              <div>
                <label className="label-text">Name *</label>
                <input type="text" required value={newUserForm.name} onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label-text">Mobile *</label>
                <input type="text" required value={newUserForm.mobile} onChange={(e) => setNewUserForm({ ...newUserForm, mobile: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label-text">Role *</label>
                <select value={newUserForm.role} onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })} className="input-field">
                  {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="label-text">Initial Password</label>
                <input type="text" value={newUserForm.password} onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })} className="input-field" />
              </div>
              <button type="submit" className="w-full btn-primary text-xs">Create Partner</button>
            </form>
          </div>
        </div>
      )}

      {/* Wallet Adjust Modal */}
      {adjustModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-md w-full overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Adjust Wallet · {adjustModal.userId?.name}</h3>
              <button type="button" onClick={() => setAdjustModal(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={submitWalletAdjust} className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label-text">Action</label>
                  <select value={adjustForm.type} onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })} className="input-field">
                    <option value="CREDIT">CREDIT (+)</option>
                    <option value="DEBIT">DEBIT (-)</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Bucket</label>
                  <select value={adjustForm.bucket} onChange={(e) => setAdjustForm({ ...adjustForm, bucket: e.target.value })} className="input-field">
                    <option value="mainWallet">mainWallet</option>
                    <option value="stitchingWallet">stitchingWallet</option>
                    <option value="uplineWallet">uplineWallet</option>
                    <option value="magicIncome">magicIncome</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label-text">Amount (₹)</label>
                <input type="number" min="1" required value={adjustForm.amount} onChange={(e) => setAdjustForm({ ...adjustForm, amount: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label-text">Reason</label>
                <input type="text" value={adjustForm.reason} onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })} placeholder="Admin adjustment" className="input-field" />
              </div>
              <button type="submit" className="w-full btn-primary text-xs">Apply Adjustment</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSettingsPage;
