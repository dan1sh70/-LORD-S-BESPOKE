import express from 'express';
import {
  getMyProfile,
  updateMyProfile,
  listUsers,
  updateUserAdmin,
  lookupUser
} from './userController.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';

const router = express.Router();

router.use(requireAuth);

router.get('/me', getMyProfile);
router.patch('/me', updateMyProfile);
router.get('/lookup/:identifier', lookupUser);
router.get('/', listUsers);
router.patch('/:id', requireRole(['ADMIN']), updateUserAdmin);

export default router;
