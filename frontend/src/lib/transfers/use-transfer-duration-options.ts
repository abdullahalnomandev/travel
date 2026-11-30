"use client";

import { useMemo } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import { useGetTourFacetsQuery } from "@/redux/fetures/tours/publicToursApi";

export type TransferDurationOption = { value: string; label: string };

function fromHeroFallback(dict: Dictionary): TransferDurationOption[] {
  return dict.hero.booking.durationOptions.map((o) => ({
    value: o.value,
    label: o.label,
  }));
}

/** Distinct `duration` values from published transfer tours (GET /tours/facets). */
export function useTransferDurationOptions(dict: Dictionary) {
  const { data: tourFacets, isLoading: tourFacetsLoading } =
    useGetTourFacetsQuery();

  const durationOptions = useMemo(() => {
    const fromDb = Array.isArray(tourFacets?.transfer_durations)
      ? tourFacets.transfer_durations.filter(
          (d): d is string => typeof d === "string" && d.trim() !== "",
        )
      : [];
    if (fromDb.length > 0) {
      return fromDb.map((d) => ({ value: d, label: d }));
    }
    return fromHeroFallback(dict);
  }, [tourFacets?.transfer_durations, dict]);

  const transferDurationsLoading =
    tourFacetsLoading && durationOptions.length === fromHeroFallback(dict).length;

  return { durationOptions, transferDurationsLoading };
}
