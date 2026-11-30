"use client";

import { MapPin, Plane, X, Zap } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type { Dictionary } from "@/lib/dictionaries";
import {
  locationOptionMatchesQuery,
  placeDisplayLabel,
  searchLocations,
  splitSyncedLocationLabel,
  type LocationPlace,
} from "@/lib/location-search";
import { cn } from "@/lib/utils";

type PanelCoords = {
  left: number;
  width: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
};

const PANEL_GAP = 6;
const PANEL_MAX_HEIGHT = 320;
const PANEL_MIN_SPACE = 120;

function siteHeaderBottomPx(): number {
  const header = document.querySelector("header");
  if (header) return header.getBoundingClientRect().bottom;
  const offset = getComputedStyle(document.documentElement)
    .getPropertyValue("--site-header-offset")
    .trim();
  if (!offset) return 88;
  const probe = document.createElement("div");
  probe.style.cssText = `position:fixed;top:0;width:0;height:${offset};visibility:hidden;pointer-events:none`;
  document.body.appendChild(probe);
  const height = probe.getBoundingClientRect().height;
  probe.remove();
  return height;
}

export default function LocationSearchField({
  dict,
  label,
  placeholder,
  value,
  onChange,
  onPlaceSelect,
  onOpenChange,
  icon,
  tourLocationOptions,
  useTourDbLocations = false,
  tourLocationsLoading = false,
  className = "",
}: {
  dict: Dictionary;
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  onPlaceSelect?: (place: LocationPlace) => void;
  onOpenChange?: (open: boolean) => void;
  icon?: ReactNode;
  /** Distinct `location` values from published tours (see GET /tours/facets). */
  tourLocationOptions?: string[];
  /** When true, only use `tourLocationOptions` — never mock geosearch (even while loading). */
  useTourDbLocations?: boolean;
  tourLocationsLoading?: boolean;
  className?: string;
}) {
  const copy = dict.hero.booking;
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [results, setResults] = useState<LocationPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [coords, setCoords] = useState<PanelCoords | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const setOpenSafe = useCallback(
    (next: boolean) => {
      setOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  const runSearch = useCallback(
    async (query: string) => {
      if (useTourDbLocations) {
        if (tourLocationsLoading) {
          setResults([]);
          setLoading(true);
          return;
        }
        const options = tourLocationOptions ?? [];
        const filtered = options
          .filter((loc) => locationOptionMatchesQuery(loc, query))
          .slice(0, 80)
          .map((loc, index) => {
            const parts = splitSyncedLocationLabel(loc);
            return {
              id: `tour-location-${index}-${loc}`,
              name: parts.name,
              iata: "",
              subtitle: parts.subtitle,
              canonicalLabel: parts.canonicalLabel,
            };
          });
        setResults(filtered);
        setActiveIndex(0);
        setLoading(false);
        return;
      }

      if (!query.trim()) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const items = await searchLocations(query, 5);
        setResults(items);
        setActiveIndex(0);
      } finally {
        setLoading(false);
      }
    },
    [tourLocationOptions, tourLocationsLoading, useTourDbLocations],
  );

  useEffect(() => {
    if (!open) return;
    if (useTourDbLocations) {
      void runSearch(value);
      return;
    }
    const t = window.setTimeout(() => runSearch(value), 120);
    return () => window.clearTimeout(t);
  }, [value, open, runSearch, useTourDbLocations]);

  const showPanel =
    open
    && (useTourDbLocations ? true : value.trim().length > 0);

  useLayoutEffect(() => {
    if (!showPanel || !rootRef.current) {
      setCoords(null);
      return;
    }
    function update() {
      const el = rootRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const width = Math.min(Math.max(r.width, 280), 400);
      const left = Math.min(
        r.left,
        typeof window !== "undefined" ? window.innerWidth - width - 12 : r.left,
      );
      const headerBottom = siteHeaderBottomPx();
      const spaceBelow = window.innerHeight - r.bottom - PANEL_GAP * 2;
      const spaceAbove = r.top - headerBottom - PANEL_GAP * 2;
      const openBelow =
        spaceBelow >= PANEL_MIN_SPACE || spaceBelow >= spaceAbove;
      const maxHeight = Math.max(
        120,
        Math.min(
          PANEL_MAX_HEIGHT,
          openBelow ? spaceBelow : Math.max(spaceAbove, 120),
        ),
      );

      if (openBelow) {
        const top = Math.max(r.bottom + PANEL_GAP, headerBottom + PANEL_GAP);
        setCoords({
          top,
          left: Math.max(12, left),
          width,
          maxHeight,
        });
      } else {
        setCoords({
          bottom: window.innerHeight - r.top + PANEL_GAP,
          left: Math.max(12, left),
          width,
          maxHeight,
        });
      }
    }
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [showPanel, value]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      const t = e.target as Node;
      if (rootRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpenSafe(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [setOpenSafe]);

  function tourDbPlaceLabel(place: LocationPlace) {
    if (place.canonicalLabel?.trim()) {
      return place.canonicalLabel.trim();
    }
    return place.subtitle ? `${place.name} — ${place.subtitle}` : place.name;
  }

  function selectPlace(place: LocationPlace) {
    onChange(
      useTourDbLocations ? tourDbPlaceLabel(place) : placeDisplayLabel(place),
    );
    onPlaceSelect?.(place);
    setOpenSafe(false);
    inputRef.current?.blur();
  }

  function clear() {
    onChange("");
    setResults([]);
    setOpenSafe(true);
    inputRef.current?.focus();
  }

  const panel =
    showPanel && coords && mounted ? (
      <div
        ref={panelRef}
        id={listId}
        role="listbox"
        data-floating-overlay="location-search"
        style={{
          top: coords.top,
          left: coords.left,
          bottom: coords.bottom,
          width: coords.width,
          maxHeight: coords.maxHeight,
        }}
        className="fixed z-[80] overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-[0_20px_50px_-12px_rgba(0,0,0,0.25)]"
      >
        <ul
          className="location-dropdown-list overflow-y-auto py-1"
          style={{ maxHeight: Math.max(80, coords.maxHeight - 2) }}
        >
          {loading && results.length === 0 ? (
            <li className="px-4 py-3 text-sm text-zinc-500">{copy.locationSearching}</li>
          ) : null}
          {!loading && results.length === 0 ? (
            <li className="px-4 py-3 text-sm text-zinc-500">{copy.locationNoResults}</li>
          ) : null}
          {results.map((place, i) => {
            const active = i === activeIndex;
            return (
              <li key={place.id} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIndex(i)}
                  onClick={() => selectPlace(place)}
                  className={cn(
                    "flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors",
                    active ? "bg-zinc-50" : "hover:bg-zinc-50",
                  )}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f5f0e8] text-zinc-800">
                    <Plane className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 pt-0.5">
                    <span className="block text-sm font-bold leading-snug text-zinc-900">
                      {place.name}
                      {place.iata ? ` (${place.iata})` : null}
                    </span>
                    <span className="mt-0.5 block text-xs text-zinc-500">{place.subtitle}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {!useTourDbLocations ? (
          <div className="flex items-center gap-1 border-t border-zinc-100 px-3 py-2 text-[10px] text-zinc-400">
            <span>{copy.locationPoweredBy}</span>
            <span className="inline-flex items-center gap-0.5 font-semibold text-zinc-600">
              <Zap className="h-3 w-3 text-[var(--accent)]" aria-hidden />
              {copy.locationBrand}
            </span>
          </div>
        ) : null}
      </div>
    ) : null;

  return (
    <>
      <div ref={rootRef} className={cn("relative min-w-0", className)}>
        <div
          className={cn(
            "flex items-center gap-2.5 px-2 py-2.5 lg:px-3 lg:py-3",
            showPanel && "rounded-xl ring-1 ring-zinc-900 ring-inset",
          )}
        >
          <span className="shrink-0">
            {icon ?? <MapPin className="h-5 w-5 text-[var(--gold-600)]" />}
          </span>
          <label className="min-w-0 flex-1">
            <span className="block text-[11px] font-medium leading-none text-zinc-400">
              {label}
            </span>
            <div className="relative mt-1.5">
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded={showPanel}
                aria-controls={showPanel ? listId : undefined}
                aria-autocomplete="list"
                value={value}
                onChange={(e) => {
                  onChange(e.target.value);
                  setOpenSafe(true);
                }}
                onFocus={() => {
                  setOpenSafe(true);
                }}
                placeholder={placeholder}
                className="w-full truncate bg-transparent pr-6 text-sm font-semibold text-zinc-900 placeholder:font-normal placeholder:text-zinc-400 outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0"
              />
              {value ? (
                <button
                  type="button"
                  onClick={clear}
                  className="absolute right-0 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                  aria-label={copy.locationClear}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </label>
        </div>
      </div>
      {mounted && panel ? createPortal(panel, document.body) : null}
    </>
  );
}
