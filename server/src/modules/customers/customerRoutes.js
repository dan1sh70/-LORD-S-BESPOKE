import express from 'express';
import { getCustomers, upsertCustomer, updateCustomer } from './customerController.js';
import { requireAuth } from '../../middleware/auth.js';

const router = express.Router();

router.use(requireAuth);

router.route('/')
  .get(getCustomers)
  .post(upsertCustomer);

router.patch('/:id', updateCustomer);

export default router;
