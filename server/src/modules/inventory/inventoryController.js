import InventoryItem from '../../models/InventoryItem.js';

export const getInventory = async (req, res) => {
  try {
    const { category, q } = req.query;
    const filter = {};
    if (category && category !== 'ALL') filter.category = category;
    if (q && q.trim()) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$or = [{ name: regex }, { sku: regex }, { supplier: regex }];
    }
    const items = await InventoryItem.find(filter).sort('name');
    res.json({ success: true, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error loading inventory', error: error.message });
  }
};

export const createInventoryItem = async (req, res) => {
  try {
    const { sku, name, category, clothQuality, quantity, unit, minStockAlert, costPerUnit, supplier } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Item name is required' });

    const finalSku = (sku || `INV-${Math.floor(1000 + Math.random() * 9000)}`).trim().toUpperCase();
    const qty = Math.max(0, Number(quantity || 0));

    const item = await InventoryItem.create({
      sku: finalSku,
      name: name.trim(),
      category: category || 'Fabric',
      clothQuality: clothQuality || 'Normal',
      quantity: qty,
      unit: unit || 'meters',
      minStockAlert: Number(minStockAlert ?? 10),
      costPerUnit: Number(costPerUnit || 0),
      supplier: supplier || '',
      logs: qty > 0 ? [{ type: 'IN', quantity: qty, note: 'Initial stock', updatedBy: req.user._id }] : []
    });

    res.status(201).json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating inventory item', error: error.message });
  }
};

export const adjustInventoryStock = async (req, res) => {
  try {
    const { type, quantity, note } = req.body;
    const qty = Number(quantity);
    if (!['IN', 'OUT'].includes(type) || !Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ success: false, message: 'Valid adjustment type (IN/OUT) and positive quantity required' });
    }

    const query = { _id: req.params.id };
    if (type === 'OUT') {
      query.quantity = { $gte: qty };
    }

    const updated = await InventoryItem.findOneAndUpdate(
      query,
      {
        $inc: { quantity: type === 'IN' ? qty : -qty },
        $push: {
          logs: {
            type,
            quantity: qty,
            note: note || (type === 'IN' ? 'Stock replenished' : 'Issued to production'),
            updatedBy: req.user._id,
            timestamp: new Date()
          }
        }
      },
      { returnDocument: 'after' }
    );

    if (!updated) {
      return res.status(400).json({ success: false, message: type === 'OUT' ? 'Insufficient stock quantity' : 'Item not found' });
    }

    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error adjusting inventory', error: error.message });
  }
};
