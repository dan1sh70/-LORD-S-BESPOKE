import express from 'express';
import {
  getMyWallet,
  transferIdToId,
  transferWalletToWallet,
  requestAddMoney,
  requestWithdrawal,
  getPendingWithdrawals,
  processWithdrawalAdmin,
  getAdminRequests,
  processAdminRequest,
  getAdminWalletOverview,
  adminAdjustWallet
} from './walletController.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';

const router = express.Router();

router.use(requireAuth);

router.get('/me', getMyWallet);
router.post('/transfer-id', transferIdToId);
router.post('/transfer-internal', transferWalletToWallet);
router.post('/add-money', requestAddMoney);
router.post('/withdraw', requestWithdrawal);

// Admin endpoints
router.get('/withdrawals', requireRole(['ADMIN']), getPendingWithdrawals);
router.patch('/withdrawals/:id', requireRole(['ADMIN']), processWithdrawalAdmin);
router.get('/requests', requireRole(['ADMIN']), getAdminRequests);
router.patch('/requests/:kind/:id', requireRole(['ADMIN']), processAdminRequest);
router.get('/admin-overview', requireRole(['ADMIN']), getAdminWalletOverview);
router.post('/admin-adjust', requireRole(['ADMIN']), adminAdjustWallet);

export default router;
