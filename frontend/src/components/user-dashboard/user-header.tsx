'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  IconMenu2,
  IconUserCircle,
  IconSettings,
  IconLogout,
  IconChevronDown,
} from '@tabler/icons-react';
import LogoutConfirmModal from '@/components/account/logout-confirm-modal';
import NotificationBell from '@/components/notifications/NotificationBell';
import { useLogout } from '@/hooks/useLogout';

export default function UserHeader({ title = 'Dashboard', onMenuClick = () => { } }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const { logout, loggingOut } = useLogout();
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogoutClick = () => {
    setProfileOpen(false);
    setLogoutModalOpen(true);
  };

  const handleConfirmLogout = async () => {
    await logout();
    setLogoutModalOpen(false);
  };

  return (
    <header className="sticky top-0 z-20 border-b border-black/10 bg-[#f9fafb] ">
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open sidebar"
            className="rounded-full p-1.5 text-black/70 transition-colors hover:bg-black/10 hover:text-black lg:hidden"
          >
            <IconMenu2 size={22} stroke={2} />
          </button>
          <h1 className="text-lg font-semibold text-primary">{title}</h1>
        </div>

        <div className="flex items-center gap-4">
          <NotificationBell viewAllHref="/user/notifications" />

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-black/5"
            >
              <IconUserCircle size={30} stroke={1.5} className="text-black/80" />
              <IconChevronDown
                size={16}
                stroke={2}
                className={`text-black/50 transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''
                  }`}
              />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-black/10 bg-white shadow-2xl">
                <Link
                  href="/user/profile"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-4 py-3 text-sm text-black/70 transition-colors hover:bg-primary/10 hover:text-primary"
                >
                  <IconUserCircle size={18} stroke={2} />
                  Profile
                </Link>
                <Link
                  href="/user/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-4 py-3 text-sm text-black/70 transition-colors hover:bg-primary/10 hover:text-primary"
                >
                  <IconSettings size={18} stroke={2} />
                  Settings
                </Link>
                <button
                  type="button"
                  onClick={handleLogoutClick}
                  className="flex w-full items-center gap-2 border-t border-black/10 px-4 py-3 text-sm text-black/70 transition-colors hover:bg-red-500/10 hover:text-red-500"
                >
                  <IconLogout size={18} stroke={2} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <LogoutConfirmModal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        loading={loggingOut}
        title="Log out of your account?"
        description="You'll need to sign in again to access your bookings and settings."
      />
    </header>
  );
}
