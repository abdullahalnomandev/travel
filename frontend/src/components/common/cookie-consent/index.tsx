'use client';

import CookieConsentBanner from './CookieConsentBanner';
import { CookieConsentProvider, useCookieConsent } from './CookieConsentContext';
import CookiePreferencesButton from './CookiePreferencesButton';
import CookiePreferencesModal from './CookiePreferencesModal';

export { CookieConsentProvider, useCookieConsent };

/** Everything the consent system renders, mounted once in the root layout. */
export function CookieConsentUI() {
  return (
    <>
      <CookieConsentBanner />
      <CookiePreferencesModal />
      <CookiePreferencesButton />
    </>
  );
}
