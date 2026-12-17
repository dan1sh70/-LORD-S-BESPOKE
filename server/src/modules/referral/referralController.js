import User from '../../models/User.js';
import Wallet from '../../models/Wallet.js';
import MatrixEntry from '../../models/MatrixEntry.js';
import { getOrCreateSettings, ensureMatrixEntry } from '../../services/settingsService.js';

const buildDownline = async (uplineId, currentLevel, maxLevel, flatList) => {
  if (currentLevel > maxLevel) return [];

  const children = await User.find({ uplineId }).select('_id userCode name role designation mobile createdAt');
  const childIds = children.map((c) => c._id);
  const wallets = await Wallet.find({ userId: { $in: childIds } }).select('userId totalLifetimeIncome');
  const walletMap = Object.fromEntries(wallets.map((w) => [String(w.userId), w.totalLifetimeIncome || 0]));

  const tree = [];
  for (const child of children) {
    const earnings = walletMap[String(child._id)] || 0;
    flatList.push({
      _id: child._id,
      userCode: child.userCode || String(child._id).slice(-6),
      name: child.name,
      role: child.role,
      designation: child.designation || child.role,
      level: currentLevel,
      earnings
    });
    const downline = await buildDownline(child._id, currentLevel + 1, maxLevel, flatList);
    tree.push({
      ...child.toObject(),
      level: currentLevel,
      earnings,
      downline
    });
  }

  return tree;
};

export const getMyTree = async (req, res) => {
  try {
    const flatList = [];
    const tree = await buildDownline(req.user._id, 1, 10, flatList);
    const totalNetworkEarnings = flatList.reduce((sum, u) => sum + (u.earnings || 0), 0);

    res.json({
      success: true,
      data: tree,
      summary: {
        totalMembers: flatList.length,
        totalNetworkEarnings,
        flatMembers: flatList
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching referral tree', error: error.message });
  }
};

export const getMagicSummary = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const myEntry = await ensureMatrixEntry(req.user._id);
    const myWallet = await Wallet.findOne({ userId: req.user._id });

    const flatList = [];
    await buildDownline(req.user._id, 1, 10, flatList);

    const levelCounts = {};
    for (const member of flatList) {
      levelCounts[member.level] = (levelCounts[member.level] || 0) + 1;
    }

    const totalUsers = await User.countDocuments();
    const magicLevelsPct = settings.magicLevels || [25, 15, 10, 10, 10, 10, 5, 5, 5, 5];
    const downlineLevelsPct = settings.downlineLevels || [25, 15, 10, 10, 10, 10, 5, 5, 5, 5];

    const magicTeam = magicLevelsPct.map((pct, idx) => {
      const level = idx + 1;
      const target = Math.pow(2, level);
      const joined = Math.min(target, Math.max(levelCounts[level] || 0, level === 1 ? Math.min(2, totalUsers - 1) : 0));
      const status = joined >= target ? 'Complete' : joined > 0 ? 'Processing' : 'Pending';
      return {
        level,
        target,
        joined,
        incomePct: pct,
        todaysIncome: Math.round(((myWallet?.magicIncome || 0) * pct) / 100),
        status
      };
    });

    const downlineTeam = downlineLevelsPct.map((pct, idx) => {
      const level = idx + 1;
      const teamSize = levelCounts[level] || 0;
      return {
        level,
        teamSize,
        incomePct: pct,
        todaysIncome: Math.round(((myWallet?.downlineWallet || 0) * pct) / 100)
      };
    });

    const matrixLevels = (settings.matrixLevels || []).map((lvl) => {
      const received = myEntry.totalReceived >= lvl.targetAmount ? lvl.targetAmount : 0;
      const status = received > 0 ? 'Complete' : lvl.level === myEntry.currentLevel ? 'Next to Come' : 'Pending';
      return {
        level: lvl.level,
        targetAmount: lvl.targetAmount,
        payoutPct: lvl.payoutPct,
        incomeReceived: received,
        status
      };
    });

    const rawQueue = await MatrixEntry.find()
      .populate('userId', 'userCode name role designation')
      .sort('queuePosition')
      .limit(50);

    const matrixQueue = rawQueue.map((entry) => ({
      _id: entry._id,
      queuePosition: entry.queuePosition,
      currentLevel: entry.currentLevel,
      totalReceived: entry.totalReceived || 0,
      userCode: entry.userId?.userCode || 'N/A',
      userName: entry.userId?.name || 'Member',
      userRole: entry.userId?.role || 'TAILOR'
    }));

    res.json({
      success: true,
      data: {
        totals: {
          magicIncome: myWallet?.magicIncome || 0,
          downlineIncome: myWallet?.downlineWallet || 0,
          matrixIncome: myWallet?.matrixIncome || 0,
          liveMatrixFund: settings.liveMatrixFund || 0,
          queuePosition: myEntry.queuePosition
        },
        magicTeam,
        downlineTeam,
        globalMatrix: matrixLevels,
        matrixQueue
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error loading network summary', error: error.message });
  }
};
