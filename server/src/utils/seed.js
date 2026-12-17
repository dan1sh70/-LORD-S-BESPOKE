import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'url';
import User from '../models/User.js';
import Wallet from '../models/Wallet.js';
import Customer from '../models/Customer.js';
import Order from '../models/Order.js';
import MatrixEntry from '../models/MatrixEntry.js';
import Notification from '../models/Notification.js';
import InventoryItem from '../models/InventoryItem.js';
import { getOrCreateSettings } from '../services/settingsService.js';

const PERSONAS = [
  // ADMIN tab (3)
  { userCode: 'u1', name: 'Super Admin', mobile: '9999999999', role: 'ADMIN', designation: 'Super Admin', isSuperAdmin: true, quickLoginGroup: 'ADMIN' },
  { userCode: 'u_sys_h', name: 'System Handle', mobile: '9999999998', role: 'ADMIN', designation: 'System Handle', isSuperAdmin: false, quickLoginGroup: 'ADMIN', sponsorCode: 'u1' },
  { userCode: 'u_sys_m', name: 'System Maintenance', mobile: '9999999997', role: 'ADMIN', designation: 'System Maintenance', isSuperAdmin: false, quickLoginGroup: 'ADMIN', sponsorCode: 'u1' },

  // SHOWROOM tab (4)
  { userCode: 'u_sr_big', name: 'Big Showroom', mobile: '9000000001', role: 'SHOWROOM', designation: 'Big Showroom', quickLoginGroup: 'SHOWROOM', sponsorCode: 'u1', address: '123 Heritage Plaza, Jaipur' },
  { userCode: 'u_sr_norm', name: 'Normal Showroom', mobile: '9000000002', role: 'SHOWROOM', designation: 'Normal Showroom', quickLoginGroup: 'SHOWROOM', sponsorCode: 'u_sr_big', address: '45 Johari Bazar, Jaipur' },
  { userCode: 'u_sr_mid', name: 'Medium Showroom', mobile: '9000000003', role: 'SHOWROOM', designation: 'Medium Showroom', quickLoginGroup: 'SHOWROOM', sponsorCode: 'u_sr_big', address: '88 MI Road, Jaipur' },
  { userCode: 'u_sr_agent', name: 'Booking Agent', mobile: '9000000004', role: 'SHOWROOM', designation: 'Booking Agent', quickLoginGroup: 'SHOWROOM', sponsorCode: 'u_sr_norm', address: '12 Civil Lines, Jaipur' },

  // MASTER tab (4)
  { userCode: 'u_mgr_a', name: 'Manager A', mobile: '8000000001', role: 'SHOWROOM', designation: 'Manager A', quickLoginGroup: 'MASTER', sponsorCode: 'u1' },
  { userCode: 'u_mgr_b', name: 'Manager B', mobile: '8000000002', role: 'SHOWROOM', designation: 'Manager B', quickLoginGroup: 'MASTER', sponsorCode: 'u_mgr_a' },
  { userCode: 'u_mgr_c', name: 'Manager C', mobile: '8000000003', role: 'SHOWROOM', designation: 'Manager C', quickLoginGroup: 'MASTER', sponsorCode: 'u_mgr_a' },
  { userCode: 'u_mgr_d', name: 'Manager D', mobile: '8000000004', role: 'SHOWROOM', designation: 'Manager D', quickLoginGroup: 'MASTER', sponsorCode: 'u_mgr_b' },

  // TAILOR & OPS tab (10)
  { userCode: 'u_tm_meas', name: 'Measurement Master', mobile: '7000000001', role: 'MASTER_CUTTER', designation: 'Measurement Master', quickLoginGroup: 'TAILOR', sponsorCode: 'u_sr_big' },
  { userCode: 'u_tm_cut', name: 'Cutting Master', mobile: '7000000002', role: 'MASTER_CUTTER', designation: 'Cutting Master', quickLoginGroup: 'TAILOR', sponsorCode: 'u_tm_meas' },
  { userCode: 'u_tm_coat_cut', name: 'Coat Cutting', mobile: '7000000003', role: 'MASTER_CUTTER', designation: 'Coat Cutting Master', quickLoginGroup: 'TAILOR', sponsorCode: 'u_tm_meas' },
  { userCode: 'u_tm_shirt', name: 'Shirt Maker', mobile: '7000000004', role: 'TAILOR', designation: 'Shirt Maker', quickLoginGroup: 'TAILOR', sponsorCode: 'u_tm_cut' },
  { userCode: 'u_tm_pant', name: 'Pant Maker', mobile: '7000000005', role: 'TAILOR', designation: 'Pant Maker', quickLoginGroup: 'TAILOR', sponsorCode: 'u_tm_cut' },
  { userCode: 'u_tm_coat', name: 'Coat Maker', mobile: '7000000006', role: 'TAILOR', designation: 'Coat Maker', quickLoginGroup: 'TAILOR', sponsorCode: 'u_tm_coat_cut' },
  { userCode: 'u_tm_kaj', name: 'Kaj Batan', mobile: '7000000007', role: 'FINISHER', designation: 'Kaj Batan Finisher', quickLoginGroup: 'TAILOR', sponsorCode: 'u_tm_shirt' },
  { userCode: 'u_tm_help', name: 'Workshop Helper', mobile: '7000000008', role: 'FINISHER', designation: 'Helper', quickLoginGroup: 'TAILOR', sponsorCode: 'u_tm_pant' },
  { userCode: 'u_tm_press', name: 'Press Master', mobile: '7000000009', role: 'PRESS', designation: 'Press & Ironing', quickLoginGroup: 'TAILOR', sponsorCode: 'u_tm_kaj' },
  { userCode: 'u_tm_del', name: 'Delivery Boy', mobile: '6000000001', role: 'DELIVERY', designation: 'Logistics Delivery', quickLoginGroup: 'TAILOR', sponsorCode: 'u_sr_big' }
];

