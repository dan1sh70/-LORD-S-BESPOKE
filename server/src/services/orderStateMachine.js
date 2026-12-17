import { normalizeRole } from '../middleware/rbac.js';

export const STAGE_ORDER = [
  'BOOKING',
  'MEASURE',
  'CUTTING',
  'SEWING',
  'FINISHING',
  'PRESS',
  'DELIVERY',
  'COMPLETED'
];

export const STAGE_ALLOWED_ROLES = {
  BOOKING: ['SHOWROOM', 'ADMIN', 'MASTER_CUTTER'],
  MEASURE: ['MASTER_CUTTER', 'ADMIN'],
  CUTTING: ['MASTER_CUTTER', 'ADMIN'],
  SEWING: ['TAILOR', 'MASTER_CUTTER', 'ADMIN'],
  FINISHING: ['FINISHER', 'TAILOR', 'MASTER_CUTTER', 'ADMIN'],
  PRESS: ['PRESS', 'FINISHER', 'ADMIN'],
  DELIVERY: ['DELIVERY', 'SHOWROOM', 'ADMIN'],
  COMPLETED: ['ADMIN', 'SHOWROOM']
};

export const STAGE_TO_DEFAULT_STATUS = {
  BOOKING: 'CREATED',
  MEASURE: 'MASTER_RECEIVED',
  CUTTING: 'INSPECTION',
  SEWING: 'WORK_IN_PROGRESS',
  FINISHING: 'WORK_COMPLETED',
  PRESS: 'QUALITY_CHECK',
  DELIVERY: 'READY_FOR_DELIVERY',
  COMPLETED: 'ORDER_CLOSED'
};

export const TRANSITIONS = {
  CREATED: { allowedNext: ['PICKUP_REQUESTED', 'MASTER_RECEIVED'], allowedRoles: ['SHOWROOM', 'ADMIN', 'MASTER_CUTTER'] },
  PICKUP_REQUESTED: { allowedNext: ['PICKUP_ASSIGNED'], allowedRoles: ['MASTER_CUTTER', 'ADMIN'] },
  PICKUP_ASSIGNED: { allowedNext: ['PICKED_UP'], allowedRoles: ['DELIVERY', 'ADMIN'] },
  PICKED_UP: { allowedNext: ['WORKSHOP_DELIVERED'], allowedRoles: ['DELIVERY', 'ADMIN'] },
  WORKSHOP_DELIVERED: { allowedNext: ['MASTER_RECEIVED'], allowedRoles: ['MASTER_CUTTER', 'ADMIN'] },
  MASTER_RECEIVED: { allowedNext: ['INSPECTION', 'TAILOR_ASSIGNED'], allowedRoles: ['MASTER_CUTTER', 'ADMIN'] },
  INSPECTION: { allowedNext: ['TAILOR_ASSIGNED'], allowedRoles: ['MASTER_CUTTER', 'ADMIN'] },
  TAILOR_ASSIGNED: { allowedNext: ['ACCEPTED_BY_TAILOR', 'WORK_STARTED'], allowedRoles: ['TAILOR', 'ADMIN'] },
  ACCEPTED_BY_TAILOR: { allowedNext: ['WORK_STARTED'], allowedRoles: ['TAILOR', 'ADMIN'] },
  WORK_STARTED: { allowedNext: ['WORK_IN_PROGRESS', 'WORK_COMPLETED'], allowedRoles: ['TAILOR', 'ADMIN'] },
  WORK_IN_PROGRESS: { allowedNext: ['WORK_IN_PROGRESS', 'WORK_COMPLETED'], allowedRoles: ['TAILOR', 'ADMIN'] },
  WORK_COMPLETED: { allowedNext: ['QUALITY_CHECK', 'FINISHING_STARTED'], allowedRoles: ['MASTER_CUTTER', 'FINISHER', 'ADMIN'] },
  FINISHING_STARTED: { allowedNext: ['PRESS_STARTED', 'QUALITY_CHECK'], allowedRoles: ['FINISHER', 'PRESS', 'ADMIN'] },
  PRESS_STARTED: { allowedNext: ['QUALITY_CHECK', 'READY_FOR_DELIVERY'], allowedRoles: ['PRESS', 'MASTER_CUTTER', 'ADMIN'] },
  QUALITY_CHECK: { allowedNext: ['QC_PASSED', 'QC_FAILED'], allowedRoles: ['MASTER_CUTTER', 'ADMIN'] },
  QC_FAILED: { allowedNext: ['RETURNED_TO_TAILOR'], allowedRoles: ['MASTER_CUTTER', 'ADMIN'] },
  RETURNED_TO_TAILOR: { allowedNext: ['WORK_STARTED'], allowedRoles: ['TAILOR', 'ADMIN'] },
  QC_PASSED: { allowedNext: ['READY_FOR_DELIVERY'], allowedRoles: ['MASTER_CUTTER', 'PRESS', 'ADMIN'] },
  READY_FOR_DELIVERY: { allowedNext: ['RETURN_PICKUP_ASSIGNED', 'DELIVERED_TO_SHOP'], allowedRoles: ['MASTER_CUTTER', 'DELIVERY', 'ADMIN'] },
  RETURN_PICKUP_ASSIGNED: { allowedNext: ['COLLECTED_FROM_WORKSHOP'], allowedRoles: ['DELIVERY', 'ADMIN'] },
  COLLECTED_FROM_WORKSHOP: { allowedNext: ['DELIVERED_TO_SHOP'], allowedRoles: ['DELIVERY', 'ADMIN'] },
  DELIVERED_TO_SHOP: { allowedNext: ['CUSTOMER_DELIVERED'], allowedRoles: ['SHOWROOM', 'DELIVERY', 'ADMIN'] },
  CUSTOMER_DELIVERED: { allowedNext: ['ORDER_CLOSED'], allowedRoles: ['SHOWROOM', 'ADMIN'] },
  ORDER_CLOSED: { allowedNext: [], allowedRoles: [] }
};

