"use client";

import { useCookieConsent } from "./CookieConsentContext";

/** On the Cookie Preferences info page — opens the live consent modal. */
export default function CookiePreferencesOpenPanel() {
  const { openPreferences } = useCookieConsent();

  return (
    <div className="mb-8 rounded-xl border border-[var(--hairline)] bg-zinc-50 px-4 py-4 sm:px-5">
      <p className="text-sm text-zinc-600">
        Use the preference tool to accept, reject non-essential cookies, or choose categories.
      </p>
      <button
        type="button"
        onClick={openPreferences}
        className="cursor-pointer mt-3 rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800"
      >
        Open Cookie Preferences
      </button>
    </div>
  );
}
