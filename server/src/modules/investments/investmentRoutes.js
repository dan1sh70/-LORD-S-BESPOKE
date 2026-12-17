import express from 'express';
import { getInvestments, subscribeInvestment, distributePoolProfit } from './investmentController.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';

const router = express.Router();

router.use(requireAuth);
router.get('/', getInvestments);
router.post('/subscribe', subscribeInvestment);
router.post('/distribute-pool', requireRole(['ADMIN']), distributePoolProfit);

export default router;
