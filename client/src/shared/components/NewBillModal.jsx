import React, { useEffect, useState } from 'react';
import apiClient from '../apiClient';
import { X, Search, Plus, Trash2, UserPlus, Users, Sparkles, Loader2, ImagePlus } from 'lucide-react';

const NewBillModal = ({ isOpen, initialCustomer = null, onClose, onCreated }) => {
  const [step, setStep] = useState(() => (initialCustomer ? 2 : 1)); // 1: customer type, 2: bill form
  const [customerMode, setCustomerMode] = useState(() => (initialCustomer ? 'old' : 'new'));
  const [searchQuery, setSearchQuery] = useState('');
  const [customers, setCustomers] = useState([]);
  const [settings, setSettings] = useState(null);

  const [form, setForm] = useState(() => ({
    customerId: initialCustomer?._id || '',
    customerName: initialCustomer?.name || '',
    customerMobile: initialCustomer?.mobile || '',
    customerAddress: initialCustomer?.address || '',
    billNumber: `BILL-${Math.floor(1000 + Math.random() * 9000)}`,
    trialDate: '',
    deliveryDate: new Date(Date.now() + 4 * 86400000).toISOString().split('T')[0],
    isUrgent: false
  }));

  const [draftItem, setDraftItem] = useState({
    itemType: 'Shirt',
    clothQuality: 'Normal',
    price: 400,
    quantity: 1
  });
  const [items, setItems] = useState([]);
  const [alterations, setAlterations] = useState([]);
  const [altDraft, setAltDraft] = useState({ point: '', note: '' });
  const [photos, setPhotos] = useState([]);
  const [newGarmentName, setNewGarmentName] = useState('');
  const [showAddGarment, setShowAddGarment] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    apiClient.get('/settings').then((res) => {
      if (res.data) {
        setSettings(res.data);
        const firstGarment = res.data.garmentTypes?.[0] || 'Shirt';
        const firstQuality = res.data.clothQualities?.[0] || 'Normal';
        const rate = res.data.stitchingRates?.[firstQuality]?.[firstGarment] ?? 400;
        setDraftItem({ itemType: firstGarment, clothQuality: firstQuality, price: rate, quantity: 1 });
      }
    }).catch(() => {});
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || customerMode !== 'old') return;
    const timer = setTimeout(() => {
      apiClient.get(`/customers?q=${encodeURIComponent(searchQuery)}`)
        .then((res) => setCustomers(res.data || []))
        .catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [isOpen, customerMode, searchQuery]);

  if (!isOpen) return null;

  const garmentTypes = settings?.garmentTypes || ['Shirt', 'Pant', 'Kurta', 'Pajama', 'Suit', 'Sherwani', 'Hunting', 'Breeches', 'Waist Coat', '3 Piece'];
  const clothQualities = settings?.clothQualities || ['Normal', 'Regular', 'VIP', 'Premium', 'Star Luxury', 'Type 6', 'Type 7', 'Type 8', 'Type 9', 'Type 10'];

  const resolveRate = (quality, garment) => {
    return settings?.stitchingRates?.[quality]?.[garment] ?? 500;
  };

  const handleDraftChange = (field, value) => {
    if (field === 'itemType' && value === '__ADD_NEW__') {
      setShowAddGarment(true);
      return;
    }
    const next = { ...draftItem, [field]: value };
    if (field === 'itemType' || field === 'clothQuality') {
      next.price = resolveRate(next.clothQuality, next.itemType);
    }
    setDraftItem(next);
  };

  const handleAddGarmentType = async () => {
    if (!newGarmentName.trim()) return;
    try {
      const res = await apiClient.post('/settings/garment-types', { name: newGarmentName.trim(), defaultRate: 500 });
      setSettings(res.data);
      const added = newGarmentName.trim();
      setDraftItem({ ...draftItem, itemType: added, price: resolveRate(draftItem.clothQuality, added) });
      setNewGarmentName('');
      setShowAddGarment(false);
    } catch (err) {
      setError(err?.message || 'Could not add garment type');
    }
  };

  const addItemToList = () => {
    setItems((prev) => [...prev, { ...draftItem, price: Number(draftItem.price || 0), quantity: Number(draftItem.quantity || 1) }]);
  };

  const removeItem = (idx) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const loadDemoBill = () => {
    setForm({
      ...form,
      customerId: '',
      customerName: 'Demo Customer',
      customerMobile: '9999999999',
      customerAddress: 'Demo Address, Jaipur'
    });
    setItems([
      { itemType: 'Shirt', clothQuality: 'Normal', price: 400, quantity: 1 },
      { itemType: 'Pant', clothQuality: 'Normal', price: 450, quantity: 1 }
    ]);
  };

  const handleSelectOldCustomer = (cust) => {
    setForm({
      ...form,
      customerId: cust._id,
      customerName: cust.name,
      customerMobile: cust.mobile,
      customerAddress: cust.address || ''
    });
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const finalItems = items.length > 0 ? items : [{ ...draftItem, price: Number(draftItem.price || 0), quantity: Number(draftItem.quantity || 1) }];

    setSubmitting(true);
    try {
      const res = await apiClient.post('/orders', {
        customerId: form.customerId || undefined,
        customerName: form.customerName,
        customerMobile: form.customerMobile,
        customerAddress: form.customerAddress,
        billNumber: form.billNumber,
        trialDate: form.trialDate || undefined,
        deliveryDate: form.deliveryDate,
        isUrgent: form.isUrgent,
        items: finalItems,
        alterationDetails: alterations,
        photos
      });
      onCreated?.(res.data);
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to generate bill');
    } finally {
      setSubmitting(false);
    }
  };

  const totalAmount = (items.length > 0 ? items : [draftItem]).reduce(
    (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 1),
    0
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="card max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border-slate-200 shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {step === 1 ? 'Select Customer Type' : 'New Bill Details'}
            </h3>
            <p className="text-xs text-slate-500">
              {step === 1 ? 'Choose new or existing customer to generate bespoke bill' : `Bill #${form.billNumber}`}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 bg-white">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">
              {error}
            </div>
          )}

          {step === 1 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setCustomerMode('new');
                    setForm({ ...form, customerId: '', customerName: '', customerMobile: '', customerAddress: '' });
                    setStep(2);
                  }}
                  className="p-6 rounded-xl bg-slate-50 border border-slate-200 hover:border-amber-500 hover:bg-amber-50/40 text-left space-y-2 transition-all cursor-pointer group"
                >
                  <UserPlus className="w-7 h-7 text-amber-600 group-hover:scale-110 transition-transform" />
                  <h4 className="font-bold text-slate-900">New Customer</h4>
                  <p className="text-xs text-slate-500">Create a fresh customer record and bespoke bill</p>
                </button>

                <button
                  type="button"
                  onClick={() => setCustomerMode('old')}
                  className={`p-6 rounded-xl bg-slate-50 border text-left space-y-2 transition-all cursor-pointer group ${
                    customerMode === 'old' ? 'border-amber-600 bg-amber-50/40' : 'border-slate-200 hover:border-amber-500'
                  }`}
                >
                  <Users className="w-7 h-7 text-amber-600 group-hover:scale-110 transition-transform" />
                  <h4 className="font-bold text-slate-900">Old Customer</h4>
                  <p className="text-xs text-slate-500">Search by name or phone to reuse measurements</p>
                </button>
              </div>

              {customerMode === 'old' && (
                <div className="space-y-3 pt-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search customer by name or phone..."
                      className="input-field pl-9"
                    />
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-2">
                    {customers.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6">No matching customers found.</p>
                    ) : (
                      customers.map((c) => (
                        <button
                          key={c._id}
                          type="button"
                          onClick={() => handleSelectOldCustomer(c)}
                          className="w-full flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 hover:border-amber-500 text-left cursor-pointer"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{c.name}</p>
                            <p className="text-xs text-slate-500">{c.mobile} · {c.address || 'No address'}</p>
                          </div>
                          <span className="text-xs text-amber-700 font-semibold">{c.totalOrders || 0} orders</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Customer &amp; Schedule</span>
                <button
                  type="button"
                  onClick={loadDemoBill}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Load Demo Bill
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Mobile Number *</label>
                  <input
                    type="text"
                    required
                    value={form.customerMobile}
                    onChange={(e) => setForm({ ...form, customerMobile: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label-text">Address (Optional)</label>
                  <input
                    type="text"
                    value={form.customerAddress}
                    onChange={(e) => setForm({ ...form, customerAddress: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Bill Number</label>
                  <input
                    type="text"
                    value={form.billNumber}
                    onChange={(e) => setForm({ ...form, billNumber: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="label-text">Trial Date</label>
                    <input
                      type="date"
                      value={form.trialDate}
                      onChange={(e) => setForm({ ...form, trialDate: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">Delivery Date *</label>
                    <input
                      type="date"
                      required
                      value={form.deliveryDate}
                      onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-amber-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.isUrgent}
                  onChange={(e) => setForm({ ...form, isUrgent: e.target.checked })}
                  className="rounded border-slate-300 text-amber-600"
                />
                Mark as Urgent Order
              </label>

              {/* Order Items Builder */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Order Items</p>
                <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end">
                  <div className="sm:col-span-4">
                    <label className="label-text">Item Type</label>
                    <select
                      value={draftItem.itemType}
                      onChange={(e) => handleDraftChange('itemType', e.target.value)}
                      className="input-field"
                    >
                      {garmentTypes.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                      <option value="__ADD_NEW__">+ Add New Item</option>
                    </select>
                  </div>
                  <div className="sm:col-span-4">
                    <label className="label-text">Cloth Quality</label>
                    <select
                      value={draftItem.clothQuality}
                      onChange={(e) => handleDraftChange('clothQuality', e.target.value)}
                      className="input-field"
                    >
                      {clothQualities.map((q) => (
                        <option key={q} value={q}>{q}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label-text">Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={draftItem.price}
                      onChange={(e) => setDraftItem({ ...draftItem, price: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={addItemToList}
                      className="w-full btn-primary py-2.5 flex items-center justify-center gap-1 text-xs"
                    >
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </div>
                </div>

                {showAddGarment && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newGarmentName}
                      onChange={(e) => setNewGarmentName(e.target.value)}
                      placeholder="New garment item name (e.g. Bandhgala)"
                      className="input-field"
                    />
                    <button type="button" onClick={handleAddGarmentType} className="btn-primary text-xs shrink-0">
                      Save Item
                    </button>
                    <button type="button" onClick={() => setShowAddGarment(false)} className="btn-secondary text-xs shrink-0">
                      Cancel
                    </button>
                  </div>
                )}

                {items.length > 0 && (
                  <div className="space-y-2 pt-2">
                    {items.map((it, idx) => (
                      <div key={idx} className="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm">
                        <div>
                          <span className="font-semibold text-slate-900">{it.itemType}</span>
                          <span className="text-xs text-slate-500 ml-2">({it.clothQuality})</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-amber-700">₹{Number(it.price).toLocaleString()}</span>
                          <button type="button" onClick={() => removeItem(idx)} className="text-red-500 hover:text-red-700 cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Alteration Points & Reference Photos */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Alterations &amp; Reference Photos (Optional)</p>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={altDraft.point}
                    onChange={(e) => setAltDraft({ ...altDraft, point: e.target.value })}
                    placeholder="Point (e.g. Sleeve)"
                    className="input-field sm:col-span-4"
                  />
                  <input
                    type="text"
                    value={altDraft.note}
                    onChange={(e) => setAltDraft({ ...altDraft, note: e.target.value })}
                    placeholder="Instruction (e.g. -1 inch)"
                    className="input-field sm:col-span-6"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!altDraft.point.trim()) return;
                      setAlterations((prev) => [...prev, { point: altDraft.point.trim(), note: altDraft.note.trim() }]);
                      setAltDraft({ point: '', note: '' });
                    }}
                    className="btn-secondary text-xs sm:col-span-2"
                  >
                    + Add
                  </button>
                </div>

                {alterations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {alterations.map((a, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
                        {a.point}{a.note ? `: ${a.note}` : ''}
                        <button type="button" onClick={() => setAlterations((prev) => prev.filter((_, idx) => idx !== i))} className="text-red-500 hover:text-red-700 cursor-pointer">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <label className="btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1.5 cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5 text-amber-600" />
                    Attach Garment Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file || photos.length >= 4) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setPhotos((prev) => [...prev, reader.result]);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  <span className="text-[11px] text-slate-500">{photos.length}/4 photos attached</span>
                </div>

                {photos.length > 0 && (
                  <div className="flex gap-2 flex-wrap">
                    {photos.map((src, i) => (
                      <div key={i} className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-300">
                        <img src={src} alt={`Attachment ${i + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute top-0.5 right-0.5 bg-white/90 rounded-full p-0.5 text-red-600 cursor-pointer shadow"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                <button type="button" onClick={() => setStep(1)} className="btn-secondary text-sm">
                  Back
                </button>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-[11px] uppercase text-slate-500">Total Bill</p>
                    <p className="text-lg font-extrabold text-amber-700">₹{totalAmount.toLocaleString()}</p>
                  </div>
                  <button type="submit" disabled={submitting} className="btn-primary flex items-center gap-2">
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Generate Bill ({items.length || 1})
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewBillModal;
