"use client";

import Link from "next/link";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { cn } from "@/lib/utils";

type Copy = Dictionary["tourPage"]["checkout"];

export function BookingPolicyNotice({ lang, c }: { lang: Locale; c: Copy }) {
  const policyHref = localeHref(lang, "/legal/booking-cancellation");

  return (
    <aside
      className="rounded-xl border border-amber-200/80 bg-amber-50/90 px-4 py-4 text-sm leading-relaxed text-zinc-800"
      aria-labelledby="checkout-policy-heading"
    >
      <h2 id="checkout-policy-heading" className="text-sm font-bold text-zinc-900">
        {c.policyCancellationTitle}
      </h2>
      <ul className="mt-2 list-disc space-y-2 pl-5">
        <li>{c.policyCancellation24h}</li>
        <li>{c.policyNoShow}</li>
      </ul>
      <p className="mt-3">
        <Link href={policyHref} className="font-semibold text-[var(--accent)] underline underline-offset-2">
          {c.policyFullLink}
        </Link>
      </p>
    </aside>
  );
}

export function BookingTermsAcknowledgement({
  lang,
  c,
  checked,
  onChange,
  showError,
}: {
  lang: Locale;
  c: Copy;
  checked: boolean;
  onChange: (value: boolean) => void;
  showError?: boolean;
}) {
  const termsHref = localeHref(lang, "/legal/terms");
  const bookingHref = localeHref(lang, "/legal/booking-cancellation");

  return (
    <div
      className={cn(
        "rounded-xl border px-4 py-4",
        showError && !checked ? "border-rose-300 bg-rose-50/50" : "border-zinc-200 bg-zinc-50/80",
      )}
      data-invalid={showError && !checked ? "true" : undefined}
    >
      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-zinc-800">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-1 size-4 shrink-0 cursor-pointer rounded border-zinc-300"
        />
        <span>
          {c.termsAckPrefix}{" "}
          <Link href={termsHref} className="font-semibold text-[var(--accent)] underline underline-offset-2">
            {c.termsAckTerms}
          </Link>{" "}
          {c.termsAckAnd}{" "}
          <Link href={bookingHref} className="font-semibold text-[var(--accent)] underline underline-offset-2">
            {c.termsAckBookingPolicy}
          </Link>
          .
        </span>
      </label>
      {showError && !checked ? (
        <p className="mt-2 text-xs font-medium text-rose-700" role="alert">
          {c.termsAckRequired}
        </p>
      ) : null}
    </div>
  );
}

export function BookingConfirmationPolicyReminder({ lang, c }: { lang: Locale; c: Copy }) {
  const policyHref = localeHref(lang, "/legal/booking-cancellation");

  return (
    <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-4 text-sm leading-relaxed text-zinc-700">
      <p className="font-semibold text-zinc-900">{c.policyCancellationTitle}</p>
      <p className="mt-2">{c.policyCancellation24h}</p>
      <p className="mt-2">{c.policyNoShow}</p>
      <p className="mt-3">
        <Link href={policyHref} className="font-semibold text-[var(--accent)] underline underline-offset-2">
          {c.policyFullLink}
        </Link>
      </p>
    </div>
  );
}
