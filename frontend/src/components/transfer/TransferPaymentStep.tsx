"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Check, ChevronLeft, CreditCard, Lock, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import {
  BookingPolicyNotice,
  BookingTermsAcknowledgement,
} from "@/components/checkout/BookingPolicyCheckoutBlock";
import {
  BookingConfirmationPolicyReminder,
} from "@/components/checkout/BookingPolicyCheckoutBlock";
import { formatCardExpiry, formatCardNumber } from "@/lib/tour/promo";
import {
  createTransferPaymentSchema,
  type TransferPaymentFormValues,
} from "@/lib/transfer/payment-schema";
import { cn } from "@/lib/utils";
import { type as ty } from "@/lib/typography";

const fieldClass =
  "w-full rounded-lg border border-transparent bg-zinc-100 px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white";

function fieldErrorClass(hasError: boolean) {
  return hasError ? "border-rose-400 bg-rose-50/40 focus:border-rose-500" : "";
}

export default function TransferPaymentStep({
  dict,
  lang,
  onBack,
  onComplete,
}: {
  dict: Dictionary;
  lang: Locale;
  onBack: () => void;
  onComplete: (reference: string) => void;
}) {
  const c = dict.transferPage.checkout;
  const policyCopy = dict.tourPage.checkout;
  const tp = dict.transferPage;
  const messages = useMemo(
    () => ({ required: dict.transferPage.bookingDetails.fieldRequired }),
    [dict.transferPage.bookingDetails.fieldRequired],
  );
  const schema = useMemo(() => createTransferPaymentSchema(messages), [messages]);
  const resolver = useMemo(() => zodResolver(schema), [schema]);

  const [submitting, setSubmitting] = useState(false);
  const [policiesAccepted, setPoliciesAccepted] = useState(false);
  const [policyError, setPolicyError] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<TransferPaymentFormValues>({
    resolver,
    defaultValues: {
      cardName: "",
      cardNumber: "",
      cardExpiry: "",
      cardCvc: "",
    },
    mode: "onTouched",
  });

  const cardNumber = watch("cardNumber");
  const cardExpiry = watch("cardExpiry");
  const cardCvc = watch("cardCvc");

  async function onSubmit(_values: TransferPaymentFormValues) {
    if (!policiesAccepted) {
      setPolicyError(true);
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 900));
    onComplete(demoBookingReference());
    setSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pb-24" noValidate>
      <div>
        <h1 className={ty.flowTitle}>
          {c.paymentTitle}
        </h1>
        <p className="mt-2 text-sm text-zinc-600">{c.paymentSubtitle}</p>
      </div>

      <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        <div className="flex items-start gap-3 border-b border-zinc-100 px-5 py-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700">
            <CreditCard className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-bold text-zinc-900">{c.paymentSection}</h2>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500">
              <Lock className="h-3 w-3" aria-hidden />
              {c.secureNote}
            </p>
          </div>
        </div>
        <div className="space-y-4 px-5 py-5">
          <div>
            <input
              {...register("cardName")}
              placeholder={c.cardNamePlaceholder}
              autoComplete="cc-name"
              aria-invalid={Boolean(errors.cardName)}
              className={cn(fieldClass, fieldErrorClass(Boolean(errors.cardName)))}
            />
            {errors.cardName ? (
              <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                {errors.cardName.message}
              </p>
            ) : null}
          </div>
          <div>
            <input
              value={cardNumber}
              onChange={(e) =>
                setValue("cardNumber", formatCardNumber(e.target.value), {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
              onBlur={register("cardNumber").onBlur}
              placeholder={c.cardNumberPlaceholder}
              inputMode="numeric"
              autoComplete="cc-number"
              aria-invalid={Boolean(errors.cardNumber)}
              className={cn(fieldClass, fieldErrorClass(Boolean(errors.cardNumber)))}
            />
            {errors.cardNumber ? (
              <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                {errors.cardNumber.message}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <input
                value={cardExpiry}
                onChange={(e) =>
                  setValue("cardExpiry", formatCardExpiry(e.target.value), {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                onBlur={register("cardExpiry").onBlur}
                placeholder={c.cardExpiryPlaceholder}
                inputMode="numeric"
                autoComplete="cc-exp"
                aria-invalid={Boolean(errors.cardExpiry)}
                className={cn(fieldClass, fieldErrorClass(Boolean(errors.cardExpiry)))}
              />
              {errors.cardExpiry ? (
                <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                  {errors.cardExpiry.message}
                </p>
              ) : null}
            </div>
            <div>
              <input
                value={cardCvc}
                onChange={(e) =>
                  setValue("cardCvc", e.target.value.replace(/\D/g, "").slice(0, 4), {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                onBlur={register("cardCvc").onBlur}
                placeholder={c.cardCvcPlaceholder}
                inputMode="numeric"
                autoComplete="cc-csc"
                aria-invalid={Boolean(errors.cardCvc)}
                className={cn(fieldClass, fieldErrorClass(Boolean(errors.cardCvc)))}
              />
              {errors.cardCvc ? (
                <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                  {errors.cardCvc.message}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-zinc-100 pt-4">
            {tp.paymentMethods.slice(0, 4).map((name) => (
              <span
                key={name}
                className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500"
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="space-y-4">
        <BookingPolicyNotice lang={lang} c={policyCopy} />
        <BookingTermsAcknowledgement
          lang={lang}
          c={policyCopy}
          checked={policiesAccepted}
          onChange={(value) => {
            setPoliciesAccepted(value);
            if (value) setPolicyError(false);
          }}
          showError={policyError}
        />
      </div>

      <p className="text-xs leading-relaxed text-zinc-500">{c.demoNote}</p>

      <div className="sticky bottom-2 z-20 flex gap-2 sm:bottom-3">
        <button
          type="button"
          onClick={onBack}
          aria-label={c.backToDetails}
          className="btn-interactive flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-800 shadow-sm transition hover:bg-zinc-50"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden />
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="btn-interactive h-14 min-w-0 flex-1 rounded-xl bg-zinc-900 text-base font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
        >
          {submitting ? c.processing : c.payAndComplete}
        </button>
      </div>
    </form>
  );
}

function formatReferenceDisplay(reference: string): string {
  const match = /^([A-Za-z]+)-(\d+)$/.exec(reference.trim());
  if (match) return `${match[1].toUpperCase()} - ${match[2]}`;
  return reference;
}

export function TransferBookingSuccess({
  dict,
  lang,
  reference,
  passengerName,
  email,
  className,
}: {
  dict: Dictionary;
  lang: Locale;
  reference: string;
  passengerName: string;
  email: string;
  className?: string;
}) {
  const c = dict.transferPage.checkout;
  const referenceDisplay = formatReferenceDisplay(reference);

  return (
    <div
      className={cn(
        "relative -mt-[4.25rem] flex min-h-[100dvh] flex-col items-center justify-center bg-[#f4f4f5] px-5 pb-12 pt-[calc(4.25rem+1.5rem)] sm:px-8",
        className,
      )}
    >
      <div className="relative w-full max-w-[22rem] sm:max-w-[24rem]">
        <div className="overflow-hidden rounded-[1.125rem] border border-zinc-200/80 bg-white shadow-[0_20px_50px_-24px_rgba(0,0,0,0.22)]">
          <div className="relative overflow-hidden bg-[linear-gradient(145deg,#00a86b_0%,#008f5a_45%,#007a5e_100%)] px-6 pb-9 pt-10 text-center text-white">
            <div
              className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-white/[0.12]"
              aria-hidden
            />
            <div className="relative mx-auto flex size-[4.25rem] items-center justify-center rounded-full border-[2.5px] border-white">
              <Check className="size-8 text-white" strokeWidth={2.5} aria-hidden />
            </div>
            <h1 className="relative mt-4 font-heading text-[1.5rem] font-bold leading-tight sm:text-[1.625rem]">
              {c.successTitle}
            </h1>
          </div>

          <div className="px-6 pb-8 pt-7 text-center sm:px-7">
            <p className="text-[0.9375rem] leading-relaxed text-zinc-600">
              {c.successGreeting.split("{name}")[0]}
              <span className="font-bold text-zinc-900">{passengerName}</span>
              {c.successGreeting.split("{name}")[1]}
            </p>
            <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-zinc-600">
              {c.successLine}
            </p>

            <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 text-left">
              <Mail className="size-4 shrink-0 text-zinc-400" strokeWidth={1.75} aria-hidden />
              <p className="text-[0.8125rem] leading-snug text-zinc-600">
                {c.successEmail.split("{email}")[0]}
                <span className="font-bold text-zinc-900">{email}</span>
                {c.successEmail.split("{email}")[1] ?? ""}
              </p>
            </div>

            <p className="mt-8 text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-zinc-400">
              {c.referenceLabel}
            </p>
            <p className="mx-auto mt-2.5 inline-block rounded-[0.625rem] border border-zinc-200 bg-white px-5 py-2.5 text-base font-bold tracking-[0.18em] text-zinc-900">
              {referenceDisplay}
            </p>

            <BookingConfirmationPolicyReminder lang={lang} c={dict.tourPage.checkout} />

            <Link
              href={localeHref(lang, "/")}
              className="btn-interactive mt-9 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-[var(--accent)]/30 transition hover:brightness-110"
            >
              {c.bookAnother}
              <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
