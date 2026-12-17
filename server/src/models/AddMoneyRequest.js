import mongoose from 'mongoose';

const addMoneyRequestSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true, min: 1 },
  utrNumber: { type: String, required: true, trim: true },
  paymentMethod: { type: String, enum: ['UPI', 'BANK'], default: 'UPI' },
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
  requestedAt: { type: Date, default: Date.now },
  processedAt: Date,
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rejectionReason: String
}, { timestamps: true });

export default mongoose.model('AddMoneyRequest', addMoneyRequestSchema);
