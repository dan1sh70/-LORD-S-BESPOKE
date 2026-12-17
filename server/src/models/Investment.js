import mongoose from 'mongoose';

const investmentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  planId: { type: String, required: true },
  planName: { type: String, required: true },
  amount: { type: Number, required: true, min: 1 },
  returnTarget: { type: Number, required: true },
  poolProfitSharePct: { type: Number, default: 1 },
  earnedAmount: { type: Number, default: 0 },
  status: { type: String, enum: ['ACTIVE', 'COMPLETED'], default: 'ACTIVE' },
  startedAt: { type: Date, default: Date.now },
  lastPayoutAt: Date
}, { timestamps: true });

export default mongoose.model('Investment', investmentSchema);
