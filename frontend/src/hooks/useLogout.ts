'use client';

import { useState } from 'react';
import { useLogoutMutation } from '@/redux/fetures/auth/settings';
import { publicHomePath } from '@/lib/auth/paths';
import { clearAuthSession, getStoredToken } from '@/utils/auth';

/** Set before redirect so admin shell does not send users to `/login`. */
export const LOGOUT_REDIRECT_KEY = 'auth_logout_redirect';

export function useLogout(redirectTo = publicHomePath()) {
  const [logoutApi] = useLogoutMutation();
  const [loggingOut, setLoggingOut] = useState(false);

  const logout = async () => {
    setLoggingOut(true);

    try {
      if (getStoredToken()) {
        try {
          await logoutApi().unwrap();
        } catch {
          // Clear local session even if the API call fails.
        }
      }

      if (typeof window !== 'undefined') {
        sessionStorage.setItem(LOGOUT_REDIRECT_KEY, redirectTo);
        clearAuthSession();
        window.location.replace(redirectTo);
      }
      return;
    } finally {
      setLoggingOut(false);
    }
  };

  return { logout, loggingOut };
}
