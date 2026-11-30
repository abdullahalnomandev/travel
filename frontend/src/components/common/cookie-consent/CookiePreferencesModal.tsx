'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { IconX } from '@tabler/icons-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { getConsentCategoriesForUi } from '@/utils/cookieConsent';
import { useCookieConsent } from './CookieConsentContext';

const equalChoiceClass =
  'cursor-pointer rounded-full border border-[var(--ink)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-zinc-50';
const saveChoiceClass =
  'cursor-pointer rounded-full border border-[var(--ink)] bg-[var(--ink)] px-5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800';

/** Matches transfer checkout / account notification switches (white knob, zinc track). */
function Toggle({ checked, disabled, onChange, label }) {
  const on = checked || (disabled && checked);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={cn(
        'inline-flex h-6 w-11 shrink-0 items-center rounded-full border-0 p-0.5 shadow-none outline-none ring-0 transition-[background-color,opacity] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2',
        on ? 'bg-zinc-900' : 'bg-zinc-300',
        disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'pointer-events-none block h-5 w-5 shrink-0 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out',
          on ? 'translate-x-5' : 'translate-x-0',
        )}
      />
      <span className="sr-only">{on ? 'On' : 'Off'}</span>
    </button>
  );
}

/**
 * "Manage Preferences" breakdown. Every non-essential toggle starts OFF
 * (mirrors whatever's already saved — nothing is pre-ticked on a first
 * visit) and only takes effect when the visitor explicitly saves.
 */
export default function CookiePreferencesModal() {
  const {
    preferencesOpen,
    closePreferences,
    consent,
    hasDecided,
    savePreferences,
    acceptAll,
    rejectNonEssential,
  } = useCookieConsent();
  const pathname = usePathname();
  const lang = pathname.split('/').filter(Boolean)[0] || 'en';
  const cookiePolicyHref = `/${lang}/legal/cookies`;
  const categories = getConsentCategoriesForUi();
  const [draft, setDraft] = useState(consent);
  // Reset the draft to the saved consent right as the modal opens, without a
  // useEffect: adjusting state during render (React's sanctioned pattern for
  // "reset when a prop changes") avoids an extra commit-then-effect cycle.
  const [wasOpen, setWasOpen] = useState(preferencesOpen);

  if (preferencesOpen !== wasOpen) {
    setWasOpen(preferencesOpen);

    if (preferencesOpen) setDraft(consent);
  }

  if (!preferencesOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[310] flex items-end justify-center px-4 pb-4 sm:items-center sm:pb-0">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={hasDecided ? closePreferences : undefined}
      />

      <div className="relative flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <p className="text-sm font-bold text-gray-900">Cookie Preferences</p>
            <p className="mt-1 text-xs text-gray-400">
              Choose which categories we&apos;re allowed to use. You can change this anytime.
            </p>
          </div>
          {hasDecided ? (
            <button
              type="button"
              onClick={closePreferences}
              aria-label="Close"
              className="cursor-pointer rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
            >
              <IconX className="h-5 w-5" />
            </button>
          ) : null}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="flex flex-col divide-y divide-gray-100">
            {categories.map((category) => (
              <div key={category.key} className="flex items-start justify-between gap-4 py-4 first:pt-0">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">
                    {category.label}
                    {category.locked ? (
                      <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-400">
                        Always active
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-gray-500">{category.description}</p>
                </div>
                <Toggle
                  checked={category.locked ? true : Boolean(draft?.[category.key])}
                  disabled={category.locked}
                  label={category.label}
                  onChange={(value) => setDraft({ ...draft, [category.key]: value })}
                />
              </div>
            ))}
          </div>

          <p className="mt-4 text-xs text-gray-400">
            Read the full{' '}
            <Link href={cookiePolicyHref} className="font-semibold text-[var(--ink)] hover:opacity-80">
              Cookie Policy
            </Link>{' '}
            for what each category covers.
          </p>
        </div>

        <div className="flex flex-col gap-2 border-t border-gray-100 px-5 py-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={rejectNonEssential} className={equalChoiceClass}>
            Reject Non-Essential
          </button>
          <button type="button" onClick={acceptAll} className={equalChoiceClass}>
            Accept All
          </button>
          <button type="button" onClick={() => savePreferences(draft)} className={saveChoiceClass}>
            Save Preferences
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
