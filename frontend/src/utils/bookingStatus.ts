export const BOOKING_STATUS_STYLES = {
  Draft: 'bg-amber-50 text-amber-600',
  Active: 'bg-emerald-50 text-emerald-600',
  Complete: 'bg-blue-50 text-blue-600',
  Canceled: 'bg-red-50 text-red-500',
  // Legacy API labels (older data / filters)
  'Refund requested': 'bg-orange-50 text-orange-600',
  Refunded: 'bg-blue-50 text-blue-600',
  Confirmed: 'bg-emerald-50 text-emerald-600',
  Pending: 'bg-amber-50 text-amber-600',
  Completed: 'bg-blue-50 text-blue-600',
  Cancelled: 'bg-red-50 text-red-500',
  Failed: 'bg-rose-50 text-rose-600',
};

export const PAYMENT_STATUS_STYLES = {
  Unpaid: 'bg-amber-50 text-amber-700',
  Paid: 'bg-emerald-50 text-emerald-700',
  Refunded: 'bg-slate-100 text-slate-600',
  Pending: 'bg-amber-50 text-amber-700',
  Failed: 'bg-red-50 text-red-600',
};

/** Admin list: paid bookings show as Confirmed. */
export function displayOrderStatusLabel(
  statusLabel?: string | null,
  paymentStatus?: string | null,
) {
  const payment = paymentStatus?.trim();
  const label = statusLabel?.trim();

  if (payment === 'Paid' && (!label || label === 'Draft' || label === 'Pending')) {
    return 'Confirmed';
  }

  if (!label) return '—';
  if (label === 'Active') {
    return payment === 'Paid' ? 'Confirmed' : 'Draft';
  }
  return label;
}

const STATUS_KEY_STYLES = {
  draft: BOOKING_STATUS_STYLES.Draft,
  active: BOOKING_STATUS_STYLES.Active,
  complete: BOOKING_STATUS_STYLES.Complete,
  completed: BOOKING_STATUS_STYLES.Complete,
  refund_requested: BOOKING_STATUS_STYLES.Active,
  refunded: BOOKING_STATUS_STYLES.Complete,
  canceled: BOOKING_STATUS_STYLES.Canceled,
  cancelled: BOOKING_STATUS_STYLES.Canceled,
  paid: BOOKING_STATUS_STYLES.Active,
  pending: BOOKING_STATUS_STYLES.Draft,
  confirmed: BOOKING_STATUS_STYLES.Active,
  failed: BOOKING_STATUS_STYLES.Draft,
};

export function getBookingStatusStyle(status, statusLabel) {
  const label = statusLabel?.trim();
  if (label && BOOKING_STATUS_STYLES[label]) {
    return BOOKING_STATUS_STYLES[label];
  }

  const key = String(status || '').toLowerCase();
  if (STATUS_KEY_STYLES[key]) {
    return STATUS_KEY_STYLES[key];
  }

  const normalizedLabel = label
    ? label.charAt(0).toUpperCase() + label.slice(1).toLowerCase()
    : '';
  if (normalizedLabel && BOOKING_STATUS_STYLES[normalizedLabel]) {
    return BOOKING_STATUS_STYLES[normalizedLabel];
  }

  return 'bg-gray-100 text-gray-600';
}

export function getPaymentStatusStyle(statusLabel) {
  const label = statusLabel?.trim();
  if (label && PAYMENT_STATUS_STYLES[label]) {
    return PAYMENT_STATUS_STYLES[label];
  }

  const key = String(statusLabel || '').toLowerCase();
  const fromKey = {
    unpaid: PAYMENT_STATUS_STYLES.Unpaid,
    paid: PAYMENT_STATUS_STYLES.Paid,
    refunded: PAYMENT_STATUS_STYLES.Refunded,
    pending: PAYMENT_STATUS_STYLES.Unpaid,
    failed: PAYMENT_STATUS_STYLES.Unpaid,
  };

  return fromKey[key] || 'bg-gray-100 text-gray-600';
}

export function getBookingStatusLabel(status, statusLabel) {
  if (statusLabel) return statusLabel;

  const key = String(status || '').toLowerCase();
  const fromKey = {
    draft: 'Draft',
    active: 'Active',
    complete: 'Complete',
    completed: 'Complete',
    refund_requested: 'Active',
    refunded: 'Complete',
    canceled: 'Canceled',
    cancelled: 'Canceled',
    paid: 'Active',
    pending: 'Draft',
    confirmed: 'Active',
    failed: 'Draft',
  };

  return fromKey[key] || (status ? String(status) : 'Unknown');
}

export const ADMIN_ORDER_STATUS_OPTIONS = [
  'All orders',
  'Draft',
  'Active',
  'Complete',
  'Canceled',
];

export const ADMIN_PAYMENT_STATUS_OPTIONS = [
  'All payments',
  'Unpaid',
  'Paid',
  'Refunded',
];

const CANCELLED_BY_LABELS = {
  customer: 'Customer',
  admin: 'Admin',
};

export function getCancelledByLabel(cancelledBy) {
  const key = String(cancelledBy || '').toLowerCase();
  return CANCELLED_BY_LABELS[key] || null;
}

/** Admin may cancel any order that is not already closed. */
export function canAdminCancelOrder(statusLabel) {
  const label = String(statusLabel || '').trim();
  return label !== 'Canceled' && label !== 'Complete';
}
