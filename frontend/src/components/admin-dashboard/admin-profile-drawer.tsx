'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { TablerIcon } from '@tabler/icons-react';
import {
  IconBell,
  IconLayoutDashboard,
  IconLogout,
  IconSearch,
  IconSettings,
  IconShieldLock,
  IconShoppingCart,
  IconUserCircle,
  IconUsers,
  IconWallet,
  IconWorldShare,
  IconX,
} from '@tabler/icons-react';
import LogoutConfirmModal from '@/components/account/logout-confirm-modal';
import { useLogout } from '@/hooks/useLogout';
import { useAdminAccess } from '@/hooks/useAdminAccess';
import {
  canSeeNavItem,
  getSettingsNavHref,
  shouldShowSettingsNav,
} from '@/utils/adminAccess';
import { formatRole, userDisplayFirstName } from '@/utils/auth';
import AdminUserAvatar from './admin-user-avatar';
import { useAdminCommandPalette } from './admin-command-palette';

type AdminProfileDrawerProps = {
  open: boolean;
  onClose: () => void;
};

type DrawerLink = {
  label: string;
  href: string;
  icon: TablerIcon;
};

type DrawerSection = {
  title: string;
  items: DrawerLink[];
};

function buildDrawerSections(user: ReturnType<typeof useAdminAccess>['user']): DrawerSection[] {
  if (!user) return [];

  const settingsHref = getSettingsNavHref(user);

  const account: DrawerLink[] = [];
  if (canSeeNavItem(user, { permission: 'dashboard' })) {
    account.push({
      label: 'Dashboard',
      href: '/admin',
      icon: IconLayoutDashboard,
    });
  }
  account.push({ label: 'Profile', href: '/admin/profile', icon: IconUserCircle });
  if (canSeeNavItem(user, { permission: 'dashboard' })) {
    account.push({
      label: 'Notifications',
      href: '/admin/notifications',
      icon: IconBell,
    });
  }
  if (shouldShowSettingsNav(user)) {
    account.push({
      label: 'Account settings',
      href: settingsHref,
      icon: IconSettings,
    });
    account.push({
      label: 'Security',
      href: '/admin/settings?tab=security',
      icon: IconShieldLock,
    });
  }

  const shortcuts: DrawerLink[] = [];
  if (canSeeNavItem(user, { permission: 'orders' })) {
    shortcuts.push({ label: 'Orders', href: '/admin/orders', icon: IconShoppingCart });
  }
  if (canSeeNavItem(user, { permission: 'payments' })) {
    shortcuts.push({ label: 'Wallet', href: '/admin/wallet', icon: IconWallet });
  }
  if (canSeeNavItem(user, { permission: 'customers' })) {
    shortcuts.push({ label: 'Customers', href: '/admin/customers', icon: IconUsers });
  }
  shortcuts.push({ label: 'Browse site', href: '/', icon: IconWorldShare });

  const sections: DrawerSection[] = [
    { title: 'Account', items: account },
    { title: 'Shortcuts', items: shortcuts },
  ];

  return sections.filter((section) => section.items.length > 0);
}

export default function AdminProfileDrawer({ open, onClose }: AdminProfileDrawerProps) {
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const { logout, loggingOut } = useLogout();
  const { user } = useAdminAccess();
  const { openPalette } = useAdminCommandPalette();

  const sections = useMemo(() => buildDrawerSections(user), [user]);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const handleLogoutClick = () => {
    onClose();
    setLogoutModalOpen(true);
  };

  const handleSearchClick = () => {
    onClose();
    window.requestAnimationFrame(() => openPalette());
  };

  const handleConfirmLogout = async () => {
    await logout();
    setLogoutModalOpen(false);
  };

  const navLinkClass =
    'admin-ripple-surface admin-text-muted flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors hover:bg-[var(--admin-bg-hover)] hover:text-[color:var(--admin-ink)]';

  return (
    <>
      <div
        className={`fixed inset-0 z-[80] transition-opacity duration-300 ease-out ${
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!open}
      >
        <button
          type="button"
          aria-label="Close profile panel"
          onClick={onClose}
          className="absolute inset-0 cursor-pointer bg-[#161c24]/40 backdrop-blur-[2px]"
        />

        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Account menu"
          className={`absolute inset-y-0 right-0 flex w-full max-w-[min(100vw,288px)] flex-col border-l border-[color:var(--admin-border)] bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[color:var(--admin-border)] px-3 py-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="admin-text-muted admin-interactive-hover rounded-lg p-1.5"
            >
              <IconX size={20} stroke={2} />
            </button>
            <button
              type="button"
              onClick={handleSearchClick}
              className="admin-text-muted admin-interactive-hover flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium"
            >
              <IconSearch size={16} stroke={2} />
              Search
            </button>
          </div>

          <div className="flex flex-1 flex-col overflow-y-auto px-4 pb-4 pt-3">
            <div className="flex items-center gap-3 border-b border-[color:var(--admin-border)] pb-4">
              <AdminUserAvatar user={user} size="md" />
              <div className="min-w-0 flex-1 text-left">
                <p className="truncate text-sm font-semibold text-[color:var(--admin-ink)]">
                  {userDisplayFirstName(user, user?.email) || 'Admin'}
                </p>
                <p className="truncate text-xs text-[color:var(--admin-ink-muted)]">
                  {user?.email || '—'}
                </p>
                {user?.role ? (
                  <p className="mt-0.5 truncate text-[10px] font-medium uppercase tracking-wide text-[color:var(--admin-ink-muted)]">
                    {formatRole(user.role)}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {sections.map((section) => (
                <div key={section.title}>
                  <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[color:var(--admin-ink-muted)]">
                    {section.title}
                  </p>
                  <nav className="space-y-0.5">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const isExternal = item.href === '/';
                      if (isExternal) {
                        return (
                          <a
                            key={item.href + item.label}
                            href={item.href}
                            onClick={onClose}
                            className={navLinkClass}
                          >
                            <Icon size={18} stroke={1.75} className="shrink-0 opacity-80" />
                            {item.label}
                          </a>
                        );
                      }
                      return (
                        <Link
                          key={item.href + item.label}
                          href={item.href}
                          onClick={onClose}
                          className={navLinkClass}
                        >
                          <Icon size={18} stroke={1.75} className="shrink-0 opacity-80" />
                          {item.label}
                        </Link>
                      );
                    })}
                  </nav>
                </div>
              ))}

              <div>
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[color:var(--admin-ink-muted)]">
                  Tools
                </p>
                <button type="button" onClick={handleSearchClick} className={`${navLinkClass} w-full`}>
                  <IconSearch size={18} stroke={1.75} className="shrink-0 opacity-80" />
                  Quick navigate
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-[color:var(--admin-border)] p-3">
            <button
              type="button"
              onClick={handleLogoutClick}
              className="admin-ripple-surface flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-red-50 py-2.5 text-[13px] font-semibold text-red-600 transition-colors hover:bg-red-100"
            >
              <IconLogout size={18} stroke={2} />
              Logout
            </button>
          </div>
        </aside>
      </div>

      <LogoutConfirmModal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        loading={loggingOut}
        title="Log out of admin panel?"
        description="You'll need to sign in again to access the dashboard and manage data."
      />
    </>
  );
}
