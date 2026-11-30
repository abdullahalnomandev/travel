"use client";

import { IconBan } from "@tabler/icons-react";
import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import {
  bookingDetailBtnDangerSolid,
  bookingDetailBtnGhost,
} from "./booking-detail-ui";

export default function BookingCancelModal({
  dict,
  deadlineLabel,
  isSubmitting,
  onClose,
  onConfirm,
}: {
  dict: Dictionary;
  deadlineLabel?: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const c = dict.account.bookings.detail.cancelModal;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center px-4">
      <button
        type="button"
        aria-label={c.keepBooking}
        onClick={onClose}
        className="fixed inset-0 cursor-pointer bg-zinc-900/55 backdrop-blur-md"
      />
      <div
        className={cn(
          "relative w-full max-w-md rounded-2xl border border-zinc-200/80 bg-white p-6 sm:p-8",
          "shadow-[0_24px_80px_-12px_rgba(15,23,42,0.35)]",
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-cancel-title"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/10 text-red-600 ring-1 ring-red-500/20">
          <IconBan size={22} stroke={2} aria-hidden />
        </div>
        <h2 id="booking-cancel-title" className="mt-5 text-xl font-bold tracking-tight text-zinc-900">
          {c.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600">{c.body}</p>
        {deadlineLabel ? (
          <p className="mt-4 rounded-xl bg-zinc-50 px-4 py-3 text-sm text-zinc-600 ring-1 ring-zinc-200/80">
            {c.deadlinePrefix}{" "}
            <span className="font-semibold text-zinc-900">{deadlineLabel}</span>
            {c.deadlineSuffix}
          </p>
        ) : null}
        <div className="mt-8 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className={bookingDetailBtnGhost}
          >
            {c.keepBooking}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={bookingDetailBtnDangerSolid}
          >
            {isSubmitting ? c.submitting : c.submit}
          </button>
        </div>
      </div>
    </div>
  );
}
