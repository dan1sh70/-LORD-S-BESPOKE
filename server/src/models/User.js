import mongoose from 'mongoose';

export const SYSTEM_ROLES = [
  'ADMIN',
  'SHOWROOM',
  'MASTER_CUTTER',
  'TAILOR',
  'FINISHER',
  'PRESS',
  'DELIVERY'
];

const userSchema = new mongoose.Schema({
  userCode: { type: String, unique: true, sparse: true },
  name: { type: String, required: true, trim: true },
  mobile: { type: String, required: true, unique: true, trim: true },
  email: { type: String, trim: true },
  passwordHash: { type: String, required: true },
  transactionPasswordHash: { type: String },

  role: {
    type: String,
    enum: SYSTEM_ROLES,
    required: true
  },
  designation: { type: String, default: '' },
  isSuperAdmin: { type: Boolean, default: false },
  quickLoginGroup: {
    type: String,
    enum: ['ADMIN', 'SHOWROOM', 'MASTER', 'TAILOR', null],
    default: null
  },

  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  permissions: {
    blocked: { type: Boolean, default: false },
    withdrawalAccess: { type: Boolean, default: true },
    incomeGeneration: { type: Boolean, default: true }
  },

  profile: {
    photo: String,
    address: String,
    city: String,
    state: String,
    pin: String,
    gstNumber: String,
    vehicleType: String,
    vehicleNumber: String,
    licenseNumber: String,
    experience: String,
    specialization: [String],
    workshopName: String
  },

  bankDetails: {
    bankName: { type: String, default: '' },
    accountHolderName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    ifscCode: { type: String, default: '' },
    upiId: { type: String, default: '' }
  },

  kyc: {
    panNumber: { type: String, default: '' },
    aadharNumber: { type: String, default: '' },
    status: {
      type: String,
      enum: ['NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED'],
      default: 'NOT_SUBMITTED'
    },
    submittedAt: Date,
    reviewedAt: Date,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: String
  },

  referralCode: { type: String, unique: true, sparse: true },
  uplineId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  walletId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wallet' }
}, { timestamps: true });

// Prevent deletion if the user has a downline in the referral tree
userSchema.pre(['deleteOne', 'findOneAndDelete', 'remove'], { document: true, query: true }, async function (next) {
  const userId = this._id || this.getQuery()._id;
  if (!userId) return next();

  const User = mongoose.model('User');
  const hasDownline = await User.exists({ uplineId: userId });

  if (hasDownline) {
    const error = new Error('Cannot delete user: This user is an upline for other associates in the referral tree. Suspend them instead.');
    error.status = 400;
    return next(error);
  }

  next();
});

export default mongoose.model('User', userSchema);
