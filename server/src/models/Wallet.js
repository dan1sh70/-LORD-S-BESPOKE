import mongoose from 'mongoose';

export const WALLET_BUCKETS = [
  'mainWallet',
  'stitchingWallet',
  'uplineWallet',
  'downlineWallet',
  'todaysWallet',
  'performanceWallet',
  'bookingWallet',
  'magicIncome',
  'infinityGrowthFund',
  'matrixIncome',
  'growthWallet',
  'todaysWorkWallet',
  'rewardWallet'
];

const walletSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },

  // Primary & V6.5 10-card buckets
  mainWallet: { type: Number, default: 0 },
  stitchingWallet: { type: Number, default: 0 },
  uplineWallet: { type: Number, default: 0 },
  downlineWallet: { type: Number, default: 0 },
  todaysWallet: { type: Number, default: 0 },
  performanceWallet: { type: Number, default: 0 },
  bookingWallet: { type: Number, default: 0 },
  magicIncome: { type: Number, default: 0 },
  infinityGrowthFund: { type: Number, default: 0 },
  matrixIncome: { type: Number, default: 0 },
  totalLifetimeIncome: { type: Number, default: 0 },

  // Legacy v2 aliases retained for compatibility
  growthWallet: { type: Number, default: 0 },
  todaysWorkWallet: { type: Number, default: 0 },
  rewardWallet: { type: Number, default: 0 },

  transactions: [{
    type: { type: String, enum: ['CREDIT', 'DEBIT'], required: true },
    category: { type: String, default: 'General' },
    bucket: { type: String, enum: WALLET_BUCKETS, required: true },
    amount: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    reason: { type: String, required: true },
    relatedUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    timestamp: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

export default mongoose.model('Wallet', walletSchema);
