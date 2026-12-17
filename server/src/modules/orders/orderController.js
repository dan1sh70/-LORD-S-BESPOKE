import Order from '../../models/Order.js';
import Customer from '../../models/Customer.js';
import {
  assertTransition,
  STAGE_ORDER,
  STAGE_ALLOWED_ROLES,
  STAGE_TO_DEFAULT_STATUS,
  STATUS_TO_STAGE
} from '../../services/orderStateMachine.js';
import { getOrCreateSettings } from '../../services/settingsService.js';
import { settleCompletedOrder, createNotification } from '../../services/settlementService.js';
import { normalizeRole } from '../../middleware/rbac.js';

const POPULATE_FIELDS = 'name mobile userCode role designation';

const populateOrderQuery = (query) =>
  query
    .populate('shopId', POPULATE_FIELDS)
    .populate('customerId', 'name mobile address measurements')
    .populate('masterId', POPULATE_FIELDS)
    .populate('cutterId', POPULATE_FIELDS)
    .populate('tailorId', POPULATE_FIELDS)
    .populate('finisherId', POPULATE_FIELDS)
    .populate('pressId', POPULATE_FIELDS)
    .populate('pickupDeliveryBoyId', POPULATE_FIELDS)
    .populate('returnDeliveryBoyId', POPULATE_FIELDS);

export const createOrder = async (req, res) => {
  try {
    const {
      customerId,
      customerName,
      customerMobile,
      customerAddress,
      billNumber,
      items,
      garmentType,
      alterationDetails,
      photos,
      measurements,
      priority,
      isUrgent,
      trialDate,
      deliveryDate
    } = req.body;

    let customer = null;
    if (customerId) {
      customer = await Customer.findById(customerId);
    } else if (customerName && customerMobile) {
      customer = await Customer.findOneAndUpdate(
        { mobile: customerMobile.trim(), shopId: req.user._id },
        { $set: { name: customerName.trim(), address: customerAddress || '' } },
        { returnDocument: 'after', upsert: true }
      );
    }

    if (!customer) {
      return res.status(400).json({ success: false, message: 'Customer details are required' });
    }

    const settings = await getOrCreateSettings();
    const normalizedItems = Array.isArray(items) && items.length > 0
      ? items.map((item) => {
          const itemType = item.itemType || garmentType || 'Shirt';
          const clothQuality = item.clothQuality || 'Normal';
          const fallbackRate = settings.stitchingRates?.[clothQuality]?.[itemType] ?? 500;
          const unitPrice = item.price !== undefined && item.price !== '' ? Number(item.price) : fallbackRate;
          const quantity = Math.max(1, Number(item.quantity || 1));
          return {
            itemType,
            clothQuality,
            price: unitPrice,
            quantity,
            note: item.note || ''
          };
        })
      : [{
          itemType: garmentType || 'Shirt',
          clothQuality: 'Normal',
          price: settings.stitchingRates?.Normal?.[garmentType || 'Shirt'] ?? 500,
          quantity: 1,
          note: ''
        }];

    const totalPrice = normalizedItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
    const summaryGarment = normalizedItems.map((it) => `${it.quantity > 1 ? `${it.quantity}x ` : ''}${it.itemType}`).join(', ');
    const orderNumber = billNumber?.trim() || `BILL-${Math.floor(1000 + Math.random() * 9000)}`;

    const order = await Order.create({
      orderNumber,
      shopId: req.user._id,
      customerId: customer._id,
      customerSnapshot: {
        name: customer.name,
        mobile: customer.mobile,
        address: customer.address || customerAddress || ''
      },
      items: normalizedItems,
      garmentType: summaryGarment,
      alterationDetails: Array.isArray(alterationDetails) ? alterationDetails : [],
      photos: Array.isArray(photos) ? photos.slice(0, 4) : [],
      measurements: measurements || customer.measurements || {},
      priority: isUrgent ? 'URGENT' : (priority || 'NORMAL'),
      isUrgent: Boolean(isUrgent || priority === 'URGENT' || priority === 'VERY_URGENT'),
      trialDate: trialDate ? new Date(trialDate) : undefined,
      deliveryDate: deliveryDate ? new Date(deliveryDate) : new Date(Date.now() + 3 * 86400000),
      stage: 'BOOKING',
      status: 'CREATED',
      price: totalPrice,
      statusHistory: [{
        status: 'CREATED',
        stage: 'BOOKING',
        changedBy: req.user._id,
        role: req.user.role,
        note: 'Bill generated and entered booking queue'
      }]
    });

    const populated = await populateOrderQuery(Order.findById(order._id));
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error creating order', error: error.message });
  }
};

