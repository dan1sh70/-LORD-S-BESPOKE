import express from 'express';
import { getMyTree, getMagicSummary } from './referralController.js';
import { requireAuth } from '../../middleware/auth.js';

const router = express.Router();

router.use(requireAuth);
router.get('/me/tree', getMyTree);
router.get('/magic-summary', getMagicSummary);

export default router;
