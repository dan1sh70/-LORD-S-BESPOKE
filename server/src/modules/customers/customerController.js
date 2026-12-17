import Customer from '../../models/Customer.js';
import { normalizeRole } from '../../middleware/rbac.js';

export const getCustomers = async (req, res) => {
  try {
    const { q } = req.query;
    const role = normalizeRole(req.user.role);
    const filter = ['ADMIN', 'MASTER_CUTTER'].includes(role) ? {} : { shopId: req.user._id };

    if (q && q.trim()) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$or = [{ name: regex }, { mobile: regex }];
    }

    const customers = await Customer.find(filter).populate('shopId', 'name userCode').sort('-updatedAt').limit(100);
    res.json({ success: true, data: customers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching customers', error: error.message });
  }
};

export const upsertCustomer = async (req, res) => {
  try {
    const { name, mobile, address, measurements } = req.body;
    if (!name || !mobile) {
      return res.status(400).json({ success: false, message: 'Customer name and mobile are required' });
    }

    const customer = await Customer.findOneAndUpdate(
      { mobile: mobile.trim(), shopId: req.user._id },
      {
        $set: {
          name: name.trim(),
          address: address ?? '',
          ...(measurements ? { measurements } : {})
        }
      },
      { returnDocument: 'after', upsert: true }
    );

    res.status(201).json({ success: true, data: customer });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error saving customer', error: error.message });
  }
};

export const updateCustomer = async (req, res) => {
  try {
    const { name, mobile, address, measurements } = req.body;
    const role = normalizeRole(req.user.role);
    const query = ['ADMIN', 'MASTER_CUTTER'].includes(role)
      ? { _id: req.params.id }
      : { _id: req.params.id, shopId: req.user._id };

    const updateFields = {};
    if (name) updateFields.name = name.trim();
    if (mobile) updateFields.mobile = mobile.trim();
    if (address !== undefined) updateFields.address = address;
    if (measurements) updateFields.measurements = measurements;

    const customer = await Customer.findOneAndUpdate(
      query,
      { $set: updateFields },
      { returnDocument: 'after' }
    );

    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    res.json({ success: true, data: customer });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating customer', error: error.message });
  }
};
