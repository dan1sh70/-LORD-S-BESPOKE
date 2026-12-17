import Order from '../../models/Order.js';
import User from '../../models/User.js';
import Ticket from '../../models/Ticket.js';
import Withdrawal from '../../models/Withdrawal.js';
import AddMoneyRequest from '../../models/AddMoneyRequest.js';

export const getOrderStats = async (req, res) => {
  try {
    const stats = await Order.aggregate([
      { $match: req.tenantFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalValue: { $sum: '$price' }
        }
      }
    ]);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching report', error: error.message });
  }
};

export const getRevenueReport = async (req, res) => {
  try {
    const revenue = await Order.aggregate([
      { $match: { stage: 'COMPLETED' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          dailyRevenue: { $sum: '$price' },
          ordersCompleted: { $sum: 1 }
        }
      },
      { $sort: { _id: -1 } },
      { $limit: 30 }
    ]);
    res.json({ success: true, data: revenue });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching revenue report', error: error.message });
  }
};

export const getDashboardOverview = async (req, res) => {
  try {
    const fifteenDaysAgo = new Date(Date.now() - 15 * 86400000);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const orders = await Order.find(req.tenantFilter).select('shopId stage status price createdAt updatedAt');
    const [activePartners, openTickets, pendingWithdrawals, pendingAddMoney, pendingKyc] = await Promise.all([
      User.countDocuments({ status: 'active' }),
      Ticket.countDocuments({ status: { $in: ['new', 'pending'] } }),
      Withdrawal.countDocuments({ status: 'PENDING' }),
      AddMoneyRequest.countDocuments({ status: 'PENDING' }),
      User.countDocuments({ 'kyc.status': 'PENDING' })
    ]);

    const recentOrders = orders.filter((o) => new Date(o.createdAt) >= fifteenDaysAgo);
    const orderCounters = {
      selfOrder: recentOrders.filter((o) => String(o.shopId) === String(req.user._id)).length,
      inboxOrder: recentOrders.filter((o) => ['BOOKING', 'MEASURE', 'CUTTING'].includes(o.stage)).length,
      saveOrder: recentOrders.filter((o) => ['SEWING', 'FINISHING', 'PRESS'].includes(o.stage)).length,
      handoverOrder: recentOrders.filter((o) => o.stage === 'DELIVERY').length,
      handoverCompleteOrder: recentOrders.filter((o) => o.stage === 'COMPLETED').length,
      todayCompleteOrder: orders.filter((o) => o.stage === 'COMPLETED' && new Date(o.updatedAt) >= startOfToday).length,
      totalCompleteOrder: orders.filter((o) => o.stage === 'COMPLETED').length
    };

    const totalRevenue = orders
      .filter((o) => o.stage === 'COMPLETED')
      .reduce((sum, o) => sum + (o.price || 0), 0);

    res.json({
      success: true,
      data: {
        orderCounters,
        totalRevenue,
        totalOrders: orders.length,
        activePartners,
        openTickets,
        pendingRequests: pendingWithdrawals + pendingAddMoney + pendingKyc
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching overview', error: error.message });
  }
};
