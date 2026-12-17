import bcrypt from 'bcryptjs';
import User from '../../models/User.js';
import Wallet from '../../models/Wallet.js';
import Withdrawal from '../../models/Withdrawal.js';
import AddMoneyRequest from '../../models/AddMoneyRequest.js';
import { getOrCreateWallet, processTransaction } from '../../services/walletService.js';
import { createNotification } from '../../services/settlementService.js';

export const getMyWallet = async (req, res) => {
  try {
    const wallet = await getOrCreateWallet(req.user._id);
    const [withdrawals, addMoneyRequests] = await Promise.all([
      Withdrawal.find({ userId: req.user._id }).sort('-createdAt').limit(20),
      AddMoneyRequest.find({ userId: req.user._id }).sort('-createdAt').limit(20)
    ]);

    res.json({
      success: true,
      data: {
        ...wallet.toObject(),
        withdrawals,
        addMoneyRequests
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching wallet', error: error.message });
  }
};

export const transferIdToId = async (req, res) => {
  try {
    const { recipientIdentifier, walletType = 'mainWallet', amount, transactionPassword } = req.body;
    const numericAmount = Number(amount);

    if (!recipientIdentifier || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Valid recipient and positive amount required' });
    }

    const sender = await User.findById(req.user._id);
    if (sender.transactionPasswordHash) {
      if (!transactionPassword || !(await bcrypt.compare(transactionPassword, sender.transactionPasswordHash))) {
        return res.status(403).json({ success: false, message: 'Invalid transaction password (T-PIN)' });
      }
    }

    const idTrimmed = recipientIdentifier.trim();
    const orClauses = [{ userCode: idTrimmed }, { mobile: idTrimmed }, { referralCode: idTrimmed }];
    if (/^[0-9a-fA-F]{24}$/.test(idTrimmed)) {
      orClauses.push({ _id: idTrimmed });
    }

    const recipient = await User.findOne({ $or: orClauses });
    if (!recipient) {
      return res.status(404).json({ success: false, message: 'Recipient user not found' });
    }
    if (String(recipient._id) === String(sender._id)) {
      return res.status(400).json({ success: false, message: 'Cannot transfer to yourself' });
    }

    const bucketMap = {
      'Main Wallet': 'mainWallet',
      'Income Wallet': 'uplineWallet',
      'Bonus Wallet': 'performanceWallet',
      mainWallet: 'mainWallet',
      uplineWallet: 'uplineWallet',
      performanceWallet: 'performanceWallet',
      stitchingWallet: 'stitchingWallet'
    };
    const sourceBucket = bucketMap[walletType] || 'mainWallet';

    const updatedSenderWallet = await processTransaction({
      userId: sender._id,
      type: 'DEBIT',
      category: 'Wallet Transfer',
      bucket: sourceBucket,
      amount: numericAmount,
      reason: `ID-to-ID Transfer to ${recipient.name} (${recipient.userCode || recipient.mobile})`,
      relatedUserId: recipient._id
    });

    await processTransaction({
      userId: recipient._id,
      type: 'CREDIT',
      category: 'Wallet Transfer',
      bucket: 'mainWallet',
      amount: numericAmount,
      reason: `Received ID-to-ID Transfer from ${sender.name} (${sender.userCode || sender.mobile})`,
      relatedUserId: sender._id
    });

    await createNotification({
      recipientId: recipient._id,
      type: 'WALLET_CREDIT',
      message: `Received ₹${numericAmount} from ${sender.name}`
    });

    res.json({ success: true, message: `₹${numericAmount} sent to ${recipient.name}`, data: updatedSenderWallet });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const transferWalletToWallet = async (req, res) => {
  try {
    const { sourceBucket, targetBucket = 'mainWallet', amount } = req.body;
    const numericAmount = Number(amount);

    if (!sourceBucket || !targetBucket || sourceBucket === targetBucket) {
      return res.status(400).json({ success: false, message: 'Source and target wallets must be different' });
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be positive' });
    }

    await processTransaction({
      userId: req.user._id,
      type: 'DEBIT',
      category: 'Wallet Transfer',
      bucket: sourceBucket,
      amount: numericAmount,
      reason: `Internal transfer to ${targetBucket}`
    });

    const updated = await processTransaction({
      userId: req.user._id,
      type: 'CREDIT',
      category: 'Wallet Transfer',
      bucket: targetBucket,
      amount: numericAmount,
      reason: `Internal transfer from ${sourceBucket}`
    });

    res.json({ success: true, message: 'Wallet transfer completed', data: updated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const requestAddMoney = async (req, res) => {
  try {
    const { amount, utrNumber, paymentMethod = 'UPI' } = req.body;
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be positive' });
    }
    if (!utrNumber || String(utrNumber).trim().length < 6) {
      return res.status(400).json({ success: false, message: 'Valid UTR / Transaction ID is required' });
    }

    const request = await AddMoneyRequest.create({
      userId: req.user._id,
      amount: numericAmount,
      utrNumber: String(utrNumber).trim(),
      paymentMethod
    });

    res.status(201).json({ success: true, message: 'Add money request submitted for admin verification', data: request });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to submit add money request', error: error.message });
  }
};

export const requestWithdrawal = async (req, res) => {
  try {
    const { amount, bucket } = req.body;
    const numericAmount = Number(amount);
    const targetBucket = bucket || 'mainWallet';

    if (!Number.isFinite(numericAmount) || numericAmount < 500) {
      return res.status(400).json({ success: false, message: 'Minimum withdrawal amount is ₹500' });
    }

    const user = await User.findById(req.user._id);
    if (user.permissions?.withdrawalAccess === false) {
      return res.status(403).json({ success: false, message: 'Withdrawal access is disabled for your account' });
    }
    if (!user.bankDetails?.accountNumber && !user.bankDetails?.upiId) {
      return res.status(400).json({ success: false, message: 'Please save your Bank Account or UPI ID in Digital ID & Profile first' });
    }

    await processTransaction({
      userId: req.user._id,
      type: 'DEBIT',
      category: 'Withdrawal',
      bucket: targetBucket,
      amount: numericAmount,
      reason: 'Withdrawal Requested (Pending)'
    });

    const withdrawal = await Withdrawal.create({
      userId: req.user._id,
      amount: numericAmount,
      bucket: targetBucket,
      status: 'PENDING'
    });

    res.json({ success: true, message: 'Withdrawal requested successfully', data: withdrawal });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const getPendingWithdrawals = async (req, res) => {
  try {
    const withdrawals = await Withdrawal.find({ status: 'PENDING' }).populate('userId', 'name mobile userCode role').sort('createdAt');
    res.json({ success: true, count: withdrawals.length, data: withdrawals });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching withdrawals', error: error.message });
  }
};

export const processWithdrawalAdmin = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status. Must be APPROVED or REJECTED.' });
    }

    const withdrawal = await Withdrawal.findById(req.params.id);
    if (!withdrawal || withdrawal.status !== 'PENDING') {
      return res.status(404).json({ success: false, message: 'Pending withdrawal not found' });
    }

    withdrawal.status = status;
    withdrawal.processedAt = new Date();
    withdrawal.processedBy = req.user._id;

    if (status === 'REJECTED') {
      withdrawal.rejectionReason = rejectionReason;
      await processTransaction({
        userId: withdrawal.userId,
        type: 'CREDIT',
        category: 'Withdrawal',
        bucket: withdrawal.bucket,
        amount: withdrawal.amount,
        reason: `Withdrawal Rejected: ${rejectionReason || 'No reason provided'}`
      });
    }

    await withdrawal.save();
    await createNotification({
      recipientId: withdrawal.userId,
      type: 'WITHDRAWAL_UPDATE',
      message: `Your withdrawal of ₹${withdrawal.amount} was ${status}`
    });

    res.json({ success: true, message: `Withdrawal ${status}`, data: withdrawal });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error processing withdrawal', error: error.message });
  }
};

export const getAdminRequests = async (req, res) => {
  try {
    const [addMoneyRequests, withdrawals, kycUsers] = await Promise.all([
      AddMoneyRequest.find().populate('userId', 'userCode name mobile role').sort('-createdAt').limit(100),
      Withdrawal.find().populate('userId', 'userCode name mobile role bankDetails').sort('-createdAt').limit(100),
      User.find({ 'kyc.status': { $in: ['PENDING', 'APPROVED', 'REJECTED'] } })
        .select('userCode name mobile role kyc')
        .sort('-kyc.submittedAt')
        .limit(100)
    ]);

    res.json({
      success: true,
      data: { addMoneyRequests, withdrawals, kycUsers }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching admin requests', error: error.message });
  }
};

export const processAdminRequest = async (req, res) => {
  try {
    const { kind, id } = req.params;
    const { status, rejectionReason } = req.body;
    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be APPROVED or REJECTED' });
    }

    if (kind === 'withdrawal') {
      req.params.id = id;
      return processWithdrawalAdmin(req, res);
    }

    if (kind === 'add-money') {
      const request = await AddMoneyRequest.findById(id);
      if (!request || request.status !== 'PENDING') {
        return res.status(404).json({ success: false, message: 'Pending add money request not found' });
      }
      request.status = status;
      request.processedAt = new Date();
      request.processedBy = req.user._id;
      if (status === 'REJECTED') {
        request.rejectionReason = rejectionReason;
      } else {
        await processTransaction({
          userId: request.userId,
          type: 'CREDIT',
          category: 'Add Funds',
          bucket: 'mainWallet',
          amount: request.amount,
          reason: `Add Funds Approved (UTR: ${request.utrNumber})`
        });
      }
      await request.save();
      await createNotification({
        recipientId: request.userId,
        type: 'ADD_MONEY_UPDATE',
        message: `Add money request of ₹${request.amount} was ${status}`
      });
      return res.json({ success: true, message: `Add money request ${status}`, data: request });
    }

    if (kind === 'kyc') {
      const user = await User.findById(id);
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });
      user.kyc.status = status;
      user.kyc.reviewedAt = new Date();
      user.kyc.reviewedBy = req.user._id;
      user.kyc.rejectionReason = status === 'REJECTED' ? (rejectionReason || 'Verification failed') : '';
      await user.save();
      await createNotification({
        recipientId: user._id,
        type: 'KYC_UPDATE',
        message: `Your KYC verification was ${status}`
      });
      return res.json({ success: true, message: `KYC ${status}`, data: user.kyc });
    }

    res.status(400).json({ success: false, message: 'Unknown request kind' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error processing request', error: error.message });
  }
};

export const getAdminWalletOverview = async (req, res) => {
  try {
    const wallets = await Wallet.find().populate('userId', 'userCode name mobile role designation');
    const summary = wallets.reduce(
      (acc, w) => {
        acc.totalMainWallet += w.mainWallet || 0;
        acc.totalStitchingWallet += w.stitchingWallet || 0;
        acc.totalUplineWallet += w.uplineWallet || 0;
        acc.totalDownlineWallet += w.downlineWallet || 0;
        acc.totalMagicIncome += w.magicIncome || 0;
        acc.totalMatrixIncome += w.matrixIncome || 0;
        acc.totalGrowthFund += w.infinityGrowthFund || 0;
        acc.totalLifetime += w.totalLifetimeIncome || 0;
        return acc;
      },
      {
        totalMainWallet: 0,
        totalStitchingWallet: 0,
        totalUplineWallet: 0,
        totalDownlineWallet: 0,
        totalMagicIncome: 0,
        totalMatrixIncome: 0,
        totalGrowthFund: 0,
        totalLifetime: 0
      }
    );

    const adminWallets = wallets.filter((w) => w.userId?.role === 'ADMIN');
    res.json({ success: true, data: { summary, wallets, adminWallets } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error loading admin wallet overview', error: error.message });
  }
};

export const adminAdjustWallet = async (req, res) => {
  try {
    const { userId, type = 'CREDIT', bucket = 'mainWallet', amount, reason } = req.body;
    if (!userId || !amount) {
      return res.status(400).json({ success: false, message: 'userId and amount are required' });
    }
    const updated = await processTransaction({
      userId,
      type,
      category: type === 'CREDIT' ? 'Add Funds' : 'Withdrawal',
      bucket,
      amount: Number(amount),
      reason: reason || `Admin ${type.toLowerCase()} adjustment`
    });
    res.json({ success: true, message: 'Wallet adjusted', data: updated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
