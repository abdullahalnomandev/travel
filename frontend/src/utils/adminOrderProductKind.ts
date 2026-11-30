export const ADMIN_ORDER_PRODUCT_KIND_ALL = 'all';

export const ADMIN_ORDER_PRODUCT_KIND_OPTIONS = [
  { value: 'all', label: 'All types' },
  { value: 'travel', label: 'Transfer' },
  { value: 'tour', label: 'Tour' },
] as const;

export type AdminOrderProductKind =
  (typeof ADMIN_ORDER_PRODUCT_KIND_OPTIONS)[number]['value'];
