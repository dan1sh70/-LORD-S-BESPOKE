import express from 'express';
import { getInventory, createInventoryItem, adjustInventoryStock } from './inventoryController.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';

const router = express.Router();

router.use(requireAuth);

router.route('/')
  .get(getInventory)
  .post(requireRole(['ADMIN', 'SHOWROOM', 'MASTER_CUTTER']), createInventoryItem);

router.patch('/:id/adjust', requireRole(['ADMIN', 'SHOWROOM', 'MASTER_CUTTER']), adjustInventoryStock);

export default router;
