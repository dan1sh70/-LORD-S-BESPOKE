import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../shared/apiClient';
import { useAuth } from '../auth/AuthContext';
import WalletCard from '../../shared/components/WalletCard';
import NewBillModal from '../../shared/components/NewBillModal';
import FundOperationsModal from '../../shared/components/FundOperationsModal';
import {
  ClipboardList,
  Layers,
  Vault,
  PlusCircle,
  Receipt,
  ArrowRight,
  X,
  CheckCircle2,
  Loader2
} from 'lucide-react';

const WORKFLOW_STAGES = [
  { id: 'BOOKING', label: 'BOOKING', role: 'SHOWROOM' },
  { id: 'MEASURE', label: 'MEASURE', role: 'MASTER' },
  { id: 'CUTTING', label: 'CUTTING', role: 'MASTER' },
  { id: 'SEWING', label: 'SEWING', role: 'TAILOR' },
  { id: 'FINISHING', label: 'FINISHING', role: 'FINISHER' },
  { id: 'PRESS', label: 'PRESS', role: 'IRON' },
  { id: 'DELIVERY', label: 'DELIVERY', role: 'LOGISTICS' }
];

const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [wallet, setWallet] = useState(null);
  const [overview, setOverview] = useState(null);
  const [orders, setOrders] = useState([]);
  const [magicData, setMagicData] = useState(null);
  const [investData, setInvestData] = useState(null);
  const [revenueBars, setRevenueBars] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [showMatrixModal, setShowMatrixModal] = useState(false);
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [investTab, setInvestTab] = useState('plans');
  const [investError, setInvestError] = useState('');
  const [investMsg, setInvestMsg] = useState('');

  const [showNewBill, setShowNewBill] = useState(false);
  const [showAddFunds, setShowAddFunds] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [walletRes, overviewRes, ordersRes, magicRes, investRes] = await Promise.all([
        apiClient.get('/wallet/me'),
        apiClient.get('/reports/overview'),
        apiClient.get('/orders'),
        apiClient.get('/referral/magic-summary'),
        apiClient.get('/investments')
      ]);
      setWallet(walletRes.data);
      setOverview(overviewRes.data);
      setOrders(ordersRes.data || []);
      setMagicData(magicRes.data);
      setInvestData(investRes.data);
      if (user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') {
        apiClient.get('/reports/revenue').then((r) => setRevenueBars(r.data || [])).catch(() => {});
      }
    } catch {
      // keep resilient
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSubscribePlan = async (planId) => {
    setInvestError('');
    setInvestMsg('');
    try {
      const res = await apiClient.post('/investments/subscribe', { planId });
      setInvestMsg(res.message || 'Investment activated!');
      loadDashboard();
    } catch (err) {
      setInvestError(err?.message || 'Failed to subscribe');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-amber-600">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  const canAddFunds = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' || user?.role === 'SHOWROOM' || user?.role === 'SHOP';
  const counters = overview?.orderCounters || {};
  const stageCounts = WORKFLOW_STAGES.reduce((acc, s) => {
    acc[s.id] = orders.filter((o) => o.stage === s.id).length;
    return acc;
  }, {});

  const orderSummaryCards = [
    { label: 'SELF ORDER', value: counters.selfOrder || 0 },
    { label: 'INBOX ORDER', value: counters.inboxOrder || 0 },
    { label: 'SAVE ORDER', value: counters.saveOrder || 0 },
    { label: 'HANDOVER ORDER', value: counters.handoverOrder || 0 },
    { label: 'HANDOVER COMPLETE ORDER', value: counters.handoverCompleteOrder || 0 },
    { label: 'TODAY COMPLETE ORDER', value: counters.todayCompleteOrder || 0 },
    { label: 'TOTAL COMPLETE ORDER', value: counters.totalCompleteOrder || 0 }
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            Welcome, <span className="text-amber-700">{user?.name}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {user?.designation || user?.role} · ID: {user?.userCode || 'N/A'} · Main Wallet: ₹{Number(wallet?.mainWallet || 0).toLocaleString()}
          </p>
        </div>

        {/* Quick Action Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setShowOrdersModal(true)} className="btn-secondary text-xs flex items-center gap-1.5">
            <ClipboardList className="w-4 h-4 text-amber-600" /> Orders
          </button>
          <button type="button" onClick={() => setShowMatrixModal(true)} className="btn-secondary text-xs flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-amber-600" /> Matrix Queue
          </button>
          <button type="button" onClick={() => setShowInvestModal(true)} className="btn-secondary text-xs flex items-center gap-1.5">
            <Vault className="w-4 h-4 text-amber-600" /> Investments
          </button>
          {canAddFunds && (
            <button type="button" onClick={() => setShowAddFunds(true)} className="btn-secondary text-xs flex items-center gap-1.5 border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100">
              <PlusCircle className="w-4 h-4" /> + Add Funds
            </button>
          )}
          <button type="button" onClick={() => setShowNewBill(true)} className="btn-primary text-xs flex items-center gap-1.5">
            <Receipt className="w-4 h-4" /> New Bill
          </button>
        </div>
      </div>

      {/* 10 Wallet / KPI Cards */}
      <WalletCard wallet={wallet} />

      {/* 7-Stage System Workflow Path */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-amber-700">System Workflow Path</h3>
            <p className="text-xs text-slate-500">Live 7-stage bespoke production pipeline</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/portal/workflow')}
            className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1 cursor-pointer"
          >
            Open Workflow Board <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {WORKFLOW_STAGES.map((stage, idx) => (
            <button
              key={stage.id}
              type="button"
              onClick={() => navigate('/portal/workflow')}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-amber-500 hover:bg-amber-50/40 text-left transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400">0{idx + 1}</span>
                <span className="text-xs font-extrabold text-amber-700">{stageCounts[stage.id] || 0}</span>
              </div>
              <p className="text-xs font-bold text-slate-900 mt-1.5">{stage.label}</p>
              <p className="text-[10px] text-slate-500">{stage.role}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Active Orders */}
      <div className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">Recent Active Orders</h3>
          <span className="text-xs text-slate-500">{orders.length} visible</span>
        </div>
        {orders.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">No active orders yet. Click &quot;New Bill&quot; to create one.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {orders.slice(0, 6).map((ord) => (
              <div
                key={ord._id}
                onClick={() => navigate('/portal/workflow')}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-amber-400 cursor-pointer transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-700">{ord.orderNumber}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-bold">
                    {ord.stage}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {ord.customerSnapshot?.name || ord.customerId?.name || 'Customer'}
                </p>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="truncate">{ord.garmentType}</span>
                  <span className="font-bold text-slate-800">₹{Number(ord.price || 0).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Business Analytics (Admin & Showroom) */}
      {canAddFunds && (
        <div className="card p-5 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-700">Live Business Analytics</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] uppercase text-slate-500 font-semibold">Completed Revenue</p>
              <p className="text-xl font-extrabold text-emerald-600 mt-1">₹{Number(overview?.totalRevenue || 0).toLocaleString()}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] uppercase text-slate-500 font-semibold">Active Partners</p>
              <p className="text-xl font-extrabold text-slate-900 mt-1">{overview?.activePartners || 0}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] uppercase text-slate-500 font-semibold">Open Tickets</p>
              <p className="text-xl font-extrabold text-amber-600 mt-1">{overview?.openTickets || 0}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-[11px] uppercase text-slate-500 font-semibold">Pending Requests</p>
              <p className="text-xl font-extrabold text-sky-600 mt-1">{overview?.pendingRequests || 0}</p>
            </div>
          </div>
          {revenueBars.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-slate-500">30-Day Completed Order Revenue</p>
              <div className="space-y-1.5">
                {revenueBars.slice(0, 7).map((b) => (
                  <div key={b._id} className="flex items-center gap-3 text-xs">
                    <span className="w-24 text-slate-500">{b._id}</span>
                    <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: '100%' }} />
                    </div>
                    <span className="w-24 text-right font-bold text-emerald-600">₹{Number(b.dailyRevenue).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Orders Summary Modal */}
      {showOrdersModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-2xl w-full overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Order Management (15 Days)</h3>
              <button type="button" onClick={() => setShowOrdersModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white">
              {orderSummaryCards.map((c) => (
                <div key={c.label} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold text-slate-500">{c.label}</p>
                    <p className="text-2xl font-extrabold text-slate-900 mt-1">{c.value}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setShowOrdersModal(false); navigate('/portal/wallets'); }}
                    className="text-xs font-bold text-amber-700 hover:text-amber-800 cursor-pointer"
                  >
                    VIEW HISTORY
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Matrix Queue Modal */}
      {showMatrixModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Global Matrix Queue</h3>
                <p className="text-xs text-slate-500">
                  Your Position: #{magicData?.totals?.queuePosition || 1} · Live Matrix Fund: ₹{Number(magicData?.totals?.liveMatrixFund || 0).toLocaleString()}
                </p>
              </div>
              <button type="button" onClick={() => setShowMatrixModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-2 bg-white">
              {(magicData?.matrixQueue || []).map((entry) => (
                <div key={entry._id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-amber-700 font-extrabold text-xs">
                      #{entry.queuePosition}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">{entry.userName}</p>
                      <p className="text-xs text-slate-500">{entry.userCode} · {entry.userRole}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Level {entry.currentLevel}</p>
                    <p className="text-sm font-bold text-emerald-600">₹{Number(entry.totalReceived || 0).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Investments Modal */}
      {showInvestModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Investment Plans (1% Pool Share · 3x Return)</h3>
              <button type="button" onClick={() => setShowInvestModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-2 px-6 pt-3 border-b border-slate-200 bg-white">
              {['plans', 'mine'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setInvestTab(t)}
                  className={`pb-2.5 px-3 text-xs font-bold uppercase border-b-2 cursor-pointer ${
                    investTab === t ? 'border-amber-600 text-amber-700' : 'border-transparent text-slate-500'
                  }`}
                >
                  {t === 'plans' ? 'Available Plans' : `My Investments (${investData?.myInvestments?.length || 0})`}
                </button>
              ))}
            </div>
            <div className="p-6 overflow-y-auto space-y-3 bg-white">
              {investError && <div className="p-2.5 rounded bg-red-50 border border-red-200 text-red-700 text-xs">{investError}</div>}
              {investMsg && <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{investMsg}</div>}

              {investTab === 'plans' ? (
                (investData?.plans || []).map((plan) => (
                  <div key={plan.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-slate-900">{plan.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Invest ₹{Number(plan.amount).toLocaleString()} → Return Target ₹{Number(plan.amount * (plan.returnMultiplier || 3)).toLocaleString()} ({plan.poolSharePct || 1}% Pool Profit Share)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSubscribePlan(plan.id)}
                      className="btn-primary text-xs shrink-0"
                    >
                      Invest Now
                    </button>
                  </div>
                ))
              ) : (investData?.myInvestments || []).length === 0 ? (
                <p className="text-center text-slate-400 text-sm py-8">You have no active investments yet.</p>
              ) : (
                investData.myInvestments.map((inv) => (
                  <div key={inv._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {inv.planName}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Invested: ₹{Number(inv.amount).toLocaleString()} · Target: ₹{Number(inv.returnTarget).toLocaleString()}
                      </p>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
                      {inv.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <NewBillModal isOpen={showNewBill} onClose={() => setShowNewBill(false)} onCreated={loadDashboard} />
      <FundOperationsModal
        isOpen={showAddFunds}
        initialTab="add-money"
        wallet={wallet}
        onClose={() => setShowAddFunds(false)}
        onSuccess={loadDashboard}
      />
    </div>
  );
};

export default DashboardPage;
