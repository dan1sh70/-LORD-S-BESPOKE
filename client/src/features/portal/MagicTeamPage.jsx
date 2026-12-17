import React, { useEffect, useState } from 'react';
import apiClient from '../../shared/apiClient';
import { Loader2, Sparkles, Users, Globe } from 'lucide-react';

const MagicTeamPage = () => {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('magic');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/referral/magic-summary')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-amber-600">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  const totals = data?.totals || {};

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">Team &amp; Matrix Network</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Global Queue Position: <span className="text-amber-700 font-bold">#{totals.queuePosition || 1}</span> · Live Matrix Fund: ₹{Number(totals.liveMatrixFund || 0).toLocaleString()}
        </p>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5 border-t-2 border-amber-500">
          <p className="text-xs font-bold uppercase text-slate-500">Total Magic Income</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1.5">₹{Number(totals.magicIncome || 0).toLocaleString()}</p>
        </div>
        <div className="card p-5 border-t-2 border-sky-500">
          <p className="text-xs font-bold uppercase text-slate-500">Total Downline Income</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1.5">₹{Number(totals.downlineIncome || 0).toLocaleString()}</p>
        </div>
        <div className="card p-5 border-t-2 border-emerald-500">
          <p className="text-xs font-bold uppercase text-slate-500">Total Matrix Income</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1.5">₹{Number(totals.matrixIncome || 0).toLocaleString()}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'magic', label: 'Magic Team (10 Levels)', icon: Sparkles },
          { id: 'downline', label: 'Downline Team (10 Levels)', icon: Users },
          { id: 'matrix', label: 'Global Matrix (20 Levels)', icon: Globe }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer ${
                tab === t.id ? 'bg-amber-600 text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tables */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          {tab === 'magic' && (
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">Level</th>
                  <th className="px-4 py-3 text-left">Target</th>
                  <th className="px-4 py-3 text-left">Joined</th>
                  <th className="px-4 py-3 text-left">Income %</th>
                  <th className="px-4 py-3 text-left">Today&apos;s Income</th>
                  <th className="px-4 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {(data?.magicTeam || []).map((row) => (
                  <tr key={row.level} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-amber-700">L{row.level}</td>
                    <td className="px-4 py-3 text-slate-700">{row.target}</td>
                    <td className="px-4 py-3 text-slate-700">{row.joined}</td>
                    <td className="px-4 py-3 text-slate-700">{row.incomePct}%</td>
                    <td className="px-4 py-3 font-semibold text-emerald-600">₹{row.todaysIncome}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        row.status === 'Complete'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : row.status === 'Processing'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'downline' && (
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">Level</th>
                  <th className="px-4 py-3 text-left">Team Size (Joined)</th>
                  <th className="px-4 py-3 text-left">Income %</th>
                  <th className="px-4 py-3 text-left">Today&apos;s Income</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {(data?.downlineTeam || []).map((row) => (
                  <tr key={row.level} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-amber-700">Level {row.level}</td>
                    <td className="px-4 py-3 text-slate-700">{row.teamSize}</td>
                    <td className="px-4 py-3 text-slate-700">{row.incomePct}%</td>
                    <td className="px-4 py-3 font-semibold text-emerald-600">₹{row.todaysIncome}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === 'matrix' && (
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">Matrix Level</th>
                  <th className="px-4 py-3 text-left">Matrix Amount</th>
                  <th className="px-4 py-3 text-left">Income Received</th>
                  <th className="px-4 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {(data?.globalMatrix || []).map((row) => (
                  <tr key={row.level} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-amber-700">Level {row.level}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">₹{Number(row.targetAmount).toLocaleString()}</td>
                    <td className="px-4 py-3 text-emerald-600 font-bold">₹{Number(row.incomeReceived).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        row.status === 'Complete'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : row.status === 'Next to Come'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {row.status}
                        {row.status === 'Next to Come' ? ` · QUEUE #${totals.queuePosition || 1}` : ''}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default MagicTeamPage;