export const seedDatabase = async ({ exitOnComplete = true, skipConnect = false } = {}) => {
  try {
    if (!skipConnect && mongoose.connection.readyState === 0) {
      const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tailor_erp';
      await mongoose.connect(MONGODB_URI);
      console.log('Connected to DB for seeding...');
    }

    await Promise.all([
      User.deleteMany({}),
      Wallet.deleteMany({}),
      MatrixEntry.deleteMany({}),
      Customer.deleteMany({}),
      Order.deleteMany({}),
      Notification.deleteMany({}),
      InventoryItem.deleteMany({})
    ]);

    const settings = await getOrCreateSettings();
    settings.liveMatrixFund = 2450;
    await settings.save();

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('password123', salt);
    const tpinHash = await bcrypt.hash('1234', salt);

    const createdUsers = {};
    for (let i = 0; i < PERSONAS.length; i++) {
      const p = PERSONAS[i];
      const uplineId = p.sponsorCode && createdUsers[p.sponsorCode] ? createdUsers[p.sponsorCode]._id : undefined;

      const user = await User.create({
        userCode: p.userCode,
        referralCode: p.userCode,
        name: p.name,
        mobile: p.mobile,
        email: `${p.userCode}@lordsbespoke.in`,
        passwordHash,
        transactionPasswordHash: tpinHash,
        role: p.role,
        designation: p.designation,
        isSuperAdmin: Boolean(p.isSuperAdmin),
        quickLoginGroup: p.quickLoginGroup,
        uplineId,
        profile: { address: p.address || 'Jaipur Central Atelier' },
        bankDetails: {
          bankName: 'HDFC Bank',
          accountHolderName: p.name,
          accountNumber: `501000${1000 + i}`,
          ifscCode: 'HDFC0001234',
          upiId: `${p.userCode}@okhdfcbank`
        },
        kyc: {
          panNumber: `ABCDE${1000 + i}F`,
          aadharNumber: `44005500${1000 + i}`,
          status: i < 4 ? 'APPROVED' : 'NOT_SUBMITTED'
        }
      });

      createdUsers[p.userCode] = user;

      const starterMain = p.isSuperAdmin ? 250000 : p.role === 'SHOWROOM' ? 25000 : 3500;
      const starterStitch = p.role === 'TAILOR' || p.role === 'MASTER_CUTTER' ? 4200 : 1800;

      const wallet = await Wallet.create({
        userId: user._id,
        mainWallet: starterMain,
        stitchingWallet: starterStitch,
        uplineWallet: p.isSuperAdmin ? 18500 : 1200,
        downlineWallet: p.isSuperAdmin ? 12400 : 850,
        todaysWallet: 450,
        performanceWallet: 900,
        bookingWallet: p.role === 'SHOWROOM' ? 3200 : 0,
        magicIncome: p.isSuperAdmin ? 8400 : 600,
        infinityGrowthFund: p.isSuperAdmin ? 14000 : 500,
        matrixIncome: p.isSuperAdmin ? 5000 : 0,
        totalLifetimeIncome: starterMain + starterStitch + 2500,
        transactions: [
          {
            type: 'CREDIT',
            category: 'Add Funds',
            bucket: 'mainWallet',
            amount: starterMain,
            balanceAfter: starterMain,
            reason: 'Initial opening balance'
          },
          {
            type: 'CREDIT',
            category: 'Direct Work',
            bucket: 'stitchingWallet',
            amount: starterStitch,
            balanceAfter: starterStitch,
            reason: 'Opening stitching payout'
          }
        ]
      });

      user.walletId = wallet._id;
      await user.save();

      await MatrixEntry.create({
        userId: user._id,
        queuePosition: i + 1,
        currentLevel: i === 0 ? 2 : 1,
        totalReceived: i === 0 ? 5000 : 0
      });
    }

    // Seed sample customers and orders across active production stages
    const bigShowroom = createdUsers.u_sr_big;
    const cust1 = await Customer.create({
      name: 'Amit Kumar',
      mobile: '9829011122',
      address: 'C-Scheme, Jaipur',
      shopId: bigShowroom._id,
      measurements: { chest: '40', waist: '34', shoulder: '17.5', length: '29', sleeve: '24.5' },
      totalOrders: 2,
      totalBusiness: 8500
    });
    const cust2 = await Customer.create({
      name: 'Priya Singh',
      mobile: '9829033344',
      address: 'Vaishali Nagar, Jaipur',
      shopId: bigShowroom._id,
      measurements: { chest: '36', waist: '30', length: '41' },
      totalOrders: 1,
      totalBusiness: 1600
    });

    await Order.create([
      {
        orderNumber: 'BILL-1001',
        shopId: bigShowroom._id,
        customerId: cust1._id,
        customerSnapshot: { name: cust1.name, mobile: cust1.mobile, address: cust1.address },
        items: [{ itemType: '3 Piece', clothQuality: 'Premium', price: 5600, quantity: 1 }],
        garmentType: '3 Piece',
        measurements: cust1.measurements,
        priority: 'VIP',
        isUrgent: true,
        deliveryDate: new Date(Date.now() + 3 * 86400000),
        stage: 'SEWING',
        status: 'WORK_IN_PROGRESS',
        progressPercent: 50,
        masterId: createdUsers.u_tm_meas._id,
        cutterId: createdUsers.u_tm_cut._id,
        tailorId: createdUsers.u_tm_coat._id,
        price: 5600,
        statusHistory: [{ status: 'CREATED', stage: 'BOOKING', changedBy: bigShowroom._id, role: 'SHOWROOM', note: 'Initial VIP order' }]
      },
      {
        orderNumber: 'BILL-1002',
        shopId: bigShowroom._id,
        customerId: cust2._id,
        customerSnapshot: { name: cust2.name, mobile: cust2.mobile, address: cust2.address },
        items: [{ itemType: 'Kurta', clothQuality: 'VIP', price: 675, quantity: 1 }, { itemType: 'Pajama', clothQuality: 'VIP', price: 475, quantity: 1 }],
        garmentType: 'Kurta, Pajama',
        measurements: cust2.measurements,
        priority: 'NORMAL',
        deliveryDate: new Date(Date.now() + 5 * 86400000),
        stage: 'FINISHING',
        status: 'WORK_COMPLETED',
        progressPercent: 75,
        masterId: createdUsers.u_tm_meas._id,
        tailorId: createdUsers.u_tm_shirt._id,
        finisherId: createdUsers.u_tm_kaj._id,
        price: 1150,
        statusHistory: [{ status: 'WORK_COMPLETED', stage: 'FINISHING', changedBy: createdUsers.u_tm_shirt._id, role: 'TAILOR', note: 'Sent for finishing' }]
      },
      {
        orderNumber: 'BILL-1003',
        shopId: bigShowroom._id,
        customerId: cust1._id,
        customerSnapshot: { name: cust1.name, mobile: cust1.mobile, address: cust1.address },
        items: [{ itemType: 'Shirt', clothQuality: 'Normal', price: 400, quantity: 2 }],
        garmentType: '2x Shirt',
        priority: 'NORMAL',
        deliveryDate: new Date(Date.now() + 4 * 86400000),
        stage: 'BOOKING',
        status: 'CREATED',
        price: 800,
        statusHistory: [{ status: 'CREATED', stage: 'BOOKING', changedBy: bigShowroom._id, role: 'SHOWROOM', note: 'New showroom booking' }]
      }
    ]);

    await InventoryItem.create([
      { sku: 'FAB-RAY-01', name: 'Raymond Super 120s Navy Suiting', category: 'Fabric', clothQuality: 'Premium', quantity: 45, unit: 'meters', minStockAlert: 12, costPerUnit: 1250, supplier: 'Raymond Textiles' },
      { sku: 'FAB-LIN-02', name: 'Italian Pure Linen White', category: 'Fabric', clothQuality: 'VIP', quantity: 28, unit: 'meters', minStockAlert: 10, costPerUnit: 950, supplier: 'Siyaram Mills' },
      { sku: 'LIN-BMB-03', name: 'Bemberg Silk Jacket Lining', category: 'Lining', clothQuality: 'Star Luxury', quantity: 8, unit: 'meters', minStockAlert: 10, costPerUnit: 420, supplier: 'Jaipur Trims Co.' },
      { sku: 'TRM-BTN-04', name: 'Horn Blazer Buttons Set', category: 'Buttons & Zippers', clothQuality: 'Normal', quantity: 140, unit: 'pcs', minStockAlert: 30, costPerUnit: 35, supplier: 'Jaipur Trims Co.' },
      { sku: 'PKG-GAR-05', name: "Lord's Bespoke Garment Cover", category: 'Packaging', clothQuality: 'Normal', quantity: 65, unit: 'pcs', minStockAlert: 20, costPerUnit: 110, supplier: 'Royal Packaging' }
    ]);

    await Notification.create({
      recipientId: createdUsers.u1._id,
      type: 'SYSTEM_ALERT',
      message: 'Core Engine V6.5 initialized with 21 active accounts and sample orders.'
    });

    console.log('Database seeded successfully with 21 personas & sample ERP data.');
    if (exitOnComplete) process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    if (exitOnComplete) process.exit(1);
    throw error;
  }
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedDatabase({ exitOnComplete: true });
}
