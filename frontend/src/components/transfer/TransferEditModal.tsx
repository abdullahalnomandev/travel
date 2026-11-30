"use client";

import { ArrowRight, Minus, Plane, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import DurationField from "@/components/DurationField";
import LocationSearchField from "@/components/LocationSearchField";
import { SearchDatePicker } from "@/components/SearchDatePicker";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import { transferDurationBucketOptions } from "@/lib/transfers/transfer-duration-buckets";
import { useTransferLocationOptions } from "@/lib/transfers/use-transfer-location-options";
import {
  buildTransferSearchHref,
  type TransferEditFormValues,
} from "./transfer-search";

const MOTION_MS = 280;

type Props = {
  open: boolean;
  onClose: () => void;
  dict: Dictionary;
  lang: Locale;
  initial: TransferEditFormValues;
};

export default function TransferEditModal({
  open,
  onClose,
  dict,
  lang,
  initial,
}: Props) {
  const b = dict.hero.booking;
  const modalCopy = dict.transferPage.editModal;
  const router = useRouter();
  const closeRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [present, setPresent] = useState(false);
  const [active, setActive] = useState(false);

  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [pickup, setPickup] = useState<Date | undefined>(initial.pickup);
  const [returnDate, setReturnDate] = useState<Date | undefined>(
    initial.returnDate,
  );
  const [passengers, setPassengers] = useState(initial.passengers);
  const [duration, setDuration] = useState(initial.duration);
  const [showReturn, setShowReturn] = useState(initial.hasReturnInUrl);

  const isHourly = initial.isHourly;
  const { transferLocations, transferLocationsLoading } =
    useTransferLocationOptions();
  const transferDurationOptions = transferDurationBucketOptions(dict);

  const finishClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const requestClose = useCallback(() => {
    setActive(false);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(finishClose, MOTION_MS);
  }, [finishClose]);

  useEffect(() => {
    if (open) {
      setFrom(initial.from);
      setTo(initial.to);
      setPickup(initial.pickup);
      setReturnDate(initial.returnDate);
      setPassengers(initial.passengers);
      setDuration(initial.duration);
      setShowReturn(initial.hasReturnInUrl);
      setPresent(true);
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setActive(true));
      });
      return () => cancelAnimationFrame(id);
    }
    setActive(false);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setPresent(false), MOTION_MS);
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, [open, initial]);

  useEffect(() => {
    if (!present) return;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [present, requestClose]);

  function submit() {
    const href = buildTransferSearchHref(lang, {
      from,
      to,
      pickup,
      returnDate: showReturn ? returnDate : undefined,
      passengers,
      isHourly,
      duration,
      hasReturnInUrl: showReturn,
    });
    setActive(false);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      finishClose();
      router.push(href);
    }, MOTION_MS);
  }

  function addReturnLeg() {
    const base = pickup ?? new Date();
    const d = new Date(base);
    d.setDate(d.getDate() + 3);
    setReturnDate(d);
    setShowReturn(true);
  }

  if (!present) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-[100] flex items-end justify-center p-4 sm:items-center sm:p-6",
        "transition-opacity duration-300 ease-out",
        active ? "opacity-100" : "opacity-0",
      )}
      role="presentation"
      onClick={requestClose}
    >
      <div
        className={cn(
          "absolute inset-0 bg-zinc-950/55 backdrop-blur-[2px] transition-opacity duration-300 ease-out",
          active ? "opacity-100" : "opacity-0",
        )}
        aria-hidden
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transfer-edit-title"
        className={cn(
          "relative z-10 w-full max-w-md overflow-visible rounded-[1.75rem] bg-white shadow-[0_32px_80px_-24px_rgba(0,0,0,0.45)]",
          "transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          active
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-6 scale-[0.98] opacity-0 sm:translate-y-3",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-5 pb-1 pt-4 sm:px-6 sm:pt-5">
          <h2
            id="transfer-edit-title"
            className="text-base font-semibold text-zinc-900 sm:text-lg"
          >
            {modalCopy.title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={requestClose}
            className="rounded-full p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
            aria-label={modalCopy.close}
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <div className="mx-5 divide-y divide-zinc-100 rounded-2xl border border-zinc-200 sm:mx-6">
          <LocationSearchField
            dict={dict}
            label={b.from}
            placeholder={b.fromPlaceholder}
            value={from}
            onChange={setFrom}
            tourLocationOptions={transferLocations}
            useTourDbLocations
            tourLocationsLoading={transferLocationsLoading}
            icon={<Plane className="h-5 w-5 text-zinc-400" strokeWidth={1.75} />}
            className="w-full"
          />
          {isHourly ? (
            <DurationField
              dict={dict}
              value={duration}
              onChange={setDuration}
              options={transferDurationOptions}
              className="w-full"
              menuClassName="z-[110]"
            />
          ) : (
            <LocationSearchField
              dict={dict}
              label={b.to}
              placeholder={b.toPlaceholder}
              value={to}
              onChange={setTo}
              tourLocationOptions={transferLocations}
              useTourDbLocations
              tourLocationsLoading={transferLocationsLoading}
              className="w-full"
            />
          )}
          <SearchDatePicker
            label={b.pickupDate}
            value={pickup}
            onChange={setPickup}
            lang={lang}
            timeLabel={b.pickupTime}
            className="w-full"
            popoverLayerClassName="z-[110]"
            popoverModal
          />
          {!isHourly && showReturn ? (
            <SearchDatePicker
              label={b.returnDate}
              value={returnDate}
              onChange={setReturnDate}
              lang={lang}
              timeLabel={b.pickupTime}
              onClear={() => {
                setReturnDate(undefined);
                setShowReturn(false);
              }}
              clearAriaLabel={b.clearReturn}
              valuePlaceholder={b.returnDate}
              className="w-full"
              popoverLayerClassName="z-[110]"
              popoverModal
            />
          ) : null}
          {!isHourly && !showReturn ? (
            <div className="px-3 py-2 sm:px-4">
              <button
                type="button"
                onClick={addReturnLeg}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 text-sm font-medium text-zinc-500 transition hover:border-zinc-400 hover:bg-zinc-50 hover:text-zinc-800"
              >
                <Plus className="h-4 w-4" aria-hidden />
                {b.addReturn}
              </button>
            </div>
          ) : null}
          <div className="flex items-center gap-2.5 px-3 py-3.5 sm:px-4">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium leading-none text-zinc-400">
                {b.passengers}
              </p>
              <div className="mt-2.5 flex items-center gap-2.5">
                <StepBtn
                  aria={`Decrease ${b.passengers}`}
                  onClick={() => setPassengers((n) => Math.max(1, n - 1))}
                >
                  <Minus className="h-3 w-3" />
                </StepBtn>
                <span className="min-w-[1rem] text-center text-sm font-semibold text-zinc-900">
                  {passengers}
                </span>
                <StepBtn
                  aria={`Increase ${b.passengers}`}
                  onClick={() => setPassengers((n) => Math.min(20, n + 1))}
                >
                  <Plus className="h-3 w-3" />
                </StepBtn>
              </div>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <button
            type="button"
            onClick={submit}
            className="btn-interactive group flex h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-zinc-900 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            <span>{b.seePrices}</span>
            <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-300 ease-out group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </div>
  );
}

function StepBtn({
  children,
  onClick,
  aria,
}: {
  children: ReactNode;
  onClick: () => void;
  aria: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={aria}
      className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-300 text-zinc-700 transition hover:border-zinc-900"
    >
      {children}
    </button>
  );
}
