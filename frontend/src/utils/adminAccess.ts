import { hasAdminPermission } from '@/utils/adminManagers';

/** Hidden from admin settings UI (data/API unchanged). */
export const ADMIN_SETTINGS_TABS_HIDDEN = new Set(['general', 'payments', 'danger']);

export const ADMIN_SETTINGS_TAB_PERMISSIONS = {
  general: 'settings',
  business: 'settings',
  payments: 'settings',
  notifications: 'settings',
  security: null,
  seo: 'settings',
  danger: 'settings',
};

const ADMIN_ROUTE_PERMISSIONS = [
  { prefix: '/admin/analytics', permission: 'analytics' },
  { prefix: '/admin/orders', permission: 'orders' },
  { prefix: '/admin/payments', permission: 'payments' },
  { prefix: '/admin/coupons', permission: 'coupons' },
  { prefix: '/admin/tours', permission: 'tours' },
  { prefix: '/admin/categories', permission: 'tours' },
  { prefix: '/admin/bokun', permission: 'tours' },
  { prefix: '/admin/reviews', permission: 'reviews' },
  { prefix: '/admin/blog', permission: 'blog' },
  { prefix: '/admin/customers', permission: 'customers' },
  { prefix: '/admin/messages', permission: 'messages' },
  { prefix: '/admin/newsletter', permission: 'newsletter' },
  { prefix: '/admin/logs', permission: 'logs' },
  { prefix: '/admin/managers', permission: 'managers' },
  { prefix: '/admin/notifications', permission: 'dashboard' },
  { prefix: '/admin/profile', permission: null },
  { prefix: '/admin/settings', permission: 'settings' },
  { prefix: '/admin', permission: 'dashboard', exact: true },
];

const FALLBACK_ADMIN_PATHS = [
  '/admin',
  '/admin/analytics',
  '/admin/orders',
  '/admin/payments',
  '/admin/coupons',
  '/admin/tours',
  '/admin/categories',
  '/admin/bokun',
  '/admin/reviews',
  '/admin/blog',
  '/admin/customers',
  '/admin/messages',
  '/admin/newsletter',
  '/admin/managers',
  '/admin/settings',
  '/admin/logs',
];

export function canAccessAdminArea(user) {
  return user?.role === 'admin' || user?.role === 'manager';
}

export function canAccessSettingsTab(user, tabKey) {
  if (ADMIN_SETTINGS_TABS_HIDDEN.has(tabKey)) return false;
  const permission = ADMIN_SETTINGS_TAB_PERMISSIONS[tabKey];
  if (!permission) return true;
  return hasAdminPermission(user, permission);
}

export function getVisibleSettingsTabs(user, tabs) {
  return tabs.filter((tab) => canAccessSettingsTab(user, tab.key));
}

export function getPermissionForAdminPath(pathname, searchParams) {
  if (pathname.startsWith('/admin/settings')) {
    const tab = searchParams?.get?.('tab');

    if (tab === 'security') {
      return null;
    }

    if (tab && ADMIN_SETTINGS_TAB_PERMISSIONS[tab]) {
      return ADMIN_SETTINGS_TAB_PERMISSIONS[tab];
    }

    return 'settings';
  }

  for (const route of ADMIN_ROUTE_PERMISSIONS) {
    if (route.exact) {
      if (pathname === route.prefix) {
        return route.permission;
      }
      continue;
    }

    if (pathname === route.prefix || pathname.startsWith(`${route.prefix}/`)) {
      return route.permission;
    }
  }

  return null;
}

export function canAccessAdminPath(user, pathname, searchParams) {
  if (!canAccessAdminArea(user)) {
    return false;
  }

  if (pathname.startsWith('/admin/settings')) {
    const tab = searchParams?.get?.('tab');
    if (!tab) {
      return hasAdminPermission(user, 'settings');
    }
    return canAccessSettingsTab(user, tab);
  }

  const permission = getPermissionForAdminPath(pathname, searchParams);

  if (!permission) {
    return true;
  }

  return hasAdminPermission(user, permission);
}

export function getFirstAllowedAdminPath(user) {
  if (!user) return '/';

  for (const path of FALLBACK_ADMIN_PATHS) {
    if (canAccessAdminPath(user, path, null)) {
      return path;
    }
  }

  if (user.role === 'manager') {
    return '/admin/settings?tab=security';
  }

  return '/';
}

export function shouldShowSettingsNav(user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (hasAdminPermission(user, 'settings')) return true;
  return user.role === 'manager';
}

export function canSeeManagersNav(user) {
  return hasAdminPermission(user, 'managers');
}

export function canSeeNavItem(user, item) {
  if (!user) return false;

  if (item.permission === null) {
    return true;
  }

  if (typeof item.canAccess === 'function') {
    return item.canAccess(user);
  }

  if (!item.permission) {
    return true;
  }

  return hasAdminPermission(user, item.permission);
}

export function getVisibleAdminNavSections(user, sections) {
  if (!user) return [];

  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => canSeeNavItem(user, item)),
    }))
    .filter((section) => section.items.length > 0);
}

export function getSettingsNavHref(user) {
  return hasAdminPermission(user, 'settings')
    ? '/admin/settings'
    : '/admin/settings?tab=security';
}
