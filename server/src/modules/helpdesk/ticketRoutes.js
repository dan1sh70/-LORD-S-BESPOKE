import express from 'express';
import { createTicket, getTickets, replyTicket, updateTicketStatus } from './ticketController.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';

const router = express.Router();

router.use(requireAuth);

router.route('/')
  .post(createTicket)
  .get(getTickets);

router.post('/:id/reply', replyTicket);
router.patch('/:id/status', requireRole(['ADMIN']), updateTicketStatus);

export default router;
