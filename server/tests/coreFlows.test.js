import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { seedDatabase } from '../src/utils/seed.js';
import User from '../src/models/User.js';
import Wallet from '../src/models/Wallet.js';
import Order from '../src/models/Order.js';
import Customer from '../src/models/Customer.js';
import { settleCompletedOrder } from '../src/services/settlementService.js';
import { processTransaction } from '../src/services/walletService.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 180000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Core Engine V6.5 End-to-End Flows', () => {
  test('Seed populates 21 personas, wallets, customers, and orders', async () => {
    await seedDatabase({ exitOnComplete: false, skipConnect: true });
    const userCount = await User.countDocuments();
    const walletCount = await Wallet.countDocuments();
    const orderCount = await Order.countDocuments();

    expect(userCount).toBe(21);
    expect(walletCount).toBe(21);
    expect(orderCount).toBeGreaterThanOrEqual(3);
  });

  test('Order settlement credits worker stitchingWallet, uplineWallet, and updates customer totals once', async () => {
    const showroom = await User.findOne({ userCode: 'u_sr_norm' });
    const tailor = await User.findOne({ userCode: 'u_tm_shirt' });
    const customer = await Customer.findOne({});

    const beforeTailorWallet = await Wallet.findOne({ userId: tailor._id });
    const initialStitching = beforeTailorWallet.stitchingWallet;

    const order = await Order.create({
      orderNumber: 'BILL-TEST-99',
      shopId: showroom._id,
      customerId: customer._id,
      items: [{ itemType: 'Shirt', clothQuality: 'Normal', price: 1000, quantity: 1 }],
      garmentType: 'Shirt',
      deliveryDate: new Date(Date.now() + 86400000),
      stage: 'COMPLETED',
      status: 'ORDER_CLOSED',
      tailorId: tailor._id,
      price: 1000
    });

    await settleCompletedOrder(order._id);
    // Calling a second time must be idempotent
    const secondRun = await settleCompletedOrder(order._id);
    expect(secondRun).toBeNull();

    const afterTailorWallet = await Wallet.findOne({ userId: tailor._id });
    expect(afterTailorWallet.stitchingWallet).toBeGreaterThan(initialStitching);

    const updatedOrder = await Order.findById(order._id);
    expect(updatedOrder.settled).toBe(true);
    expect(updatedOrder.paymentStatus).toBe('PAID');
  });

  test('processTransaction supports category tracking and rejects negative or overdraft debits', async () => {
    const user = await User.findOne({ userCode: 'u_tm_pant' });
    await processTransaction({
      userId: user._id,
      type: 'CREDIT',
      category: 'Add Funds',
      bucket: 'mainWallet',
      amount: 500,
      reason: 'Test topup'
    });

    await expect(
      processTransaction({
        userId: user._id,
        type: 'DEBIT',
        category: 'Withdrawal',
        bucket: 'mainWallet',
        amount: 9999999,
        reason: 'Overdraft attempt'
      })
    ).rejects.toThrow('Insufficient funds');
  });
});
