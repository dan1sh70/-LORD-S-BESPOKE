import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './modules/auth/authRoutes.js';
import userRoutes from './modules/users/userRoutes.js';
import customerRoutes from './modules/customers/customerRoutes.js';
import orderRoutes from './modules/orders/orderRoutes.js';
import walletRoutes from './modules/wallet/walletRoutes.js';
import priceMasterRoutes from './modules/priceMaster/priceMasterRoutes.js';
import referralRoutes from './modules/referral/referralRoutes.js';
import reportsRoutes from './modules/reports/reportsRoutes.js';
import notificationRoutes from './modules/notifications/notificationRoutes.js';
import ticketRoutes from './modules/helpdesk/ticketRoutes.js';
import investmentRoutes from './modules/investments/investmentRoutes.js';
import settingsRoutes from './modules/settings/settingsRoutes.js';
import inventoryRoutes from './modules/inventory/inventoryRoutes.js';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false
});

app.get('/api/health', (req, res) => res.json({ status: 'OK', version: '6.5.0' }));
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/price-master', priceMasterRoutes);
app.use('/api/referral', referralRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/investments', investmentRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/inventory', inventoryRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((val) => val.message);
    return res.status(400).json({ success: false, message: 'Validation Error', errors: messages });
  }
  if (err.code === 11000) {
    return res.status(400).json({ success: false, message: 'Duplicate field value entered' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Resource not found or invalid ID format' });
  }
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

export default app;
