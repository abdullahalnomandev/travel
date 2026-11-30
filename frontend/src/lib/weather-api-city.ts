/** Latin / Open-Meteo geocoding names (hero may pass localized labels). */
const GEO_ALIASES: Record<string, string> = {
  雷克雅未克: "Reykjavik",
  reikiavik: "Reykjavik",
  reykjavík: "Reykjavik",
};

export type WeatherPlace = {
  latitude: number;
  longitude: number;
  name: string;
  country: string;
};

/** Fallback when geocoding is slow, empty, or unavailable (hero default city). */
export const WEATHER_KNOWN_PLACES: Record<string, WeatherPlace> = {
  reykjavik: {
    latitude: 64.13548,
    longitude: -21.89541,
    name: "Reykjavik",
    country: "Iceland",
  },
};

export function weatherApiCityName(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "Reykjavik";
  if (GEO_ALIASES[trimmed]) return GEO_ALIASES[trimmed]!;
  const lower = trimmed.toLocaleLowerCase();
  const hit = Object.entries(GEO_ALIASES).find(
    ([key]) => key.toLocaleLowerCase() === lower,
  );
  if (hit) return hit[1];
  return trimmed;
}

export function weatherKnownPlace(city: string): WeatherPlace | undefined {
  return WEATHER_KNOWN_PLACES[city.trim().toLocaleLowerCase()];
}
