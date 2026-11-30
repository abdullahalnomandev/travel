'use client';

import { IconBell, IconBellOff, IconX } from '@tabler/icons-react';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';
import {
  dismissNotificationBanner,
  isNotificationBannerDismissed,
} from '@/utils/browserNotifications';
import { useAuthToken } from '@/hooks/useAuthToken';
import { useEffect, useState } from 'react';

export default function NotificationPermissionBanner() {
  const { token } = useAuthToken();
  const {
    isSupported,
    permission,
    requestPermission,
    isGranted,
    isDenied,
  } = useNotificationPermission();
  const [visible, setVisible] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);

  useEffect(() => {
    if (!token || !isSupported || isGranted || isDenied || isNotificationBannerDismissed()) {
      setVisible(false);
      return;
    }

    setVisible(permission === 'default');
  }, [token, isSupported, isGranted, isDenied, permission]);

  if (!visible) {
    return null;
  }

  const handleEnable = async () => {
    setIsRequesting(true);
    try {
      await requestPermission();
    } finally {
      setIsRequesting(false);
      setVisible(false);
    }
  };

  const handleDismiss = () => {
    dismissNotificationBanner();
    setVisible(false);
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[120] mx-auto max-w-lg sm:left-auto">
      <div className="flex items-start gap-3 rounded-2xl border border-[#111c3f]/15 bg-white p-4 shadow-[0_12px_40px_rgba(17,28,63,0.15)]">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100">
          <IconBell size={20} className="text-zinc-900" aria-hidden />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900">Enable notifications</p>
          <p className="mt-1 text-xs leading-relaxed text-gray-500">
            Get instant alerts for bookings, payments, and important updates — even when this tab is in the background.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleEnable}
              disabled={isRequesting}
              className="shrink-0 rounded-full bg-zinc-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRequesting ? 'Enabling…' : 'Allow notifications'}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="rounded-full px-4 py-2 text-xs font-semibold text-gray-500 transition hover:bg-gray-100"
            >
              Not now
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss"
          className="shrink-0 rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
        >
          <IconX size={16} />
        </button>
      </div>
    </div>
  );
}
