import Order from '../../models/Order.js';
import Customer from '../../models/Customer.js';
import Wallet from '../../models/Wallet.js';
import Withdrawal from '../../models/Withdrawal.js';
import AddMoneyRequest from '../../models/AddMoneyRequest.js';
import Investment from '../../models/Investment.js';
import MatrixEntry from '../../models/MatrixEntry.js';
import Notification from '../../models/Notification.js';
import Ticket from '../../models/Ticket.js';
import SystemSettings from '../../models/SystemSettings.js';
import InventoryItem from '../../models/InventoryItem.js';
import { getOrCreateSettings } from '../../services/settingsService.js';
import { seedDatabase } from '../../utils/seed.js';

export const getSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({ success: true, data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error loading settings', error: error.message });
  }
};

export const updateSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const updatableFields = [
      'garmentTypes',
      'clothQualities',
      'stitchingRates',
      'workerIncomeRates',
      'deductions',
      'uplineLevels',
      'downlineLevels',
      'magicLevels',
      'matrixLevels',
      'investmentReturnMultiplier',
      'investmentPoolSharePct',
      'investmentPlans',
      'materialCosts',
      'companyBank'
    ];

    for (const field of updatableFields) {
      if (req.body[field] !== undefined) {
        settings[field] = req.body[field];
        settings.markModified(field);
      }
    }

    await settings.save();
    res.json({ success: true, message: 'Settings saved successfully', data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating settings', error: error.message });
  }
};

export const addGarmentType = async (req, res) => {
  try {
    const { name, defaultRate = 500 } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Garment name is required' });
    }
    const cleanName = name.trim();
    const settings = await getOrCreateSettings();

    if (!settings.garmentTypes.includes(cleanName)) {
      settings.garmentTypes.push(cleanName);
      const updatedRates = { ...(settings.stitchingRates || {}) };
      for (const quality of settings.clothQualities) {
        updatedRates[quality] = { ...(updatedRates[quality] || {}), [cleanName]: Number(defaultRate) };
      }
      settings.stitchingRates = updatedRates;
      settings.materialCosts = { ...(settings.materialCosts || {}), [cleanName]: 10 };
      settings.markModified('stitchingRates');
      settings.markModified('materialCosts');
      await settings.save();
    }

    res.status(201).json({ success: true, data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to add garment type', error: error.message });
  }
};

export const factoryReset = async (req, res) => {
  try {
    await Promise.all([
      Order.deleteMany({}),
      Customer.deleteMany({}),
      Wallet.deleteMany({}),
      Withdrawal.deleteMany({}),
      AddMoneyRequest.deleteMany({}),
      Investment.deleteMany({}),
      MatrixEntry.deleteMany({}),
      Notification.deleteMany({}),
      Ticket.deleteMany({}),
      SystemSettings.deleteMany({}),
      InventoryItem.deleteMany({})
    ]);

    await seedDatabase({ exitOnComplete: false, skipConnect: true });
    res.json({ success: true, message: 'System reset to clean demo state' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Factory reset failed', error: error.message });
  }
};
