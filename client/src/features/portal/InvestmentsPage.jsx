import React, { useCallback, useEffect, useState } from 'react';
import apiClient from '../../shared/apiClient';
import { Vault, CheckCircle2, Loader2 } from 'lucide-react';

const InvestmentsPage = () => {
  const [data, setData] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [invRes, walRes] = await Promise.all([
        apiClient.get('/investments'),
        apiClient.get('/wallet/me')
      ]);
      setData(invRes.data);
      setWallet(walRes.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const subscribe = async (planId) => {
    setError('');
    setMsg('');
    try {
      const res = await apiClient.post('/investments/subscribe', { planId });
      setMsg(res.message || 'Investment activated!');
      loadData();
    } catch (err) {
      setError(err?.message || 'Subscription failed');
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Vault className="w-6 h-6 text-amber-600" /> Investment Vault
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {data?.poolSharePct || 1}% Pool Profit Share · {data?.returnMultiplier || 3}x Return Target · Paid from Main Wallet
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs shadow-xs">
          Main Wallet: <strong className="text-amber-700">₹{Number(wallet?.mainWallet || 0).toLocaleString()}</strong>
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{msg}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {(data?.plans || []).map((plan) => (
          <div key={plan.id} className="card p-5 space-y-4 border-t-2 border-amber-500 flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                {plan.poolSharePct || 1}% Pool Share
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 mt-1">{plan.name}</h3>
              <p className="text-2xl font-extrabold text-emerald-600 mt-3">₹{Number(plan.amount).toLocaleString()}</p>
              <p className="text-xs text-slate-500 mt-1">
                Return Target ({plan.returnMultiplier || 3}x): ₹{Number(plan.amount * (plan.returnMultiplier || 3)).toLocaleString()}
              </p>
            </div>
            <button type="button" onClick={() => subscribe(plan.id)} className="w-full btn-primary text-xs">
              Activate Plan
            </button>
          </div>
        ))}
      </div>

      <div className="card p-5 space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-amber-700">My Active Investments</h3>
        {(data?.myInvestments || []).length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">No active investments yet.</p>
        ) : (
          <div className="space-y-2.5">
            {data.myInvestments.map((inv) => (
              <div key={inv._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {inv.planName}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Invested: ₹{Number(inv.amount).toLocaleString()} · Target: ₹{Number(inv.returnTarget).toLocaleString()} · Earned: ₹{Number(inv.earnedAmount || 0).toLocaleString()}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 border border-emerald-200 text-emerald-700">
                  {inv.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default InvestmentsPage;
