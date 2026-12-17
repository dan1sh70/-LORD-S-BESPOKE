import React, { useEffect, useState } from 'react';
import apiClient from '../../shared/apiClient';
import { Package, Plus, ArrowUpCircle, ArrowDownCircle, AlertTriangle, Search, X, Loader2 } from 'lucide-react';

const CATEGORIES = ['ALL', 'Fabric', 'Lining', 'Trims', 'Buttons & Zippers', 'Packaging'];

const InventoryPage = () => {
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [newForm, setNewForm] = useState({
    sku: '',
    name: '',
    category: 'Fabric',
    clothQuality: 'Normal',
    quantity: 20,
    unit: 'meters',
    minStockAlert: 10,
    costPerUnit: 500,
    supplier: ''
  });

  const [adjustItem, setAdjustItem] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ type: 'IN', quantity: 5, note: '' });

  const reloadInventory = async () => {
    try {
      const res = await apiClient.get(`/inventory?category=${encodeURIComponent(category)}&q=${encodeURIComponent(search)}`);
      setItems(res.data || []);
    } catch (err) {
      setError(err?.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await apiClient.get(`/inventory?category=${encodeURIComponent(category)}&q=${encodeURIComponent(search)}`);
        if (active) {
          setItems(res.data || []);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || 'Failed to load inventory');
          setLoading(false);
        }
      }
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [category, search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/inventory', newForm);
      setShowAddModal(false);
      setNewForm({ sku: '', name: '', category: 'Fabric', clothQuality: 'Normal', quantity: 20, unit: 'meters', minStockAlert: 10, costPerUnit: 500, supplier: '' });
      reloadInventory();
    } catch (err) {
      setError(err?.message || 'Could not create item');
    }
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.patch(`/inventory/${adjustItem._id}/adjust`, adjustForm);
      setAdjustItem(null);
      setAdjustForm({ type: 'IN', quantity: 5, note: '' });
      reloadInventory();
    } catch (err) {
      setError(err?.message || 'Adjustment failed');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-amber-600">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  const lowStockItems = items.filter((it) => it.quantity <= it.minStockAlert);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Package className="w-6 h-6 text-amber-600" /> Fabric &amp; Material Inventory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Track fabric rolls, trims, linings, buttons &amp; low-stock alerts</p>
        </div>
        <button type="button" onClick={() => setShowAddModal(true)} className="btn-primary text-xs flex items-center gap-1.5 self-start">
          <Plus className="w-4 h-4" /> Add Stock Item
        </button>
      </div>

      {lowStockItems.length > 0 && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            <strong>{lowStockItems.length} item(s) low on stock:</strong> {lowStockItems.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(', ')}
          </span>
        </div>
      )}

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      <div className="flex flex-col md:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                category === cat ? 'bg-amber-600 text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, fabric, supplier..."
            className="input-field pl-9"
          />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">SKU / Item</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Stock</th>
                <th className="px-4 py-3 text-left">Cost / Unit</th>
                <th className="px-4 py-3 text-left">Supplier</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">No inventory items match this filter.</td>
                </tr>
              ) : (
                items.map((item) => {
                  const isLow = item.quantity <= item.minStockAlert;
                  return (
                    <tr key={item._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{item.name}</p>
                        <p className="text-xs text-amber-700 font-medium">{item.sku} · {item.clothQuality}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{item.category}</td>
                      <td className="px-4 py-3">
                        <span className={`font-extrabold ${isLow ? 'text-red-600' : 'text-emerald-600'}`}>
                          {item.quantity} {item.unit}
                        </span>
                        {isLow && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-bold">LOW</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">₹{Number(item.costPerUnit || 0).toLocaleString()}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{item.supplier || '-'}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => { setAdjustItem(item); setAdjustForm({ type: 'IN', quantity: 5, note: '' }); }}
                            className="btn-secondary text-xs py-1 px-2.5 flex items-center gap-1 text-emerald-700"
                          >
                            <ArrowUpCircle className="w-3.5 h-3.5" /> In
                          </button>
                          <button
                            type="button"
                            onClick={() => { setAdjustItem(item); setAdjustForm({ type: 'OUT', quantity: 2, note: '' }); }}
                            className="btn-secondary text-xs py-1 px-2.5 flex items-center gap-1 text-amber-700"
                          >
                            <ArrowDownCircle className="w-3.5 h-3.5" /> Out
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-lg w-full overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Add Fabric / Material Item</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Item Name *</label>
                  <input type="text" required value={newForm.name} onChange={(e) => setNewForm({ ...newForm, name: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="label-text">SKU (Optional)</label>
                  <input type="text" value={newForm.sku} onChange={(e) => setNewForm({ ...newForm, sku: e.target.value })} placeholder="Auto-generated" className="input-field" />
                </div>
                <div>
                  <label className="label-text">Category</label>
                  <select value={newForm.category} onChange={(e) => setNewForm({ ...newForm, category: e.target.value })} className="input-field">
                    {CATEGORIES.filter((c) => c !== 'ALL').map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label-text">Unit</label>
                  <select value={newForm.unit} onChange={(e) => setNewForm({ ...newForm, unit: e.target.value })} className="input-field">
                    {['meters', 'pcs', 'rolls', 'sets'].map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label-text">Initial Qty</label>
                  <input type="number" min="0" value={newForm.quantity} onChange={(e) => setNewForm({ ...newForm, quantity: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="label-text">Min Stock Alert</label>
                  <input type="number" min="0" value={newForm.minStockAlert} onChange={(e) => setNewForm({ ...newForm, minStockAlert: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="label-text">Cost / Unit (₹)</label>
                  <input type="number" min="0" value={newForm.costPerUnit} onChange={(e) => setNewForm({ ...newForm, costPerUnit: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="label-text">Supplier</label>
                  <input type="text" value={newForm.supplier} onChange={(e) => setNewForm({ ...newForm, supplier: e.target.value })} className="input-field" />
                </div>
              </div>
              <button type="submit" className="w-full btn-primary text-xs">Save Inventory Item</button>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-md w-full overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">{adjustForm.type === 'IN' ? 'Stock In' : 'Issue Stock'} · {adjustItem.name}</h3>
              <button type="button" onClick={() => setAdjustItem(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAdjust} className="p-5 space-y-3">
              <div>
                <label className="label-text">Quantity ({adjustItem.unit})</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={adjustForm.quantity}
                  onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Note / Bill Ref</label>
                <input
                  type="text"
                  value={adjustForm.note}
                  onChange={(e) => setAdjustForm({ ...adjustForm, note: e.target.value })}
                  placeholder="e.g. Issued for BILL-1001"
                  className="input-field"
                />
              </div>
              <button type="submit" className="w-full btn-primary text-xs">Confirm Stock Update</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryPage;
