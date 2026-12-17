import express from 'express';
import {
  login,
  register,
  signup,
  quickLogin,
  getQuickAccounts,
  refreshToken
} from './authController.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';

const router = express.Router();

router.post('/login', login);
router.post('/signup', signup);
router.post('/quick-login', quickLogin);
router.get('/quick-accounts', getQuickAccounts);
router.post('/refresh', refreshToken);

router.post('/register', requireAuth, requireRole(['ADMIN']), register);

export default router;
