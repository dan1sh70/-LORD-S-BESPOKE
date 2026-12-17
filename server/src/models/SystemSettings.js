import mongoose from 'mongoose';

export const DEFAULT_GARMENT_TYPES = [
  'Shirt', 'Pant', 'Kurta', 'Pajama', 'Suit',
  'Sherwani', 'Hunting', 'Breeches', 'Waist Coat', '3 Piece'
];

export const DEFAULT_CLOTH_QUALITIES = [
  'Normal', 'Regular', 'VIP', 'Premium', 'Star Luxury',
  'Type 6', 'Type 7', 'Type 8', 'Type 9', 'Type 10'
];

export const buildDefaultStitchingRates = () => {
  const baseRates = {
    Shirt: 400, Pant: 450, Kurta: 500, Pajama: 350, Suit: 2500,
    Sherwani: 4000, Hunting: 1800, Breeches: 1500, 'Waist Coat': 1200, '3 Piece': 3500
  };
  const multipliers = {
    Normal: 1, Regular: 1.15, VIP: 1.35, Premium: 1.6, 'Star Luxury': 2.0,
    'Type 6': 2.2, 'Type 7': 2.4, 'Type 8': 2.6, 'Type 9': 2.8, 'Type 10': 3.0
  };
  const rates = {};
  for (const quality of DEFAULT_CLOTH_QUALITIES) {
    rates[quality] = {};
    for (const garment of DEFAULT_GARMENT_TYPES) {
      rates[quality][garment] = Math.round((baseRates[garment] || 500) * (multipliers[quality] || 1));
    }
  }
  return rates;
};

export const buildDefaultWorkerIncomeRates = () => {
  const split = {
    SHOWROOM: 10,
    MEASUREMENT: 10,
    CUTTING: 10,
    SEWING: 10,
    FINISHING: 10,
    PRESS: 10,
    DELIVERY: 10,
    COMPLETED: 10
  };
  const result = {};
  for (const quality of DEFAULT_CLOTH_QUALITIES) {
    result[quality] = { ...split };
  }
  return result;
};

export const buildDefaultMatrixLevels = () => {
  const targets = [
    5000, 10000, 20000, 40000, 75000,
    125000, 200000, 300000, 450000, 600000,
    800000, 1000000, 1300000, 1600000, 2000000,
    2500000, 3000000, 3600000, 4200000, 5000000
  ];
  return targets.map((targetAmount, idx) => ({
    level: idx + 1,
    targetAmount,
    payoutPct: 5
  }));
};

export const DEFAULT_INVESTMENT_PLANS = [
  { id: 'plan-1', name: 'Starter Pool Plan', amount: 10000, returnMultiplier: 3, poolSharePct: 1 },
  { id: 'plan-2', name: 'Silver Tailoring Pool', amount: 25000, returnMultiplier: 3, poolSharePct: 1 },
  { id: 'plan-3', name: 'Gold Master Pool', amount: 50000, returnMultiplier: 3, poolSharePct: 1 },
  { id: 'plan-4', name: 'Platinum Atelier Pool', amount: 100000, returnMultiplier: 3, poolSharePct: 1 },
  { id: 'plan-5', name: 'Diamond Sovereign Pool', amount: 2500000, returnMultiplier: 3, poolSharePct: 1 }
];

const systemSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'core_v6', unique: true },
  garmentTypes: { type: [String], default: DEFAULT_GARMENT_TYPES },
  clothQualities: { type: [String], default: DEFAULT_CLOTH_QUALITIES },
  stitchingRates: { type: mongoose.Schema.Types.Mixed, default: buildDefaultStitchingRates },
  workerIncomeRates: { type: mongoose.Schema.Types.Mixed, default: buildDefaultWorkerIncomeRates },
  deductions: {
    worker: {
      matrixFundPct: { type: Number, default: 5 },
      uplinePct: { type: Number, default: 10 },
      downlinePct: { type: Number, default: 3 },
      magicPoolPct: { type: Number, default: 2 }
    },
    matrixCredit: {
      uplinePct: { type: Number, default: 10 },
      downlinePct: { type: Number, default: 10 },
      magicPct: { type: Number, default: 10 },
      workPct: { type: Number, default: 10 },
      growthFundPct: { type: Number, default: 15 }
    }
  },
  uplineLevels: { type: [Number], default: [25, 15, 10, 10, 10, 10, 5, 5, 5, 5] },
  downlineLevels: { type: [Number], default: [25, 15, 10, 10, 10, 10, 5, 5, 5, 5] },
  magicLevels: { type: [Number], default: [25, 15, 10, 10, 10, 10, 5, 5, 5, 5] },
  matrixLevels: {
    type: [{ level: Number, targetAmount: Number, payoutPct: Number }],
    default: buildDefaultMatrixLevels
  },
  investmentReturnMultiplier: { type: Number, default: 3 },
  investmentPoolSharePct: { type: Number, default: 1 },
  investmentPlans: { type: mongoose.Schema.Types.Mixed, default: DEFAULT_INVESTMENT_PLANS },
  materialCosts: {
    type: mongoose.Schema.Types.Mixed,
    default: () => Object.fromEntries(DEFAULT_GARMENT_TYPES.map((g) => [g, 10]))
  },
  liveMatrixFund: { type: Number, default: 0 },
  companyBank: {
    bankName: { type: String, default: 'HDFC Bank' },
    accountTitle: { type: String, default: "Lord's Bespoke Official" },
    accountNumber: { type: String, default: '50200012345678' },
    ifsc: { type: String, default: 'HDFC0001234' },
    upiId: { type: String, default: 'lordsbespoke@hdfcbank' }
  }
}, { timestamps: true });

export default mongoose.model('SystemSettings', systemSettingsSchema);
