import User from '../models/User.js';
import Customer from '../models/Customer.js';
import Notification from '../models/Notification.js';
import Order from '../models/Order.js';
import MatrixEntry from '../models/MatrixEntry.js';
import { processTransaction } from './walletService.js';
import { getOrCreateSettings } from './settingsService.js';

export const createNotification = async ({ recipientId, type, message, orderId = null }) => {
  if (!recipientId) return null;
  return Notification.create({ recipientId, type, message, orderId });
};

/**
 * Settles order earnings across participating stage workers, upline referral tree,
 * matrix fund, and customer stats once when an order completes.
 */
export const settleCompletedOrder = async (orderId) => {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, settled: false },
    { $set: { settled: true, paymentStatus: 'PAID' } },
    { returnDocument: 'after' }
  );

  if (!order || !order.price || order.price <= 0) {
    return null;
  }

  const settings = await getOrCreateSettings();
  const primaryQuality = order.items?.[0]?.clothQuality || 'Normal';
  const primaryGarment = order.items?.[0]?.itemType || order.garmentType || 'Shirt';

  const materialPct = Number(settings.materialCosts?.[primaryQuality] ?? settings.materialCosts?.[primaryGarment] ?? 10);
  const netOrderBase = Math.max(0, order.price * (1 - materialPct / 100));

  const stageSplit = settings.workerIncomeRates?.[primaryQuality] || {
    SHOWROOM: 10,
    MEASUREMENT: 10,
    CUTTING: 10,
    SEWING: 10,
    FINISHING: 10,
    PRESS: 10,
    DELIVERY: 10,
    COMPLETED: 10
  };

  const workerDeduction = settings.deductions?.worker || {
    matrixFundPct: 5,
    uplinePct: 10,
    downlinePct: 3,
    magicPoolPct: 2
  };
  const totalDeductionPct =
    (workerDeduction.matrixFundPct || 0) +
    (workerDeduction.uplinePct || 0) +
    (workerDeduction.downlinePct || 0) +
    (workerDeduction.magicPoolPct || 0);

  const stageRecipients = [
    { userId: order.shopId, pct: (stageSplit.SHOWROOM || 10) + (stageSplit.COMPLETED || 10), label: 'Showroom Booking & Handover' },
    { userId: order.masterId, pct: (stageSplit.MEASUREMENT || 10) + (stageSplit.CUTTING || 10), label: 'Measurement & Cutting' },
    { userId: order.tailorId, pct: stageSplit.SEWING || 10, label: 'Tailor Sewing' },
    { userId: order.finisherId, pct: stageSplit.FINISHING || 10, label: 'Finishing' },
    { userId: order.pressId, pct: stageSplit.PRESS || 10, label: 'Press & Ironing' },
    { userId: order.returnDeliveryBoyId || order.pickupDeliveryBoyId, pct: stageSplit.DELIVERY || 10, label: 'Logistics Delivery' }
  ];

  for (const entry of stageRecipients) {
    if (!entry.userId || entry.pct <= 0) continue;
    const worker = await User.findById(entry.userId);
    if (!worker || worker.permissions?.blocked || worker.permissions?.incomeGeneration === false) continue;

    const grossShare = Math.round((netOrderBase * entry.pct) / 100);
    const netShare = Math.max(0, Math.round(grossShare * (1 - totalDeductionPct / 100)));
    if (netShare <= 0) continue;

    await processTransaction({
      userId: worker._id,
      type: 'CREDIT',
      category: 'Direct Work',
      bucket: 'stitchingWallet',
      amount: netShare,
      reason: `${entry.label} payout for ${order.orderNumber}`,
      orderId: order._id
    });

    await processTransaction({
      userId: worker._id,
      type: 'CREDIT',
      category: 'Direct Work',
      bucket: 'todaysWallet',
      amount: netShare,
      reason: `Today's work credit for ${order.orderNumber}`,
      orderId: order._id
    });

    await createNotification({
      recipientId: worker._id,
      type: 'WALLET_CREDIT',
      message: `₹${netShare} credited to your Stitching Wallet for order ${order.orderNumber}`,
      orderId: order._id
    });
  }

  // Distribute Upline Commission up to 10 levels from Shop creator
  const uplinePool = Math.round((netOrderBase * (workerDeduction.uplinePct || 10)) / 100);
  if (uplinePool > 0) {
    let currentUser = await User.findById(order.shopId);
    const levels = settings.uplineLevels || [25, 15, 10, 10, 10, 10, 5, 5, 5, 5];
    for (let i = 0; i < levels.length && currentUser?.uplineId; i++) {
      const upline = await User.findById(currentUser.uplineId);
      if (!upline) break;
      if (!upline.permissions?.blocked && upline.permissions?.incomeGeneration !== false) {
        const levelAmount = Math.round((uplinePool * levels[i]) / 100);
        if (levelAmount > 0) {
          await processTransaction({
            userId: upline._id,
            type: 'CREDIT',
            category: 'Upline Income',
            bucket: 'uplineWallet',
            amount: levelAmount,
            reason: `Level ${i + 1} upline bonus from ${order.orderNumber}`,
            orderId: order._id,
            relatedUserId: order.shopId
          });
        }
      }
      currentUser = upline;
    }
  }

  // Feed Global Matrix Fund and reward head of matrix queue when threshold met
  const matrixContribution = Math.round((netOrderBase * (workerDeduction.matrixFundPct || 5)) / 100);
  if (matrixContribution > 0) {
    settings.liveMatrixFund = (settings.liveMatrixFund || 0) + matrixContribution;
    const headEntry = await MatrixEntry.findOne().sort('queuePosition');
    if (headEntry && settings.liveMatrixFund >= 500) {
      const payout = Math.min(settings.liveMatrixFund, 500);
      settings.liveMatrixFund -= payout;
      headEntry.totalReceived += payout;
      await headEntry.save();
      await processTransaction({
        userId: headEntry.userId,
        type: 'CREDIT',
        category: 'Global Matrix',
        bucket: 'matrixIncome',
        amount: payout,
        reason: `Global Matrix auto-pool payout from ${order.orderNumber}`,
        orderId: order._id
      });
    }
    await settings.save();
  }

  // Update Customer totals
  await Customer.findByIdAndUpdate(order.customerId, {
    $inc: { totalOrders: 1, totalBusiness: order.price }
  });

  return order;
};
