"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  countryFromE164,
  DEFAULT_PHONE_COUNTRY,
  filterPhoneCountries,
  flagUrl,
  nationalFromE164,
  PHONE_COUNTRIES,
  toE164,
  type PhoneCountry,
} from "@/lib/phone/countries";
import { cn } from "@/lib/utils";

function findCountry(iso2: string): PhoneCountry {
  return (
    PHONE_COUNTRIES.find((c) => c.iso2 === iso2) ??
    PHONE_COUNTRIES.find((c) => c.iso2 === DEFAULT_PHONE_COUNTRY)!
  );
}

export default function InternationalPhoneField({
  value,
  onChange,
  onBlur,
  placeholder,
  searchPlaceholder = "Search",
  invalid = false,
  defaultCountry = DEFAULT_PHONE_COUNTRY,
  lockCountry = false,
  inputId,
  variant = "default",
  className,
}: {
  value: string;
  onChange: (e164: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  searchPlaceholder?: string;
  invalid?: boolean;
  defaultCountry?: string;
  /** Hide country picker and keep the default country (e.g. UK-only checkout). */
  lockCountry?: boolean;
  inputId?: string;
  /** Match bordered form inputs (e.g. tour checkout). */
  variant?: "default" | "outlined";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const lockedIso = lockCountry ? defaultCountry : null;
  const [country, setCountry] = useState(() => findCountry(lockedIso ?? defaultCountry));
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (lockCountry) {
      setCountry(findCountry(defaultCountry));
      return;
    }
    if (!value.trim()) return;
    const match = countryFromE164(value);
    if (match) setCountry(match);
  }, [value, lockCountry, defaultCountry]);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => searchRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  const national = useMemo(() => {
    if (!value.trim()) return "";
    return nationalFromE164(value, country);
  }, [value, country]);

  const filtered = useMemo(
    () => filterPhoneCountries(PHONE_COUNTRIES, query),
    [query],
  );

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setQuery("");
  }

  function pickCountry(next: PhoneCountry) {
    setCountry(next);
    setOpen(false);
    setQuery("");
    const digits = national.replace(/\D/g, "");
    onChange(digits ? toE164(next, digits) : "");
  }

  function onNationalChange(raw: string) {
    onChange(toE164(country, raw));
  }

  const isOutlined = variant === "outlined";
  const prefixClass = isOutlined
    ? "flex shrink-0 items-center gap-1.5 border-r border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-800"
    : "flex shrink-0 items-center gap-1.5 border-r border-zinc-200/80 px-2.5 py-3 text-sm text-zinc-800 sm:px-3";
  const nationalInputClass = isOutlined
    ? "min-w-0 flex-1 border-0 bg-transparent px-3.5 py-2.5 text-sm text-zinc-900 outline-none placeholder:text-zinc-400"
    : "min-w-0 flex-1 border-0 bg-transparent px-3 py-3 text-sm outline-none placeholder:text-zinc-400 sm:px-4";

  return (
    <div
      className={cn(
        isOutlined
          ? "flex w-full overflow-hidden rounded-lg border bg-white outline-none transition"
          : cn(
            "flex overflow-hidden rounded-lg border bg-zinc-100 transition focus-within:border-zinc-900 focus-within:bg-white",
            invalid ? "border-rose-400 bg-rose-50/40" : "border-transparent",
          ),
        className,
      )}
    >
      {lockCountry ? (
        <div className={cn(prefixClass, !isOutlined && "bg-zinc-50/80")} aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={flagUrl(country.iso2)}
            alt=""
            width={20}
            height={15}
            className="h-[15px] w-5 shrink-0 rounded-sm object-cover"
          />
          <span className="font-medium tabular-nums">+{country.dial}</span>
        </div>
      ) : (
        <Popover open={open} onOpenChange={handleOpenChange} modal>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Country code"
              aria-expanded={open}
              className={cn(
                prefixClass,
                !isOutlined && "hover:bg-zinc-200/40 outline-none",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={flagUrl(country.iso2)}
                alt=""
                width={20}
                height={15}
                className="h-[15px] w-5 shrink-0 rounded-sm object-cover"
              />
              <span className="font-medium tabular-nums">+{country.dial}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-50" aria-hidden />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            sideOffset={6}
            data-phone-country-panel
            className="z-[110] w-[min(100vw-2rem,22rem)] overflow-hidden p-0"
            onOpenAutoFocus={(e) => e.preventDefault()}
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <div className="border-b border-zinc-100 p-2">
              <input
                ref={searchRef}
                type="text"
                role="searchbox"
                aria-controls="phone-country-list"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border-0 bg-zinc-100 px-3 py-2.5 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:bg-zinc-50"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
              />
            </div>
            <ul
              id="phone-country-list"
              className="max-h-64 overflow-y-auto overscroll-contain py-1"
              role="listbox"
              aria-label="Countries"
              onWheel={(e) => e.stopPropagation()}
            >
              {filtered.map((c) => (
                <li key={c.iso2}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={c.iso2 === country.iso2}
                    onClick={() => pickCountry(c)}
                    className={cn(
                      "flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition hover:bg-zinc-100",
                      c.iso2 === country.iso2 && "bg-zinc-100",
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={flagUrl(c.iso2)}
                      alt=""
                      width={20}
                      height={15}
                      className="h-[15px] w-5 shrink-0 rounded-sm object-cover"
                    />
                    <span className="min-w-0 flex-1 truncate text-zinc-900">{c.name}</span>
                    <span className="shrink-0 tabular-nums text-zinc-500">(+{c.dial})</span>
                  </button>
                </li>
              ))}
              {filtered.length === 0 ? (
                <li className="px-3 py-4 text-center text-sm text-zinc-500">No results</li>
              ) : null}
            </ul>
          </PopoverContent>
        </Popover>
      )}

      <input
        id={inputId}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        value={national}
        onChange={(e) => onNationalChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        aria-invalid={invalid}
        className={nationalInputClass}
      />
    </div>
  );
}
