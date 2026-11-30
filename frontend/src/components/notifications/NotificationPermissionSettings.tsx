'use client';

import { IconBell, IconBellOff, IconAlertCircle } from '@tabler/icons-react';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-primary' : 'bg-black/15'}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`}
      />
    </button>
  );
}

const ROLE_CATEGORY_ITEMS = {
  user: [
    { key: 'booking_updates', label: 'Booking updates', desc: 'Confirmations, reminders, and status changes.' },
    { key: 'promotions', label: 'Promotions', desc: 'Discounts and limited-time offers.' },
    { key: 'newsletter', label: 'Newsletter', desc: 'Travel tips and account updates.' },
  ],
  admin: [
    { key: 'orders', label: 'Order alerts', desc: 'New orders and booking confirmations.' },
    { key: 'payments', label: 'Payment alerts', desc: 'Payments received and refunds issued.' },
    { key: 'reviews', label: 'Review alerts', desc: 'New customer reviews.' },
    { key: 'newsletter', label: 'Account updates', desc: 'Welcome messages and account notices.' },
  ],
};

export default function NotificationPermissionSettings({
  showCategoryToggles = true,
  role = 'user',
}) {
  const {
    isSupported,
    permission,
    preferences,
    requestPermission,
    setDesktopEnabled,
    updatePreference,
    isGranted,
    isDenied,
    syncPermission,
  } = useNotificationPermission();

  const desktopEnabled = preferences?.desktop_enabled !== false;

  const handleDesktopToggle = async () => {
    if (!desktopEnabled && !isGranted) {
      const result = await requestPermission();
      syncPermission();
      if (result !== 'granted') {
        return;
      }
    }

    await setDesktopEnabled(!desktopEnabled);
  };

  const categoryItems = ROLE_CATEGORY_ITEMS[role] ?? ROLE_CATEGORY_ITEMS.user;

  return (
    <div className="rounded-2xl shadow-[0_0px_30px_rgba(0,0,0,0.05)]">
      <div className="flex items-center gap-2 border-b border-black/10 px-6 py-5">
        <IconBell size={18} stroke={2} className="text-primary" />
        <h3 className="text-base font-semibold text-black">Notifications</h3>
      </div>

      <div className="divide-y divide-black/10">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-black">Desktop notifications</p>
              <p className="text-xs text-black/40">
                Show browser alerts for new notifications in real time.
              </p>
            </div>
            {isSupported ? (
              <Toggle
                checked={desktopEnabled && isGranted}
                onChange={handleDesktopToggle}
                label="Toggle desktop notifications"
              />
            ) : (
              <span className="text-xs text-black/40">Not supported</span>
            )}
          </div>

          {isSupported && isDenied && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
              <IconAlertCircle size={16} className="mt-0.5 shrink-0" />
              <p>
                Notifications are blocked in your browser. Open site settings and allow notifications for this site, then refresh.
              </p>
            </div>
          )}

          {isSupported && permission === 'default' && (
            <button
              type="button"
              onClick={requestPermission}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-xs font-semibold text-primary transition hover:bg-primary/15"
            >
              <IconBell size={14} />
              Enable browser permission
            </button>
          )}

          {isSupported && isGranted && desktopEnabled && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-600">
              <IconBell size={14} />
              Desktop notifications are enabled
            </p>
          )}

          {isSupported && isGranted && !desktopEnabled && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
              <IconBellOff size={14} />
              Permission granted — turn on the toggle above to receive alerts
            </p>
          )}
        </div>

        {showCategoryToggles && categoryItems.map(({ key, label, desc }) => (
          <div key={key} className="flex items-center justify-between gap-4 px-6 py-4">
            <div>
              <p className="text-sm font-medium text-black">{label}</p>
              <p className="text-xs text-black/40">{desc}</p>
            </div>
            <Toggle
              checked={preferences?.[key] !== false}
              onChange={(value) => updatePreference(key, value)}
              label={`Toggle ${label}`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
