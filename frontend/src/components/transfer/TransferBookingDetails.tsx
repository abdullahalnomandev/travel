"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft, CircleHelp, Plane } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import type { Dictionary } from "@/lib/dictionaries";
import {
  createTransferBookingDetailsSchema,
  type TransferBookingDetailsFormValues,
} from "@/lib/transfer/booking-details-schema";
import InternationalPhoneField from "@/components/ui/InternationalPhoneField";
import { cn } from "@/lib/utils";
import { type as ty } from "@/lib/typography";

const inputBase =
  "w-full rounded-lg border bg-zinc-100 px-4 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white";

function fieldErrorClass(hasError: boolean) {
  return hasError
    ? "border-rose-400 bg-rose-50/40 focus:border-rose-500"
    : "border-transparent";
}

function InfoHint({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="inline-flex shrink-0 text-zinc-400 hover:text-zinc-500"
      aria-label={label}
    >
      <CircleHelp className="h-4 w-4" strokeWidth={1.75} aria-hidden />
    </button>
  );
}

function NotificationSwitch({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={(e) => {
        e.preventDefault();
        onToggle();
      }}
      className={cn(
        "inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-0 p-0.5 shadow-none outline-none ring-0 transition-[background-color,opacity] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2",
        on ? "bg-zinc-900" : "bg-zinc-300",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none block size-4 shrink-0 rounded-full shadow-sm transition-transform duration-200 ease-out",
          on ? "translate-x-4 bg-white" : "translate-x-0 bg-white",
        )}
      />
    </button>
  );
}

function NotificationRow({
  label,
  infoLabel,
  badge,
  badgeClassName,
  on,
  onToggle,
}: {
  label: string;
  infoLabel: string;
  badge: string;
  badgeClassName: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="rounded-xl bg-[#f3f4f8] px-3 py-3 sm:px-4 sm:py-3.5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 sm:gap-x-3">
        <NotificationSwitch on={on} onToggle={onToggle} label={label} />
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="text-sm font-medium leading-snug text-zinc-900">{label}</span>
          <InfoHint label={infoLabel} />
        </div>
        <span
          className={cn(
            "shrink-0 justify-self-end rounded-full px-2 py-1 text-[0.6875rem] font-semibold leading-none sm:px-2.5 sm:text-xs",
            badgeClassName,
          )}
        >
          {badge}
        </span>
      </div>
    </div>
  );
}

