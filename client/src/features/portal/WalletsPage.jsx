import React, { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import apiClient from '../../shared/apiClient';
import FundOperationsModal from '../../shared/components/FundOperationsModal';
import WalletCard from '../../shared/components/WalletCard';
import { PlusCircle, ArrowRightLeft, ArrowDownToLine, Filter, Loader2 } from 'lucide-react';

const TX_TYPES = [
  'All Types',
  'Direct Work',
  'Upline Income',
  'Downline Income',
  'Magic Matrix',
  'Performance Bonus',
  'Wallet Transfer',
  'Add Funds',
  'Withdrawal',
  'Growth Fund',
  'Global Matrix',
  'Stitching Wallet',
  'Investment'
];

const WalletsPage = () => {
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalState, setModalState] = useState({ open: false, tab: 'id-to-id' });
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    category: 'All Types',
    startDate: '',
    endDate: '',
    minAmount: '',
    maxAmount: ''
  });

  const loadWallet = useCallback(async () => {
    try {
      const res = await apiClient.get('/wallet/me');
      setWallet(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-amber-600">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  const totalBalance =
    Number(wallet?.mainWallet || 0) +
    Number(wallet?.stitchingWallet || 0) +
    Number(wallet?.uplineWallet || 0) +
    Number(wallet?.downlineWallet || 0) +
    Number(wallet?.performanceWallet || 0) +
    Number(wallet?.bookingWallet || 0) +
    Number(wallet?.magicIncome || 0) +
    Number(wallet?.infinityGrowthFund || 0) +
    Number(wallet?.matrixIncome || 0);

  const filteredTx = (wallet?.transactions || [])
    .filter((tx) => {
      if (filters.category !== 'All Types' && tx.category !== filters.category) return false;
      if (filters.startDate && new Date(tx.timestamp) < new Date(filters.startDate)) return false;
      if (filters.endDate && new Date(tx.timestamp) > new Date(`${filters.endDate}T23:59:59`)) return false;
      if (filters.minAmount !== '' && Number(tx.amount) < Number(filters.minAmount)) return false;
      if (filters.maxAmount !== '' && Number(tx.amount) > Number(filters.maxAmount)) return false;
      return true;
    })
    .slice()
    .reverse();

  return (
    <div className="space-y-6">
      {/* Header Balance Card */}
      <div className="card p-6 border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Total Combined Balance</p>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-1">₹{totalBalance.toLocaleString()}</h2>
          <p className="text-xs text-amber-700 font-semibold mt-1">
            Spendable Main Wallet: ₹{Number(wallet?.mainWallet || 0).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setModalState({ open: true, tab: 'add-money' })}
            className="btn-primary text-xs flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" /> Add Money
          </button>
          <button
            type="button"
            onClick={() => setModalState({ open: true, tab: 'id-to-id' })}
            className="btn-secondary text-xs flex items-center gap-1.5"
          >
            <ArrowRightLeft className="w-4 h-4 text-amber-600" /> Transfer
          </button>
          <button
            type="button"
            onClick={() => setModalState({ open: true, tab: 'withdraw' })}
            className="btn-secondary text-xs flex items-center gap-1.5 text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
          >
            <ArrowDownToLine className="w-4 h-4" /> Withdraw
          </button>
        </div>
      </div>

      <WalletCard wallet={wallet} />

      {/* Recent Transactions + Filters */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">Recent Transactions</h3>
          <button
            type="button"
            onClick={() => setShowFilters((p) => !p)}
            className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
          >
            <Filter className="w-3.5 h-3.5 text-amber-600" />
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>
        </div>

        {showFilters && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="label-text">Transaction Type</label>
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="input-field"
              >
                {TX_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">From Date</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">To Date</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label-text">Min ₹</label>
                <input
                  type="number"
                  value={filters.minAmount}
                  onChange={(e) => setFilters({ ...filters, minAmount: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Max ₹</label>
                <input
                  type="number"
                  value={filters.maxAmount}
                  onChange={(e) => setFilters({ ...filters, maxAmount: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFilters({ category: 'All Types', startDate: '', endDate: '', minAmount: '', maxAmount: '' })}
              className="btn-secondary text-xs"
            >
              Clear Filters
            </button>
          </div>
        )}

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Wallet</th>
                <th className="px-4 py-3 text-left">Amount</th>
                <th className="px-4 py-3 text-left">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredTx.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">No matching transactions found.</td>
                </tr>
              ) : (
                filteredTx.map((tx, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500">
                      {tx.timestamp ? format(new Date(tx.timestamp), 'MMM d, yyyy HH:mm') : ''}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-xs px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-medium">
                        {tx.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600">{tx.bucket}</td>
                    <td className={`px-4 py-3 whitespace-nowrap font-bold ${tx.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-600'}`}>
                      {tx.type === 'CREDIT' ? '+' : '-'}₹{Number(tx.amount).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{tx.reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending Requests Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card p-5 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">My Add Money Requests</h4>
          {(wallet?.addMoneyRequests || []).length === 0 ? (
            <p className="text-xs text-slate-400">No add money requests yet.</p>
          ) : (
            wallet.addMoneyRequests.map((req) => (
              <div key={req._id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">₹{Number(req.amount).toLocaleString()} ({req.paymentMethod})</p>
                  <p className="text-slate-500">UTR: {req.utrNumber}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full font-bold ${
                  req.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : req.status === 'REJECTED' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}>
                  {req.status}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="card p-5 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">My Withdrawal Requests</h4>
          {(wallet?.withdrawals || []).length === 0 ? (
            <p className="text-xs text-slate-400">No withdrawal requests yet.</p>
          ) : (
            wallet.withdrawals.map((w) => (
              <div key={w._id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">₹{Number(w.amount).toLocaleString()} ({w.bucket})</p>
                  <p className="text-slate-500">{new Date(w.requestedAt).toLocaleDateString()}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full font-bold ${
                  w.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : w.status === 'REJECTED' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}>
                  {w.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <FundOperationsModal
        isOpen={modalState.open}
        initialTab={modalState.tab}
        wallet={wallet}
        onClose={() => setModalState({ ...modalState, open: false })}
        onSuccess={loadWallet}
      />
    </div>
  );
};

export default WalletsPage;