export const createDemoOrder = async (req, res) => {
  try {
    req.body = {
      customerName: 'Amit Demo',
      customerMobile: '9876543210',
      customerAddress: '42 Royal Market, Jaipur',
      items: [
        { itemType: 'Shirt', clothQuality: 'Normal', price: 400, quantity: 1 },
        { itemType: 'Pant', clothQuality: 'Normal', price: 450, quantity: 1 }
      ],
      deliveryDate: new Date(Date.now() + 4 * 86400000),
      isUrgent: false
    };
    return createOrder(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create demo order', error: error.message });
  }
};

export const getOrders = async (req, res) => {
  try {
    const orders = await populateOrderQuery(Order.find(req.tenantFilter)).sort('-createdAt');
    res.json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching orders', error: error.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const order = await populateOrderQuery(Order.findOne({ _id: req.params.id, ...req.tenantFilter }));
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching order', error: error.message });
  }
};

export const updateOrderStage = async (req, res) => {
  try {
    const {
      action,
      nextStage,
      progressPercent,
      measurements,
      note,
      qcPassed,
      qcReason,
      assigneeId
    } = req.body;

    const order = await Order.findOne({ _id: req.params.id, ...req.tenantFilter });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found or access denied' });

    const role = normalizeRole(req.user.role);
    const updates = {};
    let historyNote = note || '';
    let targetStage = order.stage;
    let targetStatus = order.status;

    if (action === 'ACCEPT_JOB' || action === 'ASSIGN_WORKER') {
      const stageAssigneeMap = {
        BOOKING: 'masterId',
        MEASURE: 'masterId',
        CUTTING: 'cutterId',
        SEWING: 'tailorId',
        FINISHING: 'finisherId',
        PRESS: 'pressId',
        DELIVERY: 'returnDeliveryBoyId'
      };
      const field = req.body.assigneeField || stageAssigneeMap[order.stage] || 'masterId';
      const targetUserId = assigneeId || req.user._id;
      updates[field] = targetUserId;
      if (action === 'ACCEPT_JOB' && order.stage === 'BOOKING') {
        targetStage = 'MEASURE';
        targetStatus = 'MASTER_RECEIVED';
      }
      historyNote = historyNote || (action === 'ASSIGN_WORKER' ? `Assigned worker to ${field}` : `Job accepted by ${req.user.name}`);
      if (action === 'ASSIGN_WORKER' && targetUserId) {
        await createNotification({
          recipientId: targetUserId,
          type: 'JOB_ASSIGNED',
          message: `You were assigned to order ${order.orderNumber} (${order.stage})`,
          orderId: order._id
        });
      }
    } else if (action === 'QC_FAIL') {
      if (!['MASTER_CUTTER', 'ADMIN'].includes(role)) {
        return res.status(403).json({ success: false, message: 'Only Master Cutter or Admin can fail QC' });
      }
      targetStage = 'SEWING';
      targetStatus = 'RETURNED_TO_TAILOR';
      updates.progressPercent = 50;
      updates.qcResult = {
        passed: false,
        reason: qcReason || 'Needs rework',
        checkedBy: req.user._id,
        checkedAt: new Date()
      };
      historyNote = historyNote || `QC Failed: ${qcReason || 'Returned to tailor'}`;
    } else if (action === 'ADVANCE_STAGE' || nextStage) {
      const currentIdx = STAGE_ORDER.indexOf(order.stage);
      const computedNext = nextStage || STAGE_ORDER[Math.min(currentIdx + 1, STAGE_ORDER.length - 1)];
      const allowedRoles = STAGE_ALLOWED_ROLES[order.stage] || ['ADMIN'];

      if (role !== 'ADMIN' && !allowedRoles.includes(role)) {
        return res.status(403).json({ success: false, message: `Role ${role} cannot advance order from ${order.stage}` });
      }

      targetStage = computedNext;
      targetStatus = STAGE_TO_DEFAULT_STATUS[computedNext] || order.status;
      if (computedNext === 'COMPLETED') {
        updates.progressPercent = 100;
        if (qcPassed !== undefined) {
          updates.qcResult = { passed: Boolean(qcPassed), reason: qcReason, checkedBy: req.user._id, checkedAt: new Date() };
        }
      }
      // Record actor onto relevant stage field if unassigned
      if (order.stage === 'MEASURE' && !order.masterId) updates.masterId = req.user._id;
      if (order.stage === 'CUTTING' && !order.cutterId) updates.cutterId = req.user._id;
      if (order.stage === 'SEWING' && !order.tailorId) updates.tailorId = req.user._id;
      if (order.stage === 'FINISHING' && !order.finisherId) updates.finisherId = req.user._id;
      if (order.stage === 'PRESS' && !order.pressId) updates.pressId = req.user._id;
      if (order.stage === 'DELIVERY' && !order.returnDeliveryBoyId) updates.returnDeliveryBoyId = req.user._id;

      historyNote = historyNote || `Moved from ${order.stage} to ${targetStage}`;
    }

    if (measurements) {
      updates.measurements = { ...(order.measurements?.toObject?.() || order.measurements || {}), ...measurements };
      await Customer.findByIdAndUpdate(order.customerId, { $set: { measurements: updates.measurements } });
      historyNote = historyNote || 'Measurements updated';
    }

    if (progressPercent !== undefined) {
      const pct = Number(progressPercent);
      if (![0, 25, 50, 75, 90, 100].includes(pct)) {
        return res.status(400).json({ success: false, message: 'Invalid progress percent' });
      }
      updates.progressPercent = pct;
      historyNote = historyNote || `Progress updated to ${pct}%`;
    }

    updates.stage = targetStage;
    updates.status = targetStatus;

    const updatedOrder = await Order.findOneAndUpdate(
      { _id: order._id, status: order.status },
      {
        $set: updates,
        $push: {
          statusHistory: {
            status: targetStatus,
            stage: targetStage,
            changedBy: req.user._id,
            role: req.user.role,
            note: historyNote
          }
        }
      },
      { returnDocument: 'after' }
    );

    if (!updatedOrder) {
      return res.status(409).json({ success: false, message: 'Conflict: Order was updated concurrently' });
    }

    if (targetStage === 'COMPLETED') {
      await settleCompletedOrder(updatedOrder._id);
    }

    await createNotification({
      recipientId: updatedOrder.shopId,
      type: 'ORDER_UPDATE',
      message: `Order ${updatedOrder.orderNumber} is now in ${targetStage} (${historyNote})`,
      orderId: updatedOrder._id
    });

    const populated = await populateOrderQuery(Order.findById(updatedOrder._id));
    res.json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating order stage', error: error.message });
  }
};

export const transitionOrder = async (req, res) => {
  try {
    const { nextStatus, note, tailorId, deliveryBoyId, progressPercent, qcReason } = req.body;

    const order = await Order.findOne({ _id: req.params.id, ...req.tenantFilter });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found or access denied' });

    try {
      assertTransition(order.status, nextStatus, req.user.role);
    } catch (validationError) {
      return res.status(409).json({ success: false, message: validationError.message });
    }

    const nextStage = STATUS_TO_STAGE[nextStatus] || order.stage;
    const updatePayload = {
      $set: { status: nextStatus, stage: nextStage },
      $push: {
        statusHistory: {
          status: nextStatus,
          stage: nextStage,
          changedBy: req.user._id,
          role: req.user.role,
          note: note || `Transitioned to ${nextStatus}`
        }
      }
    };

    if (nextStatus === 'TAILOR_ASSIGNED' && tailorId) updatePayload.$set.tailorId = tailorId;
    if (nextStatus === 'PICKUP_ASSIGNED' && deliveryBoyId) updatePayload.$set.pickupDeliveryBoyId = deliveryBoyId;
    if (nextStatus === 'RETURN_PICKUP_ASSIGNED' && deliveryBoyId) updatePayload.$set.returnDeliveryBoyId = deliveryBoyId;

    if (nextStatus === 'WORK_IN_PROGRESS' && progressPercent !== undefined) {
      if (![0, 25, 50, 75, 90, 100].includes(Number(progressPercent))) {
        return res.status(400).json({ success: false, message: 'Invalid progress percent value' });
      }
      if (Number(progressPercent) < (order.progressPercent || 0)) {
        return res.status(400).json({ success: false, message: 'Progress cannot go backwards' });
      }
      updatePayload.$set.progressPercent = Number(progressPercent);
    }

    if (nextStatus === 'QC_PASSED' || nextStatus === 'QC_FAILED') {
      updatePayload.$set.qcResult = {
        passed: nextStatus === 'QC_PASSED',
        reason: qcReason,
        checkedBy: req.user._id,
        checkedAt: new Date()
      };
    }

    const updatedOrder = await Order.findOneAndUpdate(
      { _id: req.params.id, status: order.status, ...req.tenantFilter },
      updatePayload,
      { returnDocument: 'after' }
    );

    if (!updatedOrder) {
      return res.status(409).json({ success: false, message: 'Conflict: Order status was modified concurrently' });
    }

    if (nextStatus === 'ORDER_CLOSED' || nextStatus === 'CUSTOMER_DELIVERED') {
      await settleCompletedOrder(updatedOrder._id);
    }

    const populated = await populateOrderQuery(Order.findById(updatedOrder._id));
    res.json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error updating order', error: error.message });
  }
};
