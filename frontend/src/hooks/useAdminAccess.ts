'use client';

import { useEffect } from 'react';
import { useGetMeQuery } from '@/redux/fetures/auth/profile';
import { getStoredUser, syncUserToStorage } from '@/utils/auth';
import { hasAdminPermission, canManageManagers } from '@/utils/adminManagers';
import { useAuthToken } from '@/hooks/useAuthToken';

export function useAdminAccess() {
  const { token, isReady } = useAuthToken();
  const { data, isLoading, isFetching } = useGetMeQuery(undefined, { skip: !token });
  const user = token ? (data?.user ?? getStoredUser()) : null;

  useEffect(() => {
    if (data?.user) {
      syncUserToStorage(data.user);
    }
  }, [data?.user]);

  return {
    user,
    token,
    isReady,
    isLoading: !isReady || (Boolean(token) && (isLoading || isFetching)),
    hasPermission: (permission) => hasAdminPermission(user, permission),
    canManageManagers: canManageManagers(user),
  };
}
