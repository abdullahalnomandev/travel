import { ADMIN_TOURS_SECTION_LABEL } from '@/utils/adminToursLabel';

export const ADMIN_PAGE_GROUPS = [
  {
    group: 'Overview',
    pages: [
      { key: 'dashboard', label: 'Dashboard' },
      { key: 'analytics', label: 'Analytics' },
    ],
  },
  {
    group: 'Sales',
    pages: [
      { key: 'orders', label: 'Orders' },
      { key: 'payments', label: 'Payments' },
      { key: 'coupons', label: 'Coupons' },
    ],
  },
  {
    group: 'Catalog',
    pages: [
      { key: 'tours', label: ADMIN_TOURS_SECTION_LABEL },
      { key: 'reviews', label: 'Reviews' },
      { key: 'blog', label: 'Blog' },
    ],
  },
  {
    group: 'People',
    pages: [
      { key: 'customers', label: 'Customers' },
      { key: 'messages', label: 'Support Messages' },
      { key: 'newsletter', label: 'Newsletter' },
    ],
  },
  {
    group: 'System',
    pages: [
      { key: 'settings', label: 'Settings' },
      { key: 'logs', label: 'Logs' },
      { key: 'managers', label: 'Managers' },
    ],
  },
];

export const ALL_PAGE_KEYS = ADMIN_PAGE_GROUPS.flatMap((g) => g.pages.map((p) => p.key));

export function getPageLabel(pageKey) {
  for (const group of ADMIN_PAGE_GROUPS) {
    const page = group.pages.find((p) => p.key === pageKey);
    if (page) return page.label;
  }
  return pageKey;
}

export function hasAdminPermission(user, permission) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.role !== 'manager') return false;

  let permissions = user.permissions;

  if (typeof permissions === 'string') {
    try {
      permissions = JSON.parse(permissions);
    } catch {
      permissions = [];
    }
  }

  return Array.isArray(permissions) && permissions.includes(permission);
}

export function canManageManagers(user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return hasAdminPermission(user, 'managers');
}
