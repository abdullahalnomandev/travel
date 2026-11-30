'use client';

import { IconCookie } from '@tabler/icons-react';
import { useCookieConsent } from './CookieConsentContext';

/**
 * Persistent bottom-corner re-access point, as required alongside the
 * footer link — only appears once a decision has been made (before that,
 * the banner itself is the re-access point, so both showing at once would
 * be redundant).
 */
export default function CookiePreferencesButton() {
  const { hasDecided, showBanner, openPreferences } = useCookieConsent();

  if (!hasDecided || showBanner) return null;

  return (
    <button
      type="button"
      onClick={openPreferences}
      aria-label="Cookie Preferences"
      title="Cookie Preferences"
      className="fixed bottom-4 left-4 z-[290] flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-gray-900 text-white shadow-[0_10px_24px_-8px_rgba(15,23,42,0.5)] transition hover:bg-gray-800"
    >
      <IconCookie className="h-5 w-5" stroke={1.75} />
    </button>
  );
}
