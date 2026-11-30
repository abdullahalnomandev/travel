'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { IconLoader2 } from '@tabler/icons-react';
import UserSidebar from './user-sidebar';
import UserHeader from './user-header';
import { useAuthToken } from '@/hooks/useAuthToken';
import { useGetMeQuery } from '@/redux/fetures/auth/profile';

export default function UserDashboardShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();
  const { token, isReady } = useAuthToken();
  const { isLoading, isFetching } = useGetMeQuery(undefined, { skip: !token });

  useEffect(() => {
    if (!isReady) return;

    if (!token) {
      router.replace('/');
    }
  }, [isReady, token, router]);

  if (!isReady || !token || isLoading || isFetching) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <IconLoader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-gray-500">Loading your account...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start relative">
      <div className="sticky top-0 z-40">
        <UserSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </div>
      <div className="w-full">
        <UserHeader onMenuClick={() => setSidebarOpen(true)} />
        <div className="p-5 lg:p-10">{children}</div>
      </div>
    </div>
  );
}