export const STATUS_TO_STAGE = {
  CREATED: 'BOOKING',
  PICKUP_REQUESTED: 'BOOKING',
  PICKUP_ASSIGNED: 'BOOKING',
  PICKED_UP: 'BOOKING',
  WORKSHOP_DELIVERED: 'MEASURE',
  MASTER_RECEIVED: 'MEASURE',
  INSPECTION: 'CUTTING',
  TAILOR_ASSIGNED: 'SEWING',
  ACCEPTED_BY_TAILOR: 'SEWING',
  WORK_STARTED: 'SEWING',
  WORK_IN_PROGRESS: 'SEWING',
  WORK_COMPLETED: 'FINISHING',
  FINISHING_STARTED: 'FINISHING',
  PRESS_STARTED: 'PRESS',
  QUALITY_CHECK: 'PRESS',
  QC_FAILED: 'SEWING',
  RETURNED_TO_TAILOR: 'SEWING',
  QC_PASSED: 'DELIVERY',
  READY_FOR_DELIVERY: 'DELIVERY',
  RETURN_PICKUP_ASSIGNED: 'DELIVERY',
  COLLECTED_FROM_WORKSHOP: 'DELIVERY',
  DELIVERED_TO_SHOP: 'DELIVERY',
  CUSTOMER_DELIVERED: 'COMPLETED',
  ORDER_CLOSED: 'COMPLETED'
};

export const assertTransition = (currentStatus, nextStatus, userRole) => {
  const rules = TRANSITIONS[currentStatus];
  const normalizedRole = normalizeRole(userRole);

  if (!rules) {
    throw new Error(`Invalid current status: ${currentStatus}`);
  }

  if (!rules.allowedNext.includes(nextStatus)) {
    throw new Error(`Illegal state transition from ${currentStatus} to ${nextStatus}.`);
  }

  if (!rules.allowedRoles.includes(normalizedRole)) {
    throw new Error(`Role ${userRole} is not permitted to trigger transition to ${nextStatus}.`);
  }

  return true;
};
