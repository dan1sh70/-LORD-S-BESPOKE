import React, { useCallback, useEffect, useState } from 'react';
import apiClient from '../../shared/apiClient';
import { useAuth } from '../auth/AuthContext';
import NewBillModal from '../../shared/components/NewBillModal';
import OrderTimeline from '../../shared/components/OrderTimeline';
import ProgressBar from '../../shared/components/ProgressBar';
import {
  Plus,
  Search,
  CheckCircle2,
  Ruler,
  Clock,
  Printer,
  AlertTriangle,
  ArrowRight,
  UserCheck,
  X,
  Loader2
} from 'lucide-react';

const STAGES = ['ALL', 'BOOKING', 'MEASURE', 'CUTTING', 'SEWING', 'FINISHING', 'PRESS', 'DELIVERY', 'COMPLETED'];

const ProductionWorkflowPage = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stageFilter, setStageFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const [showNewBill, setShowNewBill] = useState(false);
  const [timelineOrder, setTimelineOrder] = useState(null);
  const [measureOrder, setMeasureOrder] = useState(null);
  const [measureForm, setMeasureForm] = useState({});
  const [printOrder, setPrintOrder] = useState(null);
  const [qcFailOrder, setQcFailOrder] = useState(null);
  const [qcReason, setQcReason] = useState('');
  const [assignOrder, setAssignOrder] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [assignForm, setAssignForm] = useState({ assigneeField: 'tailorId', assigneeId: '' });

  const loadOrders = useCallback(async () => {
    try {
      const [ordRes, usrRes] = await Promise.all([
        apiClient.get('/orders'),
        apiClient.get('/users')
      ]);
      setOrders(ordRes.data || []);
      setWorkers(usrRes.data || []);
    } catch (err) {
      setError(err?.message || 'Error loading orders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const mutateStage = async (orderId, payload) => {
    setError('');
    try {
      await apiClient.patch(`/orders/${orderId}/stage`, payload);
      await loadOrders();
    } catch (err) {
      setError(err?.message || 'Action failed');
    }
  };

  const openMeasurements = (order) => {
    setMeasureOrder(order);
    setMeasureForm({
      chest: order.measurements?.chest || '',
      waist: order.measurements?.waist || '',
      shoulder: order.measurements?.shoulder || '',
      length: order.measurements?.length || '',
      sleeve: order.measurements?.sleeve || '',
      hip: order.measurements?.hip || '',
      inseam: order.measurements?.inseam || '',
      neck: order.measurements?.neck || '',
      notes: order.measurements?.notes || ''
    });
  };

  const saveMeasurements = async (e) => {
    e.preventDefault();
    await mutateStage(measureOrder._id, { measurements: measureForm });
    setMeasureOrder(null);
  };

  const submitQcFail = async (e) => {
    e.preventDefault();
    await mutateStage(qcFailOrder._id, { action: 'QC_FAIL', qcReason });
    setQcFailOrder(null);
    setQcReason('');
  };

  const filteredOrders = orders.filter((o) => {
    if (stageFilter !== 'ALL' && o.stage !== stageFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const name = (o.customerSnapshot?.name || o.customerId?.name || '').toLowerCase();
      const mobile = (o.customerSnapshot?.mobile || o.customerId?.mobile || '').toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        name.includes(q) ||
        mobile.includes(q) ||
        (o.garmentType || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-amber-600">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  const isMasterOrAdmin = ['ADMIN', 'SUPER_ADMIN', 'MASTER_CUTTER', 'MASTER'].includes(user?.role);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Production Workflow &amp; Orders</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track garments across Booking → Measure → Cutting → Sewing → Finishing → Press → Delivery
          </p>
        </div>
        <button type="button" onClick={() => setShowNewBill(true)} className="btn-primary text-xs flex items-center gap-1.5 self-start">
          <Plus className="w-4 h-4" /> New Order / Bill
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {STAGES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                stageFilter === st
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-64 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bill #, customer..."
            className="input-field pl-9"
          />
        </div>
      </div>

      {/* Order Cards */}
      {filteredOrders.length === 0 ? (
        <div className="card p-12 text-center text-slate-400">No orders match this filter.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredOrders.map((order) => {
            const custName = order.customerSnapshot?.name || order.customerId?.name || 'Customer';
            const custMobile = order.customerSnapshot?.mobile || order.customerId?.mobile || '';
            const isCompleted = order.stage === 'COMPLETED';
            return (
              <div key={order._id} className="card p-5 space-y-4 border-slate-200 hover:border-amber-400 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-amber-700">{order.orderNumber}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        {order.stage}
                      </span>
                      {order.isUrgent && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                          URGENT
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-1">
                      {custName} <span className="text-xs font-normal text-slate-500">{custMobile}</span>
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-extrabold text-emerald-600">₹{Number(order.price || 0).toLocaleString()}</p>
                    <p className="text-[11px] text-slate-500">
                      Due: {order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>

                {/* Items */}
                <div className="flex flex-wrap gap-1.5">
                  {(order.items && order.items.length > 0 ? order.items : [{ itemType: order.garmentType, clothQuality: 'Normal', price: order.price }]).map((it, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-700">
                      {it.itemType} · <span className="text-amber-700 font-semibold">{it.clothQuality}</span> · ₹{it.price}
                    </span>
                  ))}
                </div>

                {/* Alteration Points & Photos */}
                {order.alterationDetails?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {order.alterationDetails.map((alt, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
                        {alt.point}{alt.note ? `: ${alt.note}` : ''}
                      </span>
                    ))}
                  </div>
                )}
                {order.photos?.length > 0 && (
                  <div className="flex gap-2">
                    {order.photos.map((src, idx) => (
                      <img key={idx} src={src} alt={`Order ref ${idx + 1}`} className="w-12 h-12 rounded-lg object-cover border border-slate-300" />
                    ))}
                  </div>
                )}

                {/* Assigned Workers */}
                <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                  <span>Showroom: <strong className="text-slate-800">{order.shopId?.name || 'Unassigned'}</strong></span>
                  <span>Master: <strong className="text-slate-800">{order.masterId?.name || 'Unassigned'}</strong></span>
                  <span>Tailor: <strong className="text-slate-800">{order.tailorId?.name || 'Unassigned'}</strong></span>
                </div>

                <ProgressBar progress={order.progressPercent || 0} />

                {/* Action Bar */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                  {!isCompleted && (
                    <button
                      type="button"
                      onClick={() => mutateStage(order._id, { action: 'ACCEPT_JOB' })}
                      className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Accept Job
                    </button>
                  )}

                  {(isMasterOrAdmin || user?.role === 'SHOWROOM') && !isCompleted && (
                    <button
                      type="button"
                      onClick={() => {
                        setAssignOrder(order);
                        setAssignForm({ assigneeField: 'tailorId', assigneeId: order.tailorId?._id || workers[0]?._id || '' });
                      }}
                      className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-sky-600" /> Assign Worker
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openMeasurements(order)}
                    className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1"
                  >
                    <Ruler className="w-3.5 h-3.5 text-amber-600" /> Measurements
                  </button>

                  {order.stage === 'SEWING' && (
                    <select
                      value={order.progressPercent || 0}
                      onChange={(e) => mutateStage(order._id, { progressPercent: Number(e.target.value) })}
                      className="rounded-lg border border-slate-300 bg-white text-xs text-slate-700 px-2 py-1.5"
                    >
                      {[0, 25, 50, 75, 90, 100].map((p) => (
                        <option key={p} value={p}>{p}% Done</option>
                      ))}
                    </select>
                  )}

                  {!isCompleted && (
                    <button
                      type="button"
                      onClick={() => mutateStage(order._id, { action: 'ADVANCE_STAGE' })}
                      className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1"
                    >
                      Advance Stage <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {isMasterOrAdmin && !isCompleted && order.stage !== 'BOOKING' && (
                    <button
                      type="button"
                      onClick={() => setQcFailOrder(order)}
                      className="btn-danger text-xs py-1.5 px-3 flex items-center gap-1"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> QC Fail
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setTimelineOrder(order)}
                    className="btn-secondary text-xs py-1.5 px-2.5 flex items-center gap-1 ml-auto"
                    title="History"
                  >
                    <Clock className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintOrder(order)}
                    className="btn-secondary text-xs py-1.5 px-2.5 flex items-center gap-1"
                    title="Print Bill"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Measurements Modal */}
      {measureOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-lg w-full overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Measurements · {measureOrder.orderNumber}</h3>
              <button type="button" onClick={() => setMeasureOrder(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={saveMeasurements} className="p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {['chest', 'waist', 'shoulder', 'length', 'sleeve', 'hip', 'inseam', 'neck'].map((field) => (
                  <div key={field}>
                    <label className="label-text">{field}</label>
                    <input
                      type="text"
                      value={measureForm[field] || ''}
                      onChange={(e) => setMeasureForm({ ...measureForm, [field]: e.target.value })}
                      placeholder="in."
                      className="input-field"
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="label-text">Master Fit Notes</label>
                <textarea
                  rows={2}
                  value={measureForm.notes || ''}
                  onChange={(e) => setMeasureForm({ ...measureForm, notes: e.target.value })}
                  className="input-field"
                  placeholder="Slim fit, extra margin, collar preference..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setMeasureOrder(null)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs">Save Measurements</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QC Fail Modal */}
      {qcFailOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-md w-full overflow-hidden border-red-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-red-50 flex items-center justify-between">
              <h3 className="font-bold text-red-700">QC Fail &amp; Return to Tailor</h3>
              <button type="button" onClick={() => setQcFailOrder(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitQcFail} className="p-5 space-y-4">
              <div>
                <label className="label-text">Defect / Rework Reason *</label>
                <textarea
                  required
                  rows={3}
                  value={qcReason}
                  onChange={(e) => setQcReason(e.target.value)}
                  placeholder="Describe what needs fixing..."
                  className="input-field"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setQcFailOrder(null)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-danger text-xs">Send Back to Tailor</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Timeline Modal */}
      {timelineOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Order History · {timelineOrder.orderNumber}</h3>
              <button type="button" onClick={() => setTimelineOrder(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto bg-white">
              <OrderTimeline statusHistory={timelineOrder.statusHistory || []} />
            </div>
          </div>
        </div>
      )}

      {/* Printable Bill Modal */}
      {printOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-extrabold text-lg">LORD&apos;S BESPOKE TAILORS</h3>
                <p className="text-xs text-slate-500">Bespoke Order Receipt · {printOrder.orderNumber}</p>
              </div>
              <button type="button" onClick={() => setPrintOrder(null)} className="text-slate-400 hover:text-slate-800 print:hidden cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs space-y-1">
              <p><strong>Customer:</strong> {printOrder.customerSnapshot?.name || printOrder.customerId?.name}</p>
              <p><strong>Phone:</strong> {printOrder.customerSnapshot?.mobile || printOrder.customerId?.mobile}</p>
              <p><strong>Stage:</strong> {printOrder.stage} · <strong>Delivery:</strong> {new Date(printOrder.deliveryDate).toLocaleDateString()}</p>
            </div>
            <table className="w-full text-xs border-t border-b py-2">
              <thead>
                <tr className="text-left text-slate-500 border-b">
                  <th className="py-1.5">Item</th>
                  <th className="py-1.5">Quality</th>
                  <th className="py-1.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {(printOrder.items || []).map((it, idx) => (
                  <tr key={idx} className="border-b border-slate-100">
                    <td className="py-1.5">{it.itemType} x{it.quantity || 1}</td>
                    <td className="py-1.5">{it.clothQuality}</td>
                    <td className="py-1.5 text-right font-semibold">₹{it.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between font-extrabold text-base">
              <span>Total</span>
              <span>₹{Number(printOrder.price || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-end gap-2 print:hidden">
              <button type="button" onClick={() => setPrintOrder(null)} className="btn-secondary text-xs py-1.5 px-3">Close</button>
              <button type="button" onClick={() => window.print()} className="btn-primary text-xs py-1.5 px-4">
                Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Worker Modal */}
      {assignOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-md w-full overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Assign Worker · {assignOrder.orderNumber}</h3>
              <button type="button" onClick={() => setAssignOrder(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await mutateStage(assignOrder._id, {
                  action: 'ASSIGN_WORKER',
                  assigneeField: assignForm.assigneeField,
                  assigneeId: assignForm.assigneeId
                });
                setAssignOrder(null);
              }}
              className="p-5 space-y-3"
            >
              <div>
                <label className="label-text">Production Role Slot</label>
                <select
                  value={assignForm.assigneeField}
                  onChange={(e) => setAssignForm({ ...assignForm, assigneeField: e.target.value })}
                  className="input-field"
                >
                  <option value="masterId">Measurement Master (masterId)</option>
                  <option value="cutterId">Cutting Master (cutterId)</option>
                  <option value="tailorId">Tailor / Maker (tailorId)</option>
                  <option value="finisherId">Finisher / Kaj Batan (finisherId)</option>
                  <option value="pressId">Press / Ironing (pressId)</option>
                  <option value="returnDeliveryBoyId">Delivery Logistics (returnDeliveryBoyId)</option>
                </select>
              </div>
              <div>
                <label className="label-text">Select Partner</label>
                <select
                  required
                  value={assignForm.assigneeId}
                  onChange={(e) => setAssignForm({ ...assignForm, assigneeId: e.target.value })}
                  className="input-field"
                >
                  <option value="">Choose worker...</option>
                  {workers.map((w) => (
                    <option key={w._id} value={w._id}>
                      {w.name} ({w.designation || w.role})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAssignOrder(null)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs">Assign Partner</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <NewBillModal isOpen={showNewBill} onClose={() => setShowNewBill(false)} onCreated={loadOrders} />
    </div>
  );
};

export default ProductionWorkflowPage;
