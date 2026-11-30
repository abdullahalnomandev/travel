'use client';

import { IconBell, IconBellOff } from '@tabler/icons-react';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';

export default function NotificationPermissionPrompt({ compact = false }) {
  const {
    isSupported,
    isGranted,
    isDenied,
    permission,
    requestPermission,
    setDesktopEnabled,
    preferences,
  } = useNotificationPermission();

  if (!isSupported) {
    return null;
  }

  const desktopEnabled = preferences?.desktop_enabled !== false;

  if (isGranted && desktopEnabled) {
    return null;
  }

  if (isDenied) {
    if (compact) {
      return (
        <div className="border-b border-black/10 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Notifications blocked in browser settings.
        </div>
      );
    }

    return null;
  }

  const handleEnable = async () => {
    await setDesktopEnabled(true);
  };

  if (compact) {
    return (
      <div className="border-b border-black/10 bg-zinc-50 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-black/70">
            <IconBellOff size={14} className="text-zinc-900" />
            <span>Enable desktop alerts</span>
          </div>
          <button
            type="button"
            onClick={handleEnable}
            className="shrink-0 rounded-full bg-zinc-900 px-3 py-1 text-[11px] font-semibold text-white hover:bg-zinc-800"
          >
            Allow
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
      <div className="flex items-start gap-3">
        <IconBell size={18} className="mt-0.5 text-zinc-900" aria-hidden />
        <div className="flex-1">
          <p className="text-sm font-semibold text-gray-900">Enable desktop notifications</p>
          <p className="mt-1 text-xs text-gray-500">
            {permission === 'default'
              ? 'Allow your browser to show alerts when new notifications arrive.'
              : 'Turn on desktop alerts in your notification settings.'}
          </p>
          <button
            type="button"
            onClick={permission === 'default' ? requestPermission : handleEnable}
            className="mt-3 rounded-full bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            Enable notifications
          </button>
        </div>
      </div>
    </div>
  );
}
