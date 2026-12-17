import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { seedDatabase } from '../src/utils/seed.js';

let mongoServer;
let adminToken;
let showroomToken;
let masterToken;
let tailorToken;
let tailorId;
let finisherToken;
let pressToken;
let deliveryToken;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await seedDatabase({ exitOnComplete: false, skipConnect: true });

  const [adm, sr, mas, tai, fin, prs, del] = await Promise.all([
    request(app).post('/api/auth/quick-login').send({ userCode: 'u1' }),
    request(app).post('/api/auth/quick-login').send({ userCode: 'u_sr_big' }),
    request(app).post('/api/auth/quick-login').send({ userCode: 'u_tm_meas' }),
    request(app).post('/api/auth/quick-login').send({ userCode: 'u_tm_shirt' }),
    request(app).post('/api/auth/quick-login').send({ userCode: 'u_tm_kaj' }),
    request(app).post('/api/auth/quick-login').send({ userCode: 'u_tm_press' }),
    request(app).post('/api/auth/quick-login').send({ userCode: 'u_tm_del' })
  ]);

  adminToken = adm.body.data.accessToken;
  showroomToken = sr.body.data.accessToken;
  masterToken = mas.body.data.accessToken;
  tailorToken = tai.body.data.accessToken;
  tailorId = tai.body.data.user._id;
  finisherToken = fin.body.data.accessToken;
  pressToken = prs.body.data.accessToken;
  deliveryToken = del.body.data.accessToken;
}, 180000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('HTTP API Integration Tests (Core Engine V6.5)', () => {
  test('GET /api/health returns OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
  });

  test('Public signup links sponsor uplineId and creates wallet', async () => {
    const res = await request(app).post('/api/auth/signup').send({
      name: 'New Partner Test',
      mobile: '9111222333',
      password: 'password123',
      sponsorIdentifier: 'u_sr_big',
      role: 'TAILOR'
    });
    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeTruthy();

    const treeRes = await request(app)
      .get('/api/referral/me/tree')
      .set('Authorization', `Bearer ${showroomToken}`);
    expect(treeRes.status).toBe(200);
    expect(treeRes.body.summary.totalMembers).toBeGreaterThanOrEqual(1);
  });

  test('Multi-item order creation, customer update, 7-stage lifecycle & auto-settlement', async () => {
    const beforeWalletRes = await request(app)
      .get('/api/wallet/me')
      .set('Authorization', `Bearer ${tailorToken}`);
    const initialStitching = beforeWalletRes.body.data.stitchingWallet;

    const createRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${showroomToken}`)
      .send({
        customerName: 'Vikram Rathore',
        customerMobile: '9829099887',
        customerAddress: 'Bapu Nagar',
        items: [
          { itemType: 'Shirt', clothQuality: 'VIP', quantity: 1 },
          { itemType: 'Pant', clothQuality: 'VIP', quantity: 1 }
        ],
        isUrgent: true,
        deliveryDate: new Date(Date.now() + 3 * 86400000).toISOString()
      });

    expect(createRes.status).toBe(201);
    const orderId = createRes.body.data._id;
    expect(createRes.body.data.price).toBeGreaterThan(0);

    // Master assigns tailor & updates measurements
    const assignRes = await request(app)
      .patch(`/api/orders/${orderId}/stage`)
      .set('Authorization', `Bearer ${masterToken}`)
      .send({ action: 'ASSIGN_WORKER', assigneeField: 'tailorId', assigneeId: tailorId, measurements: { chest: '42', waist: '36' } });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.data.measurements.chest).toBe('42');

    // Advance BOOKING -> MEASURE -> CUTTING -> SEWING -> FINISHING -> PRESS -> DELIVERY -> COMPLETED
    await request(app).patch(`/api/orders/${orderId}/stage`).set('Authorization', `Bearer ${showroomToken}`).send({ action: 'ADVANCE_STAGE' });
    await request(app).patch(`/api/orders/${orderId}/stage`).set('Authorization', `Bearer ${masterToken}`).send({ action: 'ADVANCE_STAGE' });
    await request(app).patch(`/api/orders/${orderId}/stage`).set('Authorization', `Bearer ${masterToken}`).send({ action: 'ADVANCE_STAGE' });
    await request(app).patch(`/api/orders/${orderId}/stage`).set('Authorization', `Bearer ${tailorToken}`).send({ action: 'ADVANCE_STAGE' });
    await request(app).patch(`/api/orders/${orderId}/stage`).set('Authorization', `Bearer ${finisherToken}`).send({ action: 'ADVANCE_STAGE' });
    await request(app).patch(`/api/orders/${orderId}/stage`).set('Authorization', `Bearer ${pressToken}`).send({ action: 'ADVANCE_STAGE' });
    const completeRes = await request(app).patch(`/api/orders/${orderId}/stage`).set('Authorization', `Bearer ${deliveryToken}`).send({ action: 'ADVANCE_STAGE' });

    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.stage).toBe('COMPLETED');
    expect(completeRes.body.data.settled).toBe(true);
    expect(completeRes.body.data.paymentStatus).toBe('PAID');

    const afterWalletRes = await request(app)
      .get('/api/wallet/me')
      .set('Authorization', `Bearer ${tailorToken}`);
    expect(afterWalletRes.body.data.stitchingWallet).toBeGreaterThan(initialStitching);
  });

  test('Fund operations: ID-to-ID transfer, Add Money approval, Withdrawal rejection refund', async () => {
    const transferRes = await request(app)
      .post('/api/wallet/transfer-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ recipientIdentifier: 'u_tm_shirt', walletType: 'mainWallet', amount: 250, transactionPassword: '1234' });
    expect(transferRes.status).toBe(200);

    const addReq = await request(app)
      .post('/api/wallet/add-money')
      .set('Authorization', `Bearer ${showroomToken}`)
      .send({ amount: 1500, utrNumber: 'UTR123456789', paymentMethod: 'UPI' });
    expect(addReq.status).toBe(201);

    const approveAdd = await request(app)
      .patch(`/api/wallet/requests/add-money/${addReq.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });
    expect(approveAdd.status).toBe(200);

    const beforeBal = (await request(app).get('/api/wallet/me').set('Authorization', `Bearer ${showroomToken}`)).body.data.mainWallet;
    const withdrawReq = await request(app)
      .post('/api/wallet/withdraw')
      .set('Authorization', `Bearer ${showroomToken}`)
      .send({ amount: 500, bucket: 'mainWallet' });
    expect(withdrawReq.status).toBe(200);

    const rejectRes = await request(app)
      .patch(`/api/wallet/requests/withdrawal/${withdrawReq.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'REJECTED', rejectionReason: 'Test refund' });
    expect(rejectRes.status).toBe(200);

    const afterBal = (await request(app).get('/api/wallet/me').set('Authorization', `Bearer ${showroomToken}`)).body.data.mainWallet;
    expect(afterBal).toBe(beforeBal);
  });

  test('Investment subscription & admin pool profit distribution + admin wallet overview', async () => {
    const subRes = await request(app)
      .post('/api/investments/subscribe')
      .set('Authorization', `Bearer ${showroomToken}`)
      .send({ planId: 'plan-1' });
    expect(subRes.status).toBe(201);

    const distRes = await request(app)
      .post('/api/investments/distribute-pool')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(distRes.status).toBe(200);
    expect(distRes.body.data.distributedCount).toBeGreaterThanOrEqual(1);

    const overviewRes = await request(app)
      .get('/api/wallet/admin-overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data.wallets.length).toBeGreaterThanOrEqual(21);
  });

  test('Inventory stock IN/OUT, overdraft guard, order alterations/photos, and refresh token', async () => {
    const invCreate = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${masterToken}`)
      .send({ name: 'Kashmiri Wool Charcoal', category: 'Fabric', quantity: 10, unit: 'meters' });
    expect(invCreate.status).toBe(201);
    const invId = invCreate.body.data._id;

    const stockOut = await request(app)
      .patch(`/api/inventory/${invId}/adjust`)
      .set('Authorization', `Bearer ${masterToken}`)
      .send({ type: 'OUT', quantity: 4, note: 'Issued for Suit' });
    expect(stockOut.status).toBe(200);
    expect(stockOut.body.data.quantity).toBe(6);

    const overOut = await request(app)
      .patch(`/api/inventory/${invId}/adjust`)
      .set('Authorization', `Bearer ${masterToken}`)
      .send({ type: 'OUT', quantity: 99 });
    expect(overOut.status).toBe(400);

    const orderWithAlt = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${showroomToken}`)
      .send({
        customerName: 'Photo Client',
        customerMobile: '9888777666',
        items: [{ itemType: 'Suit', clothQuality: 'VIP', quantity: 1 }],
        alterationDetails: [{ point: 'Sleeve', note: '-0.5 in' }],
        photos: ['data:image/png;base64,iVBORw0KGgo='],
        deliveryDate: new Date(Date.now() + 86400000).toISOString()
      });
    expect(orderWithAlt.status).toBe(201);
    expect(orderWithAlt.body.data.alterationDetails).toHaveLength(1);
    expect(orderWithAlt.body.data.photos).toHaveLength(1);

    const loginRes = await request(app).post('/api/auth/quick-login').send({ userCode: 'u1' });
    const refreshRes = await request(app).post('/api/auth/refresh').send({ refreshToken: loginRes.body.data.refreshToken });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
  });
});
