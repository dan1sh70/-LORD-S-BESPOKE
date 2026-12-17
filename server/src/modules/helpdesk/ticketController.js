import Ticket from '../../models/Ticket.js';
import { normalizeRole } from '../../middleware/rbac.js';

export const createTicket = async (req, res) => {
  try {
    const { subject, message } = req.body;
    if (!subject || !message) {
      return res.status(400).json({ success: false, message: 'Subject and message are required' });
    }
    const ticket = await Ticket.create({
      raisedBy: req.user._id,
      subject,
      thread: [{ author: req.user._id, message }]
    });
    const populated = await Ticket.findById(ticket._id).populate('raisedBy thread.author', 'name userCode role');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating ticket', error: error.message });
  }
};

export const getTickets = async (req, res) => {
  try {
    const query = normalizeRole(req.user.role) === 'ADMIN' ? {} : { raisedBy: req.user._id };
    const tickets = await Ticket.find(query)
      .populate('raisedBy thread.author', 'name userCode role')
      .sort('-createdAt');
    res.json({ success: true, data: tickets });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching tickets', error: error.message });
  }
};

export const replyTicket = async (req, res) => {
  try {
    const { message } = req.body;
    const isAdmin = normalizeRole(req.user.role) === 'ADMIN';
    const query = isAdmin ? { _id: req.params.id } : { _id: req.params.id, raisedBy: req.user._id };

    const ticket = await Ticket.findOneAndUpdate(
      query,
      { $push: { thread: { author: req.user._id, message } } },
      { returnDocument: 'after' }
    ).populate('raisedBy thread.author', 'name userCode role');

    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    res.json({ success: true, data: ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error replying to ticket', error: error.message });
  }
};

export const updateTicketStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['new', 'pending', 'resolved', 'closed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid ticket status' });
    }
    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { $set: { status, assignedTo: req.user._id } },
      { returnDocument: 'after' }
    ).populate('raisedBy thread.author', 'name userCode role');
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found' });
    res.json({ success: true, data: ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating ticket', error: error.message });
  }
};
