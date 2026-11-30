'use client';

import { useAdminAccess } from '@/hooks/useAdminAccess';
import {
  getFirstAllowedAdminPath,
  getSettingsNavHref,
  getVisibleAdminNavSections,
  shouldShowSettingsNav,
} from '@/utils/adminAccess';
import {
  IconPlugConnected,
  IconTags,
  IconStar,
  IconDiscount2,
  IconLayoutDashboard,
  IconMap,
  IconShoppingCart,
  IconReceiptRefund,
  IconUsers,
  IconWallet,
  IconWorldShare,
  IconArticle,
  IconMessage,
  IconMail,
  IconSettings,
  IconX,
} from '@tabler/icons-react';
import Link from 'next/link';
import AdminSidebarLogo from './admin-sidebar-logo';
import AdminNavToggle from './admin-nav-toggle';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useMemo } from 'react';
import { ADMIN_TOURS_SECTION_LABEL } from '@/utils/adminToursLabel';

export const ADMIN_NAV_SECTIONS = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', href: '/admin', icon: IconLayoutDashboard, permission: 'dashboard' },
      // { label: 'Analytics', href: '/admin/analytics', icon: IconChartBar, permission: 'analytics' },
      // { label: 'Notifications', href: '/admin/notifications', icon: IconBell, permission: 'dashboard' },
    ],
  },
  {
    title: 'Sales',
    items: [
      { label: 'Orders', href: '/admin/orders', icon: IconShoppingCart, permission: 'orders' },
      { label: 'Refund Requests', href: '/admin/refund-requests', icon: IconReceiptRefund, permission: 'orders' },
      { label: 'Wallet', href: '/admin/wallet', icon: IconWallet, permission: 'payments' },
      { label: 'Coupons', href: '/admin/coupons', icon: IconDiscount2, permission: 'coupons' },
    ],
  },
  {
    title: 'Catalog',
    items: [
      { label: ADMIN_TOURS_SECTION_LABEL, href: '/admin/tours', icon: IconMap, permission: 'tours' },
      { label: 'Categories', href: '/admin/categories', icon: IconTags, permission: 'tours' },
      { label: 'Reviews', href: '/admin/reviews', icon: IconStar, permission: 'reviews' },
      { label: 'Bókun', href: '/admin/bokun', icon: IconPlugConnected, permission: 'tours' },
      { label: 'Blog', href: '/admin/blog', icon: IconArticle, permission: 'blog' },
      // Site pages CMS — re-enable when admin editor is ready
      // { label: 'Site pages', href: '/admin/site-pages', icon: IconFileText, permission: 'dashboard' },
    ],
  },
  {
    title: 'People',
    items: [
      { label: 'Customers', href: '/admin/customers', icon: IconUsers, permission: 'customers' },
      { label: 'Support Messages', href: '/admin/messages', icon: IconMessage, permission: 'messages' },
      { label: 'Newsletter', href: '/admin/newsletter', icon: IconMail, permission: 'newsletter' },
      // {
      //   label: 'Managers',
      //   href: '/admin/managers',
      //   icon: IconUserShield,
      //   permission: 'managers',
      // },
    ],
  },
  {
    title: 'System',
    items: [
      {
        label: 'Settings',
        href: '/admin/settings',
        icon: IconSettings,
        canAccess: (user) => shouldShowSettingsNav(user),
        resolveHref: (user) => getSettingsNavHref(user),
      },
      // { label: 'Logs', href: '/admin/logs', icon: IconBug, permission: 'logs' },
      { label: 'Browse Site', href: '/', icon: IconWorldShare, permission: null },
    ],
  },
];

function getItemHref(item, user) {
  if (item.resolveHref) {
    return item.resolveHref(user);
  }
  return item.href;
}

