'use client';

import { useEffect } from 'react';
import { toast } from 'react-toastify';
import { useAuthToken } from '@/hooks/useAuthToken';
import {
  connectNotificationSocket,
  disconnectNotificationSocket,
  onSocketConnectionChange,
} from '@/lib/notificationSocket';
import store from '@/redux/store/store';
import { apiSlice } from '@/redux/api/apiSlice';
import { showBrowserNotification } from '@/utils/browserNotifications';
import NotificationPermissionBanner from '@/components/notifications/NotificationPermissionBanner';
import { useGetNotificationPreferencesQuery } from '@/redux/fetures/notifications/notificationPreferencesApi';

function handleIncomingNotification(notification) {
  store.dispatch(
    apiSlice.util.invalidateTags([
      { type: 'notification', id: 'LIST' },
      { type: 'notification', id: 'UNREAD_COUNT' },
    ]),
  );

  const actionUrl = notification.action_url || null;

  showBrowserNotification({
    title: notification.title,
    body: notification.message,
    tag: `notification-${notification.id}`,
    actionUrl,
  });

  toast.info(
    <div>
      <p className="font-semibold">{notification.title}</p>
      <p className="text-sm opacity-90">{notification.message}</p>
    </div>,
    {
      autoClose: 5000,
      onClick: () => {
        if (actionUrl) {
          window.location.href = actionUrl;
        }
      },
    },
  );
}

export default function NotificationSocketProvider({ children }) {
  const { token, isReady } = useAuthToken();

  useGetNotificationPreferencesQuery(undefined, { skip: !token || !isReady });

  useEffect(() => {
    if (!isReady) {
      return undefined;
    }

    if (!token) {
      disconnectNotificationSocket();
      return undefined;
    }

    let cancelled = false;

    connectNotificationSocket(token, handleIncomingNotification).catch((error) => {
      if (!cancelled && process.env.NODE_ENV === 'development') {
        console.warn('[notifications] reverb connection failed:', error?.message || error);
      }
    });

    const unsubscribe = onSocketConnectionChange((connected) => {
      if (connected) {
        store.dispatch(
          apiSlice.util.invalidateTags([
            { type: 'notification', id: 'UNREAD_COUNT' },
          ]),
        );
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
      disconnectNotificationSocket();
    };
  }, [token, isReady]);

  return (
    <>
      {children}
      <NotificationPermissionBanner />
    </>
  );
}
