import React, { useEffect, useState } from 'react';
import apiClient from '../../shared/apiClient';
import NewBillModal from '../../shared/components/NewBillModal';
import { Users, Search, Ruler, Receipt, Plus, X, Loader2 } from 'lucide-react';

const CustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [billCustomer, setBillCustomer] = useState(null);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newForm, setNewForm] = useState({ name: '', mobile: '', address: '' });
  const [error, setError] = useState('');

  const fetchCustomers = async (query = search) => {
    try {
      const res = await apiClient.get(`/customers?q=${encodeURIComponent(query)}`);
      setCustomers(res.data || []);
    } catch (err) {
      setError(err?.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await apiClient.get(`/customers?q=${encodeURIComponent(search)}`);
        if (active) {
          setCustomers(res.data || []);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err?.message || 'Failed to load customers');
          setLoading(false);
        }
      }
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/customers', newForm);
      setShowNewCustomer(false);
      setNewForm({ name: '', mobile: '', address: '' });
      fetchCustomers();
    } catch (err) {
      setError(err?.message || 'Failed to save customer');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.patch(`/customers/${editing._id}`, {
        name: editing.name,
        mobile: editing.mobile,
        address: editing.address,
        measurements: editing.measurements
      });
      setEditing(null);
      fetchCustomers();
    } catch (err) {
      setError(err?.message || 'Failed to update customer');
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-amber-600" /> Customer Directory &amp; Measurements
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Search repeat clients, maintain bespoke measurements, and launch bills directly
          </p>
        </div>
        <button type="button" onClick={() => setShowNewCustomer(true)} className="btn-primary text-xs flex items-center gap-1.5 self-start">
          <Plus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer by name or phone..."
          className="input-field pl-9"
        />
      </div>

      {customers.length === 0 ? (
        <div className="card p-10 text-center text-slate-400 text-sm">No customers found.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {customers.map((c) => (
            <div key={c._id} className="card p-5 space-y-3 border-slate-200 hover:border-amber-400 transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{c.name}</h3>
                  <p className="text-xs text-amber-700 font-semibold">{c.mobile}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{c.address || 'No address recorded'}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">{c.totalOrders || 0} orders</p>
                  <p className="text-sm font-extrabold text-emerald-600">₹{Number(c.totalBusiness || 0).toLocaleString()}</p>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                <span>Chest: <strong className="text-slate-800">{c.measurements?.chest || '-'}</strong></span>
                <span>Waist: <strong className="text-slate-800">{c.measurements?.waist || '-'}</strong></span>
                <span>Shoulder: <strong className="text-slate-800">{c.measurements?.shoulder || '-'}</strong></span>
                <span>Length: <strong className="text-slate-800">{c.measurements?.length || '-'}</strong></span>
                <span>Sleeve: <strong className="text-slate-800">{c.measurements?.sleeve || '-'}</strong></span>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditing({ ...c, measurements: { ...(c.measurements || {}) } })}
                  className="btn-secondary text-xs py-1.5 px-3 flex-1 flex items-center justify-center gap-1"
                >
                  <Ruler className="w-3.5 h-3.5 text-amber-600" /> Edit Profile &amp; Fit
                </button>
                <button
                  type="button"
                  onClick={() => setBillCustomer(c)}
                  className="btn-primary text-xs py-1.5 px-3 flex items-center justify-center gap-1"
                >
                  <Receipt className="w-3.5 h-3.5" /> New Bill
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Customer Modal */}
      {showNewCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-md w-full overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Add New Customer</h3>
              <button type="button" onClick={() => setShowNewCustomer(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateCustomer} className="p-5 space-y-3">
              <div>
                <label className="label-text">Name *</label>
                <input type="text" required value={newForm.name} onChange={(e) => setNewForm({ ...newForm, name: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label-text">Mobile *</label>
                <input type="text" required value={newForm.mobile} onChange={(e) => setNewForm({ ...newForm, mobile: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="label-text">Address</label>
                <input type="text" value={newForm.address} onChange={(e) => setNewForm({ ...newForm, address: e.target.value })} className="input-field" />
              </div>
              <button type="submit" className="w-full btn-primary text-xs">Save Customer</button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Customer & Measurements Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-lg w-full overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Edit Customer &amp; Saved Measurements</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Name *</label>
                  <input type="text" required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="label-text">Mobile *</label>
                  <input type="text" required value={editing.mobile} onChange={(e) => setEditing({ ...editing, mobile: e.target.value })} className="input-field" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label-text">Address</label>
                  <input type="text" value={editing.address || ''} onChange={(e) => setEditing({ ...editing, address: e.target.value })} className="input-field" />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {['chest', 'waist', 'shoulder', 'length', 'sleeve', 'hip', 'inseam', 'neck'].map((m) => (
                  <div key={m}>
                    <label className="label-text">{m}</label>
                    <input
                      type="text"
                      value={editing.measurements?.[m] || ''}
                      onChange={(e) => setEditing({
                        ...editing,
                        measurements: { ...(editing.measurements || {}), [m]: e.target.value }
                      })}
                      className="input-field"
                    />
                  </div>
                ))}
              </div>
              <button type="submit" className="w-full btn-primary text-xs">Save Customer &amp; Measurements</button>
            </form>
          </div>
        </div>
      )}

      <NewBillModal
        key={billCustomer?._id || 'new'}
        isOpen={Boolean(billCustomer)}
        initialCustomer={billCustomer}
        onClose={() => setBillCustomer(null)}
        onCreated={() => fetchCustomers()}
      />
    </div>
  );
};

export default CustomersPage;
