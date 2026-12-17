import express from 'express';
import {
  createOrder,
  createDemoOrder,
  getOrders,
  getOrderById,
  updateOrderStage,
  transitionOrder
} from './orderController.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';
import { scopeToTenant } from '../../middleware/tenantScope.js';

const router = express.Router();

router.use(requireAuth);
router.use(scopeToTenant);

router.post('/demo', requireRole(['ADMIN']), createDemoOrder);

router.route('/')
  .get(getOrders)
  .post(requireRole(['SHOWROOM', 'ADMIN', 'MASTER_CUTTER', 'TAILOR', 'FINISHER', 'PRESS', 'DELIVERY']), createOrder);

router.get('/:id', getOrderById);
router.patch('/:id/stage', updateOrderStage);
router.patch('/:id/transition', transitionOrder);

export default router;
