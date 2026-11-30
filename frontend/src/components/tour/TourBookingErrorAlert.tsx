"use client";

import { AlertCircle } from "lucide-react";

export default function TourBookingErrorAlert({ message }: { message: string }) {
  return (
    <div
      className="flex gap-3 rounded-xl border border-rose-200/90 bg-rose-50 px-4 py-3.5 text-left"
      role="alert"
    >
      <span
        className="flex size-6 shrink-0 items-center justify-center rounded-full bg-rose-500 text-white"
        aria-hidden
      >
        <AlertCircle className="size-3.5" strokeWidth={2.5} />
      </span>
      <p className="text-[13px] font-medium leading-snug text-rose-950">{message}</p>
    </div>
  );
}
