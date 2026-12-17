import mongoose from 'mongoose';

const matrixEntrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  queuePosition: { type: Number, required: true },
  currentLevel: { type: Number, default: 1 },
  totalReceived: { type: Number, default: 0 },
  joinedAt: { type: Date, default: Date.now }
}, { timestamps: true });

matrixEntrySchema.index({ queuePosition: 1 });

export default mongoose.model('MatrixEntry', matrixEntrySchema);
