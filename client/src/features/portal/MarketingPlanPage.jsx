import React, { useEffect, useState } from 'react';
import apiClient from '../../shared/apiClient';
import { BookOpen, Loader2 } from 'lucide-react';

const MarketingPlanPage = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient.get('/settings')
      .then((res) => setSettings(res.data))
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

  const normalSplit = settings?.workerIncomeRates?.Normal || {};
  const workerDed = settings?.deductions?.worker || {};

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-amber-600" /> Compensation &amp; Marketing Plan
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">Live distribution blueprint configured in Admin Income Settings</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card p-5 space-y-3">
          <h3 className="text-sm font-bold uppercase text-amber-700">8-Stage Production Share (Normal Quality)</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {Object.entries(normalSplit).map(([stage, pct]) => (
              <div key={stage} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between">
                <span className="text-slate-600 text-xs font-semibold">{stage}</span>
                <span className="font-bold text-amber-700">{pct}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5 space-y-3">
          <h3 className="text-sm font-bold uppercase text-amber-700">Worker Payout Deductions</h3>
          <div className="space-y-2 text-sm">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between">
              <span className="text-slate-700">Matrix Fund</span><span className="font-bold text-amber-700">{workerDed.matrixFundPct ?? 5}%</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between">
              <span className="text-slate-700">Upline Bonus Pool</span><span className="font-bold text-amber-700">{workerDed.uplinePct ?? 10}%</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between">
              <span className="text-slate-700">Downline Bonus Pool</span><span className="font-bold text-amber-700">{workerDed.downlinePct ?? 3}%</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between">
              <span className="text-slate-700">Magic Auto Pool</span><span className="font-bold text-amber-700">{workerDed.magicPoolPct ?? 2}%</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-5 space-y-3">
        <h3 className="text-sm font-bold uppercase text-amber-700">10-Level Upline / Downline / Magic Distribution</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {(settings?.uplineLevels || []).map((pct, i) => (
            <div key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-center">
              <p className="text-xs text-slate-500">Level {i + 1}</p>
              <p className="text-lg font-extrabold text-amber-700 mt-0.5">{pct}%</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MarketingPlanPage;
