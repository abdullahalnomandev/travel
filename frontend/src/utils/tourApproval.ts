export const APPROVAL_STATUS = {
  draft: {
    key: 'draft',
    label: 'Not Submitted',
    description: 'Synced locally. Submit it when it is ready for review.',
    badge: 'bg-gray-100 text-gray-600',
    dot: 'bg-gray-400',
  },
  pending: {
    key: 'pending',
    label: 'Waiting for Approval',
    description: 'Submitted and waiting for an admin decision.',
    badge: 'bg-amber-50 text-amber-700',
    dot: 'bg-amber-500',
  },
  approved: {
    key: 'approved',
    label: 'Approved',
    description: 'Approved by an admin.',
    badge: 'bg-emerald-50 text-emerald-600',
    dot: 'bg-emerald-500',
  },
  rejected: {
    key: 'rejected',
    label: 'Rejected',
    description: 'Not approved. Update the item and submit it again.',
    badge: 'bg-red-50 text-red-500',
    dot: 'bg-red-500',
  },
  suspended: {
    key: 'suspended',
    label: 'Suspended',
    description: 'Taken out of the store by an admin.',
    badge: 'bg-orange-50 text-orange-600',
    dot: 'bg-orange-500',
  },
};

export const VENDOR_APPROVAL_FILTERS = [
  'All Approval States',
  'Not Submitted',
  'Waiting for Approval',
  'Approved',
  'Rejected',
  'Suspended',
];

const FILTER_TO_STATUS = {
  'Not Submitted': 'draft',
  'Waiting for Approval': 'pending',
  Approved: 'approved',
  Rejected: 'rejected',
  Suspended: 'suspended',
};

export function approvalFilterToStatus(filter) {
  return FILTER_TO_STATUS[filter];
}

export function approvalMeta(status) {
  return APPROVAL_STATUS[status] ?? APPROVAL_STATUS.draft;
}

export const REQUEST_STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-600',
  rejected: 'bg-red-50 text-red-500',
  suspended: 'bg-orange-50 text-orange-600',
  withdrawn: 'bg-gray-100 text-gray-600',
};

const TIMELINE_STYLES = {
  bokun_synced: { dot: 'bg-sky-500', ring: 'ring-sky-100' },
  bokun_updated: { dot: 'bg-sky-400', ring: 'ring-sky-100' },
  bokun_removed: { dot: 'bg-gray-400', ring: 'ring-gray-100' },
  item_modified: { dot: 'bg-indigo-500', ring: 'ring-indigo-100' },
  status_changed: { dot: 'bg-gray-400', ring: 'ring-gray-100' },
  approval_requested: { dot: 'bg-amber-500', ring: 'ring-amber-100' },
  approval_approved: { dot: 'bg-emerald-500', ring: 'ring-emerald-100' },
  approval_rejected: { dot: 'bg-red-500', ring: 'ring-red-100' },
  approval_withdrawn: { dot: 'bg-gray-400', ring: 'ring-gray-100' },
  suspended: { dot: 'bg-orange-500', ring: 'ring-orange-100' },
  reinstated: { dot: 'bg-emerald-500', ring: 'ring-emerald-100' },
};

export function timelineStyle(eventType) {
  return TIMELINE_STYLES[eventType] ?? { dot: 'bg-gray-400', ring: 'ring-gray-100' };
}

export const ACTOR_LABELS = {
  admin: 'Admin',
  system: 'System',
};

export function formatDateTime(value) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
