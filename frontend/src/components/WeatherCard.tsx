"use client";

import { useLiveWeather, type LiveWeather } from "@/hooks/useLiveWeather";
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Sun,
  Wind,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";

function iconForWeatherCode(code = 0): LucideIcon {
  if (code === 0 || code === 1) return Sun;
  if (code === 2) return CloudSun;
  if (code === 3) return Cloud;
  if (code === 45 || code === 48) return CloudFog;
  if (code >= 51 && code <= 67) return CloudRain;
  if (code >= 71 && code <= 77) return CloudSnow;
  if (code >= 80 && code <= 82) return CloudRain;
  if (code >= 85 && code <= 86) return CloudSnow;
  if (code >= 95) return CloudLightning;
  return Cloud;
}

function formatLocationLine(city: string, country: string) {
  const parts = [city.trim(), country.trim()].filter(Boolean);
  return parts.join(", ").toLocaleUpperCase();
}

export default function WeatherCard({
  dict,
  city,
}: {
  dict: Dictionary;
  city: string;
}) {
  const labels = dict.weather;
  const { data, loading, error, retry } = useLiveWeather(city);

  return (
    <aside
      className={cn(
        "relative w-full max-w-[18.5rem] overflow-hidden rounded-[1.75rem]",
        "border border-white/15 bg-black/20 text-white",
        "shadow-none backdrop-blur-[2px]",
      )}
      aria-live="polite"
    >
      <div className="relative p-6">
        {loading ? (
          <WeatherCardSkeleton loadingLabel={labels.loading} />
        ) : error || !data ? (
          <div className="space-y-3">
            <p className="text-sm text-white/70">{labels.error}</p>
            <button
              type="button"
              onClick={retry}
              className="text-xs font-semibold uppercase tracking-wider text-gold-300 underline-offset-2 hover:underline"
            >
              {labels.retry}
            </button>
          </div>
        ) : (
          <WeatherCardContent data={data} />
        )}
      </div>
    </aside>
  );
}

function WeatherCardSkeleton({ loadingLabel }: { loadingLabel: string }) {
  return (
    <div className="space-y-5" aria-busy>
      <div className="h-2.5 w-40 animate-pulse rounded-full bg-white/12" />
      <div className="flex items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="h-12 w-20 animate-pulse rounded-md bg-white/12" />
          <div className="h-3 w-24 animate-pulse rounded-full bg-white/10" />
        </div>
        <div className="size-16 shrink-0 animate-pulse rounded-full bg-white/10" />
      </div>
      <div className="flex gap-8 border-t border-white/10 pt-4">
        <div className="h-3 w-16 animate-pulse rounded-full bg-white/10" />
        <div className="h-3 w-12 animate-pulse rounded-full bg-white/10" />
      </div>
      <p className="sr-only">{loadingLabel}</p>
    </div>
  );
}

function WeatherCardContent({ data }: { data: LiveWeather }) {
  const code = data.weatherCode ?? 0;
  const Icon = iconForWeatherCode(code);
  const location = formatLocationLine(data.city, data.country);

  return (
    <>
      <p className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] text-white/88">
        <span
          className="size-2 shrink-0 rounded-full bg-gold-600 shadow-[0_0_10px_color-mix(in_srgb,var(--gold-600)_55%,transparent)]"
          aria-hidden
        />
        <span className="truncate">{location}</span>
      </p>

      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1.5">
            <span
              className="font-serif text-[2.875rem] font-semibold leading-none tracking-tight text-white tabular-nums sm:text-[3rem]"
              aria-hidden
            >
              {data.temperatureC}
            </span>
            <span className="mt-0.5 font-serif text-base font-normal text-white/80">
              °C
            </span>
          </div>
          <p className="sr-only">
            {data.temperatureC} degrees Celsius, {data.condition}
          </p>
          <p className="mt-1 text-sm font-normal text-white/58" aria-hidden>
            {data.condition}
          </p>
        </div>
        <Icon
          className="size-[4.5rem] shrink-0 text-gold-600"
          strokeWidth={1.35}
          aria-hidden
        />
      </div>

      <div className="mt-5 flex items-center gap-8 border-t border-white/12 pt-4 text-sm text-white/55">
        <span className="inline-flex items-center gap-2 tabular-nums">
          <Wind className="size-4 shrink-0 text-white/45" strokeWidth={1.75} aria-hidden />
          {data.windKmh} km/h
        </span>
        <span className="inline-flex items-center gap-2 tabular-nums">
          <Droplets className="size-4 shrink-0 text-white/45" strokeWidth={1.75} aria-hidden />
          {data.humidity}%
        </span>
      </div>
    </>
  );
}
