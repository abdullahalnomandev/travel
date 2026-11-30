import { NextResponse } from "next/server";
import {
  weatherApiCityName,
  weatherKnownPlace,
  type WeatherPlace,
} from "@/lib/weather-api-city";

export const dynamic = "force-dynamic";

const UPSTREAM_TIMEOUT_MS = 12_000;
const FETCH_INIT: RequestInit = { cache: "no-store" };

/** WMO Weather interpretation codes (Open-Meteo `weather_code`). */
const WMO: Record<number, string> = {
  0: "Clear",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Light freezing drizzle",
  57: "Freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Freezing rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Light showers",
  81: "Showers",
  82: "Heavy showers",
  85: "Light snow showers",
  86: "Snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Thunderstorm with heavy hail",
};

function conditionLabel(code: number): string {
  if (WMO[code]) return WMO[code]!;
  if (code >= 1 && code <= 3) return WMO[code] ?? "Cloudy";
  return "Cloudy";
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    ...FETCH_INIT,
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`upstream ${res.status}`);
  }
  return res.json() as Promise<T>;
}

async function resolvePlace(city: string): Promise<WeatherPlace | null> {
  const fallback = weatherKnownPlace(city);
  try {
    const geo = await fetchJson<{
      results?: {
        latitude: number;
        longitude: number;
        name: string;
        country: string;
      }[];
    }>(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
    );
    const hit = geo.results?.[0];
    if (hit) {
      return {
        latitude: hit.latitude,
        longitude: hit.longitude,
        name: hit.name,
        country: hit.country,
      };
    }
  } catch {
    /* use fallback below */
  }
  return fallback ?? null;
}

async function fetchCurrentWeather(place: WeatherPlace) {
  const wx = await fetchJson<{
    error?: boolean;
    reason?: string;
    timezone?: string;
    current?: {
      temperature_2m: number;
      weather_code: number;
      wind_speed_10m: number;
      relative_humidity_2m: number;
    };
  }>(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&timezone=auto`,
  );
  if (wx.error || !wx.current) {
    throw new Error(wx.reason ?? "no current weather");
  }
  return wx;
}

export async function GET(request: Request) {
  const rawCity = new URL(request.url).searchParams.get("city")?.trim();
  if (!rawCity) {
    return NextResponse.json({ error: "Missing city" }, { status: 400 });
  }
  const city = weatherApiCityName(rawCity);

  try {
    const place = await resolvePlace(city);
    if (!place) {
      return NextResponse.json({ error: "City not found" }, { status: 404 });
    }

    const wx = await fetchCurrentWeather(place);
    const c = wx.current!;

    const payload = {
      city: place.name,
      country: place.country,
      timezone: wx.timezone ?? "UTC",
      temperatureC: Math.round(c.temperature_2m),
      weatherCode: c.weather_code,
      condition: conditionLabel(c.weather_code),
      windKmh: Math.round(c.wind_speed_10m),
      humidity: Math.round(c.relative_humidity_2m),
      updatedAt: new Date().toISOString(),
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=900, stale-while-revalidate=300",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 502 });
  }
}
