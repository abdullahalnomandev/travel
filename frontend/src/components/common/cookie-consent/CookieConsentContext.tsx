'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  CONSENT_CATEGORIES,
  DEFAULT_CONSENT,
  hasOptionalConsentCategories,
  loadConsent,
  saveConsent,
} from '@/utils/cookieConsent';

const CookieConsentContext = createContext(null);

/**
 * Sitewide consent state: whether a decision has been made, the current
 * per-category values, and the banner/modal open flags. Mounted once in the
 * root layout so the banner, the preferences modal, the floating re-access
 * button, and the footer's "Cookie Preferences" link all share one source of
 * truth instead of drifting out of sync.
 */
export function CookieConsentProvider({ children }) {
  // null = no decision stored yet (banner must block and show).
  const [consent, setConsent] = useState(null);
  const [hydrated, setHydrated] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);

  // Reading localStorage can't happen during render without a server/client
  // mismatch (there's no localStorage during SSR) — this is exactly the case
  // an Effect is for: syncing with a browser-only external system once, after
  // mount.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConsent(loadConsent());
    setHydrated(true);
  }, []);

  const commit = (next) => {
    const saved = saveConsent(next);
    setConsent(saved);
    setPreferencesOpen(false);
  };

  const value = useMemo(
    () => ({
      // Avoid flashing the banner for a returning visitor while localStorage
      // is still being read on first paint.
      ready: hydrated,
      consent: consent ?? DEFAULT_CONSENT,
      hasDecided: consent !== null,
      showBanner: hydrated && consent === null && !preferencesOpen,
      preferencesOpen,
      openPreferences: () => setPreferencesOpen(true),
      closePreferences: () => setPreferencesOpen(false),
      acceptAll: () => {
        const next = { ...DEFAULT_CONSENT };
        for (const key of CONSENT_CATEGORIES.map((c) => c.key)) {
          if (key !== "necessary") next[key] = true;
        }
        commit(next);
      },
      rejectNonEssential: () => commit(DEFAULT_CONSENT),
      savePreferences: (categories) =>
        commit({ ...DEFAULT_CONSENT, ...categories }),
      hasOptionalCategories: hasOptionalConsentCategories(),
    }),
    [hydrated, consent, preferencesOpen],
  );

  return <CookieConsentContext.Provider value={value}>{children}</CookieConsentContext.Provider>;
}

export function useCookieConsent() {
  const context = useContext(CookieConsentContext);

  if (!context) {
    throw new Error('useCookieConsent must be used within a CookieConsentProvider');
  }

  return context;
}
