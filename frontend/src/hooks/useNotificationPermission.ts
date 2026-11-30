'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  getBrowserNotificationPermission,
  isBrowserNotificationSupported,
  requestBrowserNotificationPermission,
  cacheDesktopNotificationPreference,
} from '@/utils/browserNotifications';
import {
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} from '@/redux/fetures/notifications/notificationPreferencesApi';
import { useAuthToken } from '@/hooks/useAuthToken';

export function useNotificationPermission() {
  const { token } = useAuthToken();
  const [permission, setPermission] = useState('default');
  const { data: preferences } = useGetNotificationPreferencesQuery(undefined, { skip: !token });
  const [updatePreferences] = useUpdateNotificationPreferencesMutation();

  useEffect(() => {
    setPermission(getBrowserNotificationPermission());
  }, []);

  const syncPermission = useCallback(() => {
    setPermission(getBrowserNotificationPermission());
  }, []);

  const requestPermission = useCallback(async () => {
    const result = await requestBrowserNotificationPermission();
    setPermission(result);

    if (result === 'granted' && token) {
      cacheDesktopNotificationPreference(true);
      try {
        await updatePreferences({ desktop_enabled: true }).unwrap();
      } catch {
        // ignore
      }
    }

    return result;
  }, [token, updatePreferences]);

  const setDesktopEnabled = useCallback(async (enabled) => {
    cacheDesktopNotificationPreference(enabled);

    if (enabled && permission !== 'granted') {
      const result = await requestPermission();
      if (result !== 'granted') {
        cacheDesktopNotificationPreference(false);
        return result;
      }
    }

    if (token) {
      try {
        await updatePreferences({ desktop_enabled: enabled }).unwrap();
      } catch {
        // ignore
      }
    }

    return permission;
  }, [permission, requestPermission, token, updatePreferences]);

  const updatePreference = useCallback(async (key, value) => {
    if (!token) return;

    try {
      await updatePreferences({ [key]: value }).unwrap();
    } catch {
      // ignore
    }
  }, [token, updatePreferences]);

  return {
    isSupported: isBrowserNotificationSupported(),
    permission,
    preferences: preferences ?? null,
    syncPermission,
    requestPermission,
    setDesktopEnabled,
    updatePreference,
    isGranted: permission === 'granted',
    isDenied: permission === 'denied',
    isDefault: permission === 'default',
  };
}
