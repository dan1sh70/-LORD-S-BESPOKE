import Investment from '../../models/Investment.js';
import { getOrCreateSettings } from '../../services/settingsService.js';
import { processTransaction } from '../../services/walletService.js';
import { createNotification } from '../../services/settlementService.js';

export const getInvestments = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const myInvestments = await Investment.find({ userId: req.user._id }).sort('-createdAt');
    res.json({
      success: true,
      data: {
        plans: settings.investmentPlans || [],
        returnMultiplier: settings.investmentReturnMultiplier || 3,
        poolSharePct: settings.investmentPoolSharePct || 1,
        myInvestments
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error loading investments', error: error.message });
  }
};

export const subscribeInvestment = async (req, res) => {
  try {
    const { planId } = req.body;
    const settings = await getOrCreateSettings();
    const plan = (settings.investmentPlans || []).find((p) => p.id === planId);
    if (!plan) {
      return res.status(404).json({ success: false, message: 'Investment plan not found' });
    }

    await processTransaction({
      userId: req.user._id,
      type: 'DEBIT',
      category: 'Investment',
      bucket: 'mainWallet',
      amount: plan.amount,
      reason: `Subscribed to ${plan.name}`
    });

    const investment = await Investment.create({
      userId: req.user._id,
      planId: plan.id,
      planName: plan.name,
      amount: plan.amount,
      returnTarget: plan.amount * (plan.returnMultiplier || settings.investmentReturnMultiplier || 3),
      poolProfitSharePct: plan.poolSharePct || settings.investmentPoolSharePct || 1,
      status: 'ACTIVE'
    });

    await createNotification({
      recipientId: req.user._id,
      type: 'INVESTMENT',
      message: `Activated ${plan.name} (₹${plan.amount.toLocaleString()})`
    });

    res.status(201).json({ success: true, message: 'Investment activated', data: investment });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const distributePoolProfit = async (req, res) => {
  try {
    const activeInvestments = await Investment.find({ status: 'ACTIVE' });
    let distributedCount = 0;
    let totalPaid = 0;

    for (const inv of activeInvestments) {
      const remaining = Math.max(0, inv.returnTarget - (inv.earnedAmount || 0));
      if (remaining <= 0) {
        inv.status = 'COMPLETED';
        await inv.save();
        continue;
      }

      const rawPayout = Math.max(1, Math.round((inv.amount * (inv.poolProfitSharePct || 1)) / 100));
      const payout = Math.min(remaining, rawPayout);

      await processTransaction({
        userId: inv.userId,
        type: 'CREDIT',
        category: 'Investment Return',
        bucket: 'infinityGrowthFund',
        amount: payout,
        reason: `Pool profit share for ${inv.planName}`
      });

      inv.earnedAmount = (inv.earnedAmount || 0) + payout;
      inv.lastPayoutAt = new Date();
      if (inv.earnedAmount >= inv.returnTarget) {
        inv.status = 'COMPLETED';
      }
      await inv.save();

      await createNotification({
        recipientId: inv.userId,
        type: 'INVESTMENT_RETURN',
        message: `₹${payout.toLocaleString()} credited to Infinity Growth Fund from ${inv.planName}`
      });

      distributedCount += 1;
      totalPaid += payout;
    }

    res.json({
      success: true,
      message: `Distributed ₹${totalPaid.toLocaleString()} across ${distributedCount} active investments`,
      data: { distributedCount, totalPaid }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to distribute pool profit', error: error.message });
  }
};
