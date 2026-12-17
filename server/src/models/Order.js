import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  itemType: { type: String, required: true },
  clothQuality: { type: String, default: 'Normal' },
  price: { type: Number, required: true, min: 0 },
  quantity: { type: Number, default: 1, min: 1 },
  note: { type: String, default: '' }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  customerSnapshot: {
    name: String,
    mobile: String,
    address: String
  },

  items: { type: [orderItemSchema], default: [] },
  garmentType: { type: String, required: true },
  alterationDetails: [{
    point: { type: String },
    note: { type: String }
  }],
  photos: { type: [String], default: [] },

  measurements: {
    chest: { type: String, default: '' },
    waist: { type: String, default: '' },
    shoulder: { type: String, default: '' },
    length: { type: String, default: '' },
    sleeve: { type: String, default: '' },
    hip: { type: String, default: '' },
    inseam: { type: String, default: '' },
    neck: { type: String, default: '' },
    notes: { type: String, default: '' }
  },

  priority: {
    type: String,
    enum: ['NORMAL', 'URGENT', 'VERY_URGENT', 'VIP', 'FESTIVAL'],
    default: 'NORMAL'
  },
  isUrgent: { type: Boolean, default: false },
  trialDate: { type: Date },
  deliveryDate: { type: Date, required: true },

  stage: {
    type: String,
    enum: ['BOOKING', 'MEASURE', 'CUTTING', 'SEWING', 'FINISHING', 'PRESS', 'DELIVERY', 'COMPLETED'],
    default: 'BOOKING'
  },
  status: { type: String, required: true, default: 'CREATED' },
  statusHistory: [{
    status: { type: String },
    stage: { type: String },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String },
    timestamp: { type: Date, default: Date.now },
    note: { type: String }
  }],

  masterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  cutterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  tailorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  finisherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  pressId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  pickupDeliveryBoyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  returnDeliveryBoyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  progressPercent: { type: Number, enum: [0, 25, 50, 75, 90, 100], default: 0 },

  qcResult: {
    passed: { type: Boolean },
    reason: { type: String },
    checkedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    checkedAt: { type: Date }
  },

  price: { type: Number, default: 0 },
  paymentStatus: { type: String, enum: ['PENDING', 'PAID'], default: 'PENDING' },
  settled: { type: Boolean, default: false },
  invoiceUrl: { type: String }
}, { timestamps: true });

orderSchema.index({ shopId: 1, status: 1 });
orderSchema.index({ masterId: 1, status: 1 });
orderSchema.index({ tailorId: 1, status: 1 });
orderSchema.index({ stage: 1, status: 1 });

export default mongoose.model('Order', orderSchema);
