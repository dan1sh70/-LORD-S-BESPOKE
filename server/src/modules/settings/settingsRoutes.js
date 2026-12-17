import express from 'express';
import {
  getSettings,
  updateSettings,
  addGarmentType,
  factoryReset
} from './settingsController.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireSuperAdmin } from '../../middleware/rbac.js';

const router = express.Router();

router.use(requireAuth);

router.get('/', getSettings);
router.post('/garment-types', addGarmentType);
router.patch('/', requireSuperAdmin, updateSettings);
router.post('/factory-reset', requireSuperAdmin, factoryReset);

export default router;
