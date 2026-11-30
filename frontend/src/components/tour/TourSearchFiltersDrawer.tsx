"use client";

import { useEffect } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import TourSearchSidebar, { type TourFilterState } from "./TourSearchSidebar";
import type { TourSearchParams } from "./tour-search";

type Props = {
  open: boolean;
  onClose: () => void;
  dict: Dictionary;
  lang: Locale;
  urlCriteria: TourSearchParams;
  initialTourLocations?: string[];
  onApplyListingCriteria: (criteria: {
    location: string;
    category: string;
    date?: Date;
    guests: number;
  }) => void;
  filters: TourFilterState;
  onFiltersChange: (next: TourFilterState) => void;
  onClearFilters: () => void;
  resultsCount?: number;
};

export function TourSearchFiltersButton({
  onClick,
  label,
  active,
  className,
}: {
  onClick: () => void;
  label: string;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 shadow-sm transition hover:bg-zinc-50",
        className,
      )}
      aria-expanded={false}
    >
      <SlidersHorizontal className="size-4 text-zinc-500" aria-hidden />
      <span>{label}</span>
      {active ? (
        <span className="size-2 rounded-full bg-[var(--accent)]" aria-hidden />
      ) : null}
    </button>
  );
}

export default function TourSearchFiltersDrawer({
  open,
  onClose,
  dict,
  lang,
  urlCriteria,
  initialTourLocations,
  onApplyListingCriteria,
  filters,
  onFiltersChange,
  onClearFilters,
  resultsCount,
}: Props) {
  const f = dict.tourPage.filters;
  const listing = dict.tourPage.listing;

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      className={cn(
        "fixed inset-0 z-[60] lg:hidden",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
      aria-hidden={!open}
    >
      <button
        type="button"
        aria-label="Close filters"
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0",
        )}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={f.sidebarTitle}
        className={cn(
          "absolute inset-y-0 left-0 flex w-full max-w-[min(100vw,320px)] flex-col bg-[#ececec] shadow-2xl transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200/80 bg-white px-4 py-3.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="size-5 text-[var(--accent)]" aria-hidden />
            <h2 className="font-heading text-base font-semibold text-zinc-900">
              {f.sidebarTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100"
            aria-label={listing.closeModal}
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          <TourSearchSidebar
            dict={dict}
            lang={lang}
            urlCriteria={urlCriteria}
            initialTourLocations={initialTourLocations}
            onApplyListingCriteria={onApplyListingCriteria}
            filters={filters}
            onFiltersChange={onFiltersChange}
            onClearFilters={onClearFilters}
            showTripCriteria={false}
          />
        </div>

        <div className="border-t border-zinc-200/80 bg-white p-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-full bg-[var(--accent)] py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
          >
            {resultsCount != null
              ? listing.toursFound.replace("{count}", String(resultsCount))
              : listing.searchButton}
          </button>
        </div>
      </div>
    </div>
  );
}
