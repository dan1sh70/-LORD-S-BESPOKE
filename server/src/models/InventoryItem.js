import mongoose from 'mongoose';

const inventoryItemSchema = new mongoose.Schema({
  sku: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['Fabric', 'Trims', 'Lining', 'Buttons & Zippers', 'Packaging'],
    default: 'Fabric'
  },
  clothQuality: { type: String, default: 'Normal' },
  quantity: { type: Number, required: true, min: 0, default: 0 },
  unit: { type: String, enum: ['meters', 'pcs', 'rolls', 'sets'], default: 'meters' },
  minStockAlert: { type: Number, default: 10 },
  costPerUnit: { type: Number, default: 0, min: 0 },
  supplier: { type: String, default: '' },
  logs: [{
    type: { type: String, enum: ['IN', 'OUT'], required: true },
    quantity: { type: Number, required: true },
    note: String,
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

export default mongoose.model('InventoryItem', inventoryItemSchema);
