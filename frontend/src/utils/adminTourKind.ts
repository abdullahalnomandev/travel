export const ADMIN_TOUR_KIND_ALL = 'all';

export const ADMIN_TOUR_KIND_OPTIONS = [
  { value: 'all', label: 'All types' },
  { value: 'transport', label: 'Transfer' },
  { value: 'tour', label: 'Tour' },
] as const;

export type AdminTourKind = (typeof ADMIN_TOUR_KIND_OPTIONS)[number]['value'];
