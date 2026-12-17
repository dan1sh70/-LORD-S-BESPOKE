import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  mobile: { type: String, required: true, trim: true },
  address: { type: String, default: '' },
  shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  measurements: {
    chest: String,
    waist: String,
    shoulder: String,
    length: String,
    sleeve: String,
    hip: String,
    inseam: String,
    neck: String,
    notes: String
  },
  totalOrders: { type: Number, default: 0 },
  totalBusiness: { type: Number, default: 0 }
}, { timestamps: true });

customerSchema.index({ mobile: 1, shopId: 1 }, { unique: true });

export default mongoose.model('Customer', customerSchema);