export default function TransferBookingDetails({
  dict,
  onBack,
  onContinue,
  initialValues,
}: {
  dict: Dictionary;
  onBack: () => void;
  onContinue: (values: TransferBookingDetailsFormValues) => void;
  initialValues?: TransferBookingDetailsFormValues | null;
}) {
  const b = dict.transferPage.bookingDetails;
  const tp = dict.transferPage;
  const validationMessages = useMemo(
    () => ({
      required: b.fieldRequired,
      email: b.emailInvalid,
      phoneInvalid: b.phoneInvalid,
    }),
    [b.emailInvalid, b.fieldRequired, b.phoneInvalid],
  );

  const emptyDefaults: TransferBookingDetailsFormValues = {
    flight: "",
    firstName: "",
    lastName: "",
    email: "",
    mobile: "",
    meetGreet: "",
    childSeat: "",
    driverNotes: "",
    emailNotifications: true,
    smsNotifications: false,
  };

  const [showChildSeat, setShowChildSeat] = useState(() =>
    Boolean(initialValues?.childSeat?.trim()),
  );
  const [showDriverNotes, setShowDriverNotes] = useState(() =>
    Boolean(initialValues?.driverNotes?.trim()),
  );

  const schema = useMemo(
    () =>
      createTransferBookingDetailsSchema(validationMessages, {
        requireChildSeat: showChildSeat,
        requireDriverNotes: showDriverNotes,
      }),
    [showChildSeat, showDriverNotes, validationMessages],
  );

  const resolver = useMemo(() => zodResolver(schema), [schema]);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<TransferBookingDetailsFormValues>({
    resolver,
    defaultValues: initialValues ?? emptyDefaults,
    mode: "onTouched",
  });

  function onSubmit(values: TransferBookingDetailsFormValues) {
    onContinue(values);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 pb-24" noValidate>
      <h1 className={ty.flowTitle}>
        {b.title}
      </h1>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <label htmlFor="transfer-flight" className="text-sm font-bold text-zinc-900">
            {b.flightNumber}
          </label>
          <InfoHint label={b.flightHint} />
        </div>
        <p className="text-sm text-zinc-500">{b.flightHint}</p>
        <div className="relative">
          <Plane
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
            aria-hidden
          />
          <input
            id="transfer-flight"
            {...register("flight")}
            placeholder={b.flightPlaceholder}
            className={cn(inputBase, "border-transparent pl-11")}
          />
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => setShowChildSeat((v) => !v)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-medium transition",
              showChildSeat
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-300 bg-white text-zinc-800 hover:border-zinc-400",
            )}
          >
            {b.addChildSeat}
          </button>
          <button
            type="button"
            onClick={() => setShowDriverNotes((v) => !v)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-medium transition",
              showDriverNotes
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-300 bg-white text-zinc-800 hover:border-zinc-400",
            )}
          >
            {b.addDriverNotes}
          </button>
        </div>
        {showChildSeat ? (
          <div>
            <input
              {...register("childSeat")}
              placeholder={b.childSeatPlaceholder}
              aria-invalid={Boolean(errors.childSeat)}
              className={cn(inputBase, fieldErrorClass(Boolean(errors.childSeat)))}
            />
            {errors.childSeat ? (
              <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                {errors.childSeat.message}
              </p>
            ) : null}
          </div>
        ) : null}
        {showDriverNotes ? (
          <div>
            <textarea
              rows={3}
              {...register("driverNotes")}
              placeholder={b.driverNotesPlaceholder}
              aria-invalid={Boolean(errors.driverNotes)}
              className={cn(
                inputBase,
                "resize-none",
                fieldErrorClass(Boolean(errors.driverNotes)),
              )}
            />
            {errors.driverNotes ? (
              <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                {errors.driverNotes.message}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-base font-bold text-zinc-900">{b.leadPassenger}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <input
              {...register("firstName")}
              placeholder={b.firstName}
              aria-invalid={Boolean(errors.firstName)}
              className={cn(inputBase, fieldErrorClass(Boolean(errors.firstName)))}
            />
            {errors.firstName ? (
              <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                {errors.firstName.message}
              </p>
            ) : null}
          </div>
          <div>
            <input
              {...register("lastName")}
              placeholder={b.lastName}
              aria-invalid={Boolean(errors.lastName)}
              className={cn(inputBase, fieldErrorClass(Boolean(errors.lastName)))}
            />
            {errors.lastName ? (
              <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
                {errors.lastName.message}
              </p>
            ) : null}
          </div>
        </div>
        <div>
          <input
            type="email"
            {...register("email")}
            placeholder={b.email}
            aria-invalid={Boolean(errors.email)}
            className={cn(inputBase, fieldErrorClass(Boolean(errors.email)))}
          />
          {errors.email ? (
            <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
              {errors.email.message}
            </p>
          ) : null}
        </div>
        <div>
          <Controller
            name="mobile"
            control={control}
            render={({ field }) => (
              <InternationalPhoneField
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder={b.mobilePlaceholder}
                searchPlaceholder={b.phoneSearch}
                invalid={Boolean(errors.mobile)}
              />
            )}
          />
          {errors.mobile ? (
            <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
              {errors.mobile.message}
            </p>
          ) : null}
        </div>
        <div className="relative">
          <input
            {...register("meetGreet")}
            placeholder={b.meetAndGreet}
            className={cn(inputBase, "border-transparent pr-11")}
          />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400">
            <CircleHelp className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          </span>
        </div>
      </section>

      <section className="border-t border-zinc-200 pt-6">
        <h2 className="text-base font-bold text-zinc-900">{b.notifications}</h2>
        <div className="mt-4 space-y-3">
          <Controller
            name="emailNotifications"
            control={control}
            render={({ field }) => (
              <NotificationRow
                label={b.emailApp}
                infoLabel={b.emailApp}
                badge={b.free}
                badgeClassName="bg-[#d4f0e0] text-[#1a7a4a]"
                on={field.value}
                onToggle={() => field.onChange(!field.value)}
              />
            )}
          />
          <Controller
            name="smsNotifications"
            control={control}
            render={({ field }) => (
              <NotificationRow
                label={b.smsWhatsapp}
                infoLabel={b.smsWhatsapp}
                badge={b.smsExtra}
                badgeClassName="bg-[#fde8d4] text-[#b45309]"
                on={field.value}
                onToggle={() => field.onChange(!field.value)}
              />
            )}
          />
        </div>
      </section>

      <div className="sticky bottom-2 z-20 flex gap-2 sm:bottom-3">
        <button
          type="button"
          onClick={onBack}
          aria-label={b.backAria}
          className="btn-interactive flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-800 shadow-sm transition hover:bg-zinc-50"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden />
        </button>
        <button
          type="submit"
          className="btn-interactive h-14 min-w-0 flex-1 rounded-xl bg-zinc-900 text-base font-semibold text-white transition hover:bg-zinc-800"
        >
          {tp.continue}
        </button>
      </div>
    </form>
  );
}
