'use client';

import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAdminAccess } from '@/hooks/useAdminAccess';
import {
  canAccessAdminPath,
  getFirstAllowedAdminPath,
} from '@/utils/adminAccess';

export default function AdminAccessGuard({ children }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, isLoading } = useAdminAccess();

  useEffect(() => {
    if (isLoading || !user) return;

    if (!canAccessAdminPath(user, pathname, searchParams)) {
      router.replace(getFirstAllowedAdminPath(user));
    }
  }, [user, isLoading, pathname, searchParams, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-500">
        Loading...
      </div>
    );
  }

  if (!canAccessAdminPath(user, pathname, searchParams)) {
    return null;
  }

  return children;
}
