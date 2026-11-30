'use client';

import React, { useState } from 'react';
import { IconMenu2, IconSearch } from '@tabler/icons-react';
import AdminUserAvatar from './admin-user-avatar';
import { useAdminAccess } from '@/hooks/useAdminAccess';
import NotificationBell from '@/components/notifications/NotificationBell';
import { usePathname } from 'next/navigation';
import { getAdminPageTitle } from '@/utils/adminPageTitle';
import { useAdminHeaderTitleOverride } from './admin-header-title';
import AdminProfileDrawer from './admin-profile-drawer';
import {
  AdminCommandPaletteTrigger,
  useAdminCommandPalette,
} from './admin-command-palette';
export default function AdminHeader({
  title,
  onMenuClick = () => {},
  sidebarCollapsed = false,
}) {
  const pathname = usePathname();
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false);
  const { user } = useAdminAccess();
  const titleOverride = useAdminHeaderTitleOverride();
  const headerTitle = title ?? titleOverride ?? getAdminPageTitle(pathname ?? '/admin');
  const { openPalette } = useAdminCommandPalette();

  return (
    <>
      <header
        className="admin-dashboard-header fixed top-0 z-50 backdrop-blur-md transition-[left,width] duration-300"
        data-nav-collapsed={sidebarCollapsed ? 'true' : 'false'}
      >
        <div className="flex h-full items-center justify-between gap-3 px-4 lg:px-10">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onMenuClick}
              aria-label="Open sidebar"
              className="admin-text-muted admin-interactive-hover inline-flex rounded-lg p-2 lg:hidden"
            >
              <IconMenu2 size={22} stroke={2} />
            </button>

            <h1 className="truncate text-xl font-bold tracking-tight text-[color:var(--admin-ink)] sm:text-2xl">
              {headerTitle}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={openPalette}
              aria-label="Search admin pages"
              className="admin-interactive-hover inline-flex rounded-lg p-2 md:hidden"
            >
              <IconSearch size={22} stroke={1.75} className="text-[color:var(--admin-ink-muted)]" />
            </button>
            <AdminCommandPaletteTrigger className="hidden md:flex" />
            <NotificationBell viewAllHref="/admin/notifications" />

            <button
              type="button"
              onClick={() => setProfileDrawerOpen(true)}
              aria-expanded={profileDrawerOpen}
              aria-haspopup="dialog"
              aria-label="Open account menu"
              className="admin-interactive-hover rounded-lg p-1"
            >
              <AdminUserAvatar user={user} size="sm" />
            </button>
          </div>
        </div>
      </header>

      <AdminProfileDrawer
        open={profileDrawerOpen}
        onClose={() => setProfileDrawerOpen(false)}
      />
    </>
  );
}
