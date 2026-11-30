'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import {
  IconLayoutDashboard,
  IconTicket,
  IconHeart,
  IconReceipt,
  IconUserCircle,
  IconSettings,
  IconLogout,
  IconX,
  IconBell,
  IconStar,
} from '@tabler/icons-react';
import LogoutConfirmModal from '@/components/account/logout-confirm-modal';
import { useLogout } from '@/hooks/useLogout';

const navItems = [
  { label: 'Dashboard', href: '/user', icon: IconLayoutDashboard },
  { label: 'My Bookings', href: '/user/bookings', icon: IconTicket },
  { label: 'My Reviews', href: '/user/reviews', icon: IconStar },
  { label: 'Transactions', href: '/user/transactions', icon: IconReceipt },
  { label: 'Favorites', href: '/user/favorites', icon: IconHeart },
  { label: 'Notifications', href: '/user/notifications', icon: IconBell },
  { label: 'Profile', href: '/user/profile', icon: IconUserCircle },
  { label: 'Settings', href: '/user/settings', icon: IconSettings },
];

export default function UserSidebar({ isOpen = false, onClose = () => { } }) {
  const pathname = usePathname();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const { logout, loggingOut } = useLogout();

  const handleLogoutConfirm = async () => {
    await logout();
    setLogoutModalOpen(false);
  };



  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#f3f4f6]">
      {/* Logo */}
      <div className="flex items-center justify-between border-b border-black/10 px-6 py-3">
        <Link href="/" className="group flex items-center gap-3">
          <Image
            className="pointer-events-none w-10 sm:w-20"
            src="/logo.png"
            width={200}
            height={200}
            alt="Logo"
          />
        </Link>
        {/* Close button, mobile only */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="rounded-full p-1 text-black/50 transition-colors hover:bg-black/10 hover:text-black lg:hidden"
        >
          <IconX size={20} stroke={2} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
        {navItems.map(({ label, href, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${isActive
                ? 'bg-primary/15 text-primary'
                : 'text-black/70 hover:bg-black/5 hover:text-black'
                }`}
            >
              <Icon
                size={20}
                stroke={2}
                className={isActive ? 'text-primary' : 'text-black/40 group-hover:text-black'}
              />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="border-t border-black/10 px-3 py-4">
        <button
          type="button"
          onClick={() => setLogoutModalOpen(true)}
          className="group flex w-full items-center justify-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors bg-red-500/10 text-red-500 hover:bg-red-500/20"
        >
          <IconLogout size={20} stroke={2} className="text-red-500" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar — always visible */}
      <aside className="h-screen overflow-y-auto inset-y-0 left-0 z-40 hidden w-64 border-r border-black/10 lg:block ">
        {SidebarContent}
      </aside>

      {/* Mobile sidebar — drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
      >
        {/* Backdrop */}
        <div
          onClick={onClose}
          className={`fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'
            }`}
        />
        {/* Drawer */}
        <div
          className={`fixed inset-y-0 left-0 w-64 shadow-2xl transition-transform duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
        >
          {SidebarContent}
        </div>
      </div>

      <LogoutConfirmModal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={handleLogoutConfirm}
        loading={loggingOut}
        title="Log out of your account?"
        description="You'll need to sign in again to access your bookings and favorites."
      />
    </>
  );
}