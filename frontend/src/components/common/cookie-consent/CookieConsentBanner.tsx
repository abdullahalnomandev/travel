'use client';

import { IconCookie } from '@tabler/icons-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCookieConsent } from './CookieConsentContext';

/**
 * Blocks nothing itself (there's no tracking script to block yet — see
 * cookieConsent.js) but is the visible half of the requirement: it must
 * appear before any non-essential cookie could be set, and it must offer
 * Accept All / Reject Non-Essential / Manage Preferences with equal
 * prominence — no dark patterns favoring "Accept".
 */
const equalChoiceClass =
  'cursor-pointer rounded-full border border-[var(--ink)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-zinc-50';
const secondaryActionClass =
  'cursor-pointer rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 transition hover:border-gray-300 hover:text-gray-900';

export default function CookieConsentBanner() {
  const { showBanner, acceptAll, rejectNonEssential, openPreferences } = useCookieConsent();
  const pathname = usePathname();
  const lang = pathname.split('/').filter(Boolean)[0] || 'en';
  const cookiePolicyHref = `/${lang}/legal/cookies`;

  if (!showBanner) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-[300] px-4 pb-4 sm:px-6"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-4 rounded-2xl border border-black/5 bg-white p-5 shadow-[0_20px_50px_-16px_rgba(15,23,42,0.35)] sm:flex-row sm:items-center sm:p-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/5 text-[var(--ink)]">
          <IconCookie className="h-5 w-5" stroke={1.75} />
        </span>

        <p className="flex-1 text-sm leading-relaxed text-gray-600">
          We use strictly necessary cookies to run this site and, only with your consent, optional
          cookies for functional features, analytics, or marketing.{' '}
          See our{' '}
          <Link href={cookiePolicyHref} className="font-semibold text-[var(--ink)] hover:opacity-80">
            Cookie Policy
          </Link>{' '}
          for details.
        </p>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <button type="button" onClick={openPreferences} className={secondaryActionClass}>
            Manage Preferences
          </button>
          <button type="button" onClick={rejectNonEssential} className={equalChoiceClass}>
            Reject Non-Essential
          </button>
          <button type="button" onClick={acceptAll} className={equalChoiceClass}>
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
