"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Loader2, MapPin, Search, X } from "lucide-react";
import { useDebouncedValue } from "@/hooks/useTourSearch";
import {
  filterPickupPlaces,
  pickupPlaceHighlightSegments,
  pickupPlaceTitle,
  type PickupPlaceSearchable,
} from "@/lib/pickup-place-search";
import { cn } from "@/lib/utils";

export type PickupPlace = PickupPlaceSearchable;

type TransferMeta = {
  pickupRequired: boolean;
  pickupPlaces: PickupPlace[];
  dropoffRequired: boolean;
  dropoffPlaces: PickupPlace[];
};

export function transferForRate(
  availability: Record<string, unknown> | null | undefined,
  rateId: string | number | null | undefined,
): TransferMeta {
  const transfers = (availability?.transfers ?? availability) as {
    pickup?: {
      required?: boolean;
      places?: PickupPlace[];
      by_rate?: Record<string, { pickup?: string; dropoff?: string }>;
    };
    dropoff?: {
      required?: boolean;
      places?: PickupPlace[];
    };
  };

  const pickup = transfers?.pickup ?? { required: false, places: [], by_rate: {} };
  const dropoff = transfers?.dropoff ?? { required: false, places: [] };
  const pickupPlaces = pickup.places ?? [];
  const dropoffPlaces = dropoff.places ?? [];
  const rateKey = String(rateId ?? "");
  const rateMeta = pickup.by_rate?.[rateKey] ?? {};
  const pickupType = String(rateMeta.pickup ?? "").toUpperCase();
  const dropoffType = String(rateMeta.dropoff ?? "").toUpperCase();
  const rateWantsPickup =
    pickupType === "PRESELECTED" ||
    pickupType === "PICKUP" ||
    pickupType === "PICK_UP";
  const rateWantsDropoff =
    dropoffType === "PRESELECTED" ||
    dropoffType === "DROPOFF" ||
    dropoffType === "DROP_OFF";
  const pickupRequired = pickupPlaces.length > 0 && rateWantsPickup;
  const dropoffRequired = dropoffPlaces.length > 0 && rateWantsDropoff;

  return {
    pickupRequired,
    pickupPlaces,
    dropoffRequired,
    dropoffPlaces,
  };
}

function HighlightedLine({ text, query }: { text: string; query: string }) {
  const segments = pickupPlaceHighlightSegments(text, query);
  return (
    <>
      {segments.map((segment, index) =>
        segment.highlight ? (
          <mark
            key={`${segment.value}-${index}`}
            className="rounded-sm bg-amber-100/90 font-semibold text-inherit"
          >
            {segment.value}
          </mark>
        ) : (
          <span key={`${segment.value}-${index}`}>{segment.value}</span>
        ),
      )}
    </>
  );
}

export default function PickupPlaceSelect({
  label,
  required,
  places,
  value,
  onChange,
  placeholder = "Select your hotel or pickup point",
  searchPlaceholder = "Search location…",
  emptyListHint = "Type to search hotels and addresses.",
  noResultsHint = "No locations match. Try fewer or different words.",
}: {
  label: string;
  required?: boolean;
  places: PickupPlace[];
  value: number | null;
  onChange: (id: number | null) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyListHint?: string;
  noResultsHint?: string;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const debouncedQuery = useDebouncedValue(query, 200);

  const selected = useMemo(
    () => places.find((place) => place.id === value) ?? null,
    [places, value],
  );

  const filtered = useMemo(
    () => filterPickupPlaces(places, debouncedQuery, 80),
    [places, debouncedQuery],
  );

  const searching = query.trim() !== debouncedQuery.trim();

  useEffect(() => {
    setActiveIndex(0);
  }, [debouncedQuery, filtered.length]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const displayQuery = open ? query : selected ? pickupPlaceTitle(selected) : query;

  const pick = (place: PickupPlace) => {
    onChange(place.id);
    setQuery("");
    setOpen(false);
  };

  const clear = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onChange(null);
    setQuery("");
    setOpen(true);
    inputRef.current?.focus();
  };

  return (
    <div ref={rootRef} className="relative space-y-2">
      <p className="text-[13px] font-bold text-zinc-900">
        {label}
        {required ? <span className="text-[var(--accent)]"> *</span> : null}
      </p>
      <div
        className={cn(
          "flex h-12 items-center gap-1.5 rounded-lg border bg-white py-1.5 pl-1.5 pr-2 shadow-sm transition-[color,box-shadow,border-color,background-color]",
          open
            ? "border-zinc-300 ring-2 ring-zinc-950/10"
            : "border-zinc-200/90 hover:border-zinc-300 hover:bg-white",
        )}
      >
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-md border border-zinc-200/80 bg-zinc-50/80 text-zinc-600"
          aria-hidden
        >
          {selected && !open ? (
            <MapPin className="size-4" />
          ) : (
            <Search className="size-4" />
          )}
        </span>
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-autocomplete="list"
          value={displayQuery}
          onChange={(e) => {
            setQuery(e.target.value);
            if (selected) onChange(null);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (!open) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((i) => Math.min(i + 1, Math.max(0, filtered.length - 1)));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter" && filtered[activeIndex]) {
              e.preventDefault();
              pick(filtered[activeIndex]);
            } else if (e.key === "Escape") {
              e.preventDefault();
              setOpen(false);
            }
          }}
          placeholder={
            selected && !open
              ? undefined
              : open
                ? searchPlaceholder
                : placeholder
          }
          className="min-w-0 flex-1 bg-transparent py-1.5 text-sm font-semibold text-zinc-900 outline-none placeholder:font-medium placeholder:text-zinc-500"
        />
        {selected && !open ? (
          <button
            type="button"
            onClick={clear}
            className="shrink-0 rounded-full p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
            aria-label="Clear selection"
          >
            <X className="size-4" />
          </button>
        ) : (
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-zinc-400 transition-transform duration-200",
              open && "rotate-180",
            )}
            aria-hidden
          />
        )}
      </div>

      {open ? (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-2 max-h-60 overflow-y-auto rounded-xl border border-zinc-200/90 bg-white p-1.5 shadow-xl shadow-zinc-900/10 ring-1 ring-zinc-950/5"
        >
          {searching ? (
            <p className="flex items-center justify-center gap-2 px-3 py-5 text-sm text-zinc-500">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Searching…
            </p>
          ) : filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-zinc-500">
              {query.trim() ? noResultsHint : emptyListHint}
            </p>
          ) : (
            filtered.map((place, index) => {
              const active = selected?.id === place.id || index === activeIndex;
              const title = pickupPlaceTitle(place);
              return (
                <button
                  key={place.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => pick(place)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-lg px-2.5 py-2.5 text-left transition",
                    active ? "bg-[var(--accent)]/10" : "hover:bg-zinc-50",
                  )}
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-zinc-200/80 bg-zinc-50 text-zinc-500">
                    <MapPin className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-semibold text-zinc-900">
                      <HighlightedLine text={title} query={debouncedQuery} />
                    </span>
                    {place.address ? (
                      <span className="mt-0.5 line-clamp-2 text-xs text-zinc-500">
                        <HighlightedLine text={place.address} query={debouncedQuery} />
                      </span>
                    ) : (
                      <span className="mt-0.5 text-xs text-zinc-400">ID {place.id}</span>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}