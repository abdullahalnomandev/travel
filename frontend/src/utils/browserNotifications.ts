const BANNER_DISMISSED_KEY = 'notification_banner_dismissed';
const DESKTOP_PREF_CACHE_KEY = 'desktop_notifications_enabled';

export function isBrowserNotificationSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getBrowserNotificationPermission() {
  if (!isBrowserNotificationSupported()) {
    return 'unsupported';
  }

  return Notification.permission;
}

export async function requestBrowserNotificationPermission() {
  if (!isBrowserNotificationSupported()) {
    return 'unsupported';
  }

  if (Notification.permission === 'granted') {
    return 'granted';
  }

  if (Notification.permission === 'denied') {
    return 'denied';
  }

  return Notification.requestPermission();
}

export function cacheDesktopNotificationPreference(enabled) {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(DESKTOP_PREF_CACHE_KEY, enabled ? 'true' : 'false');
}

export function shouldShowDesktopNotification() {
  if (!isBrowserNotificationSupported()) {
    return false;
  }

  if (Notification.permission !== 'granted') {
    return false;
  }

  if (typeof window === 'undefined') {
    return false;
  }

  return localStorage.getItem(DESKTOP_PREF_CACHE_KEY) !== 'false';
}

export function showBrowserNotification({
  title,
  body,
  tag,
  actionUrl,
  onClick,
}) {
  if (!shouldShowDesktopNotification()) {
    return null;
  }

  const notification = new Notification(title, {
    body,
    tag: tag || title,
    icon: '/nordova-travels.logo.svg',
    badge: '/nordova-travels.logo.svg',
  });

  notification.onclick = (event) => {
    event.preventDefault();
    window.focus();

    if (actionUrl) {
      window.location.href = actionUrl;
    }

    onClick?.();
    notification.close();
  };

  return notification;
}

export function isNotificationBannerDismissed() {
  if (typeof window === 'undefined') {
    return true;
  }

  return localStorage.getItem(BANNER_DISMISSED_KEY) === '1';
}

export function dismissNotificationBanner() {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(BANNER_DISMISSED_KEY, '1');
}

export function resetNotificationBannerDismissal() {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem(BANNER_DISMISSED_KEY);
}