function NavSkeleton({ collapsed = false }) {
  return (
    <div className={`space-y-6 py-4 ${collapsed ? 'px-2' : 'px-4'}`}>
      {[1, 2, 3].map((section) => (
        <div key={section} className="space-y-2">
          {!collapsed && <div className="h-3 w-20 animate-pulse rounded bg-[var(--admin-bg-hover)]" />}
          {[1, 2].map((item) => (
            <div
              key={item}
              className={`animate-pulse rounded-lg bg-[var(--admin-bg-hover)] ${collapsed ? 'mx-auto h-11 w-11' : 'h-11'}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function AdminSidebarContent({ onClose, collapsed = false, showMobileClose = false }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, isLoading } = useAdminAccess();

  const visibleSections = useMemo(
    () => getVisibleAdminNavSections(user, ADMIN_NAV_SECTIONS),
    [user]
  );

  const homeHref = useMemo(() => getFirstAllowedAdminPath(user), [user]);

  const isActive = (href) => {
    if (href === '/admin') return pathname === '/admin';
    if (href.includes('tab=security')) {
      return pathname === '/admin/settings' && searchParams.get('tab') === 'security';
    }
    const baseHref = href.split('?')[0];
    return pathname === baseHref || pathname.startsWith(`${baseHref}/`);
  };

  const logoBlock = (
    <AdminSidebarLogo href={homeHref} collapsed={collapsed} onNavigate={onClose} />
  );

  return (
    <div className="flex h-full flex-col admin-dashboard-surface">
      {showMobileClose && !collapsed ? (
        <div className="admin-sidebar-brand shrink-0 gap-3 px-4">
          <div className="min-w-0 flex-1">{logoBlock}</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="admin-text-muted admin-interactive-hover -mr-1 shrink-0 rounded-lg p-1.5"
          >
            <IconX size={22} stroke={2} />
          </button>
        </div>
      ) : (
        <div className={`admin-sidebar-brand shrink-0 ${collapsed ? 'px-3' : 'px-5'}`}>
          {logoBlock}
        </div>
      )}

      <nav className="admin-dashboard-nav-scroll flex-1 overflow-y-auto px-2 pb-6">
        {isLoading ? (
          <NavSkeleton collapsed={collapsed} />
        ) : (
          <div className="space-y-1 py-2">
            {visibleSections.map((section, sectionIndex) => (
              <div key={section.title} className="px-2">
                {!collapsed && (
                  <p
                    className={`admin-nav-section-label cursor-default px-3 pb-2 ${showMobileClose && sectionIndex === 0 ? 'pt-2' : 'pt-4'
                      }`}
                  >
                    {section.title}
                  </p>
                )}
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const { label, icon: Icon } = item;
                    const href = getItemHref(item, user);
                    const active = isActive(href);

                    return (
                      <Link
                        key={`${label}-${href}`}
                        href={href}
                        onClick={onClose}
                        target={label === 'Browse Site' ? '_blank' : undefined}
                        title={collapsed ? label : undefined}
                        className={`admin-nav-link group flex min-h-[44px] items-center rounded-lg text-sm font-medium ${collapsed ? 'justify-center px-0' : 'gap-3 py-1 pl-3 pr-2'
                          } ${active ? 'admin-nav-link--active' : ''}`}
                      >
                        <Icon
                          size={22}
                          stroke={1.75}
                          className={`admin-nav-icon shrink-0 ${active ? '' : 'text-[color:var(--admin-ink-muted)]'
                            }`}
                        />
                        {!collapsed && <span className="truncate capitalize">{label}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </nav>
    </div>
  );
}

export default function AdminSidebar({
  isOpen = false,
  onClose = () => { },
  collapsed = false,
  onToggleCollapsed = () => { },
}) {
  const navWidth = collapsed ? 'var(--admin-nav-mini-width)' : 'var(--admin-nav-width)';

  const sidebar = (
    <Suspense
      fallback={
        <div className="flex h-full flex-col admin-dashboard-surface">
          <NavSkeleton collapsed={collapsed} />
        </div>
      }
    >
      <AdminSidebarContent onClose={onClose} collapsed={collapsed} />
    </Suspense>
  );

  return (
    <>
      <nav
        className="pointer-events-none fixed inset-y-0 left-0 z-[52] hidden shrink-0 transition-[width] duration-300 lg:block"
        style={{ width: navWidth }}
        aria-label="Admin navigation"
      >
        <div
          className="admin-dashboard-nav-panel pointer-events-auto fixed inset-y-0 left-0 flex flex-col admin-dashboard-surface transition-[width] duration-300"
          style={{ width: navWidth }}
        >
          <AdminNavToggle collapsed={collapsed} onToggle={onToggleCollapsed} />
          {sidebar}
        </div>
      </nav>

      <div
        className={`fixed inset-0 z-[70] lg:hidden ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
        aria-hidden={!isOpen}
      >
        <button
          type="button"
          aria-label="Close sidebar overlay"
          onClick={onClose}
          className={`absolute inset-0 bg-[#161c24]/60 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'
            }`}
        />
        <div
          role="dialog"
          aria-modal="true"
          className={`admin-dashboard-nav-panel absolute inset-y-0 left-0 flex w-[min(280px,88vw)] flex-col admin-dashboard-surface shadow-xl transition-transform duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
        >
          <Suspense
            fallback={
              <div className="flex h-full flex-col admin-dashboard-surface">
                <NavSkeleton />
              </div>
            }
          >
            <AdminSidebarContent onClose={onClose} collapsed={false} showMobileClose />
          </Suspense>
        </div>
      </div>
    </>
  );
}
