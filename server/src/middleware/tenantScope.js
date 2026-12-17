import { normalizeRole } from './rbac.js';

export const scopeToTenant = (req, res, next) => {
  req.tenantFilter = {};
  const role = normalizeRole(req.user.role);

  if (role === 'ADMIN') {
    return next();
  }

  if (role === 'SHOWROOM') {
    req.tenantFilter = { shopId: req.user._id };
  } else if (role === 'MASTER_CUTTER') {
    req.tenantFilter = {
      $or: [
        { masterId: req.user._id },
        { cutterId: req.user._id },
        { stage: { $in: ['BOOKING', 'MEASURE', 'CUTTING'] } }
      ]
    };
  } else if (role === 'TAILOR') {
    req.tenantFilter = {
      $or: [
        { tailorId: req.user._id },
        { stage: 'SEWING', tailorId: { $exists: false } },
        { stage: 'SEWING', tailorId: null }
      ]
    };
  } else if (role === 'FINISHER') {
    req.tenantFilter = {
      $or: [
        { finisherId: req.user._id },
        { stage: 'FINISHING', finisherId: { $exists: false } },
        { stage: 'FINISHING', finisherId: null }
      ]
    };
  } else if (role === 'PRESS') {
    req.tenantFilter = {
      $or: [
        { pressId: req.user._id },
        { stage: 'PRESS', pressId: { $exists: false } },
        { stage: 'PRESS', pressId: null }
      ]
    };
  } else if (role === 'DELIVERY') {
    req.tenantFilter = {
      $or: [
        { pickupDeliveryBoyId: req.user._id },
        { returnDeliveryBoyId: req.user._id },
        { stage: 'DELIVERY' },
        { status: { $in: ['PICKUP_REQUESTED', 'READY_FOR_DELIVERY'] } }
      ]
    };
  }

  next();
};
