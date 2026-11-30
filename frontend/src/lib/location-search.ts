/** Place result shape — keep in sync with future `/api/locations` responses. */
export type LocationPlace = {
  id: string;
  name: string;
  iata: string;
  subtitle: string;
  /** Exact synced DB label (use for API route matching). */
  canonicalLabel?: string;
};

/** Normalize synced location text for client-side search (dashes, commas, case). */
export function normalizeLocationLabelForSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[,–—\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Match a synced DB location label against user input (e.g. "Rome, Italy" → "Rome — RM Rome").
 */
export function locationOptionMatchesQuery(
  locationLabel: string,
  query: string,
): boolean {
  const trimmed = query.trim();
  if (!trimmed) {
    return true;
  }

  const parts = splitSyncedLocationLabel(locationLabel);
  const haystacks = [
    normalizeLocationLabelForSearch(locationLabel),
    normalizeLocationLabelForSearch(parts.name),
    normalizeLocationLabelForSearch(parts.subtitle),
  ];

  const commaIdx = trimmed.indexOf(",");
  const cityPart =
    commaIdx > 0 ? trimmed.slice(0, commaIdx).trim() : trimmed;
  const primary = normalizeLocationLabelForSearch(cityPart);
  const tokens = normalizeLocationLabelForSearch(trimmed)
    .split(" ")
    .filter(Boolean);

  for (const hay of haystacks) {
    if (primary && (hay.includes(primary) || hay.startsWith(primary))) {
      return true;
    }
    if (
      tokens.length > 0 &&
      tokens.every((token) => hay.includes(token))
    ) {
      return true;
    }
  }

  return false;
}

/** Split Bókun-style labels that use em dash, en dash, or hyphen. */
export function splitSyncedLocationLabel(loc: string): {
  name: string;
  subtitle: string;
  canonicalLabel: string;
} {
  const trimmed = loc.trim();
  for (const sep of [" — ", " – ", " - "]) {
    const idx = trimmed.indexOf(sep);
    if (idx > 0) {
      return {
        name: trimmed.slice(0, idx).trim(),
        subtitle: trimmed.slice(idx + sep.length).trim(),
        canonicalLabel: trimmed,
      };
    }
  }

  return { name: trimmed, subtitle: "", canonicalLabel: trimmed };
}

/** Static catalog until location search API is wired. */
const MOCK_PLACES: LocationPlace[] = [
  {
    id: "fco",
    name: "Rome Fiumicino Airport",
    iata: "FCO",
    subtitle: "Rome, Italy",
  },
  {
    id: "mxp",
    name: "Milan Malpensa Airport",
    iata: "MXP",
    subtitle: "Milano, Italy",
  },
  {
    id: "fra",
    name: "Frankfurt am Main Airport",
    iata: "FRA",
    subtitle: "Frankfurt, Germany",
  },
  {
    id: "lhr",
    name: "London Heathrow Airport",
    iata: "LHR",
    subtitle: "Longford, United Kingdom",
  },
  {
    id: "bcn",
    name: "Barcelona Airport",
    iata: "BCN",
    subtitle: "Barcelona, Spain",
  },
  {
    id: "cdg",
    name: "Paris Charles de Gaulle Airport",
    iata: "CDG",
    subtitle: "Paris, France",
  },
  {
    id: "ams",
    name: "Amsterdam Airport Schiphol",
    iata: "AMS",
    subtitle: "Amsterdam, Netherlands",
  },
  {
    id: "dxb",
    name: "Dubai International Airport",
    iata: "DXB",
    subtitle: "Dubai, United Arab Emirates",
  },
  {
    id: "jfk",
    name: "New York JFK Airport",
    iata: "JFK",
    subtitle: "New York, United States",
  },
  {
    id: "kef",
    name: "Keflavík International Airport",
    iata: "KEF",
    subtitle: "Reykjavik, Iceland",
  },
  {
    id: "mad",
    name: "Madrid Barajas Airport",
    iata: "MAD",
    subtitle: "Madrid, Spain",
  },
  {
    id: "fco-city",
    name: "Rome Termini Station",
    iata: "",
    subtitle: "Rome, Italy",
  },
];

function formatLabel(place: LocationPlace) {
  return place.iata
    ? `${place.name} (${place.iata})`
    : place.name;
}

export function placeDisplayLabel(place: LocationPlace) {
  return formatLabel(place);
}

/**
 * Search locations (mock). Swap implementation to `fetch('/api/locations?q=…')` later.
 */
export async function searchLocations(
  query: string,
  limit = 5,
): Promise<LocationPlace[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  await new Promise((r) => setTimeout(r, 80));

  const scored = MOCK_PLACES.map((place) => {
    const haystack = [
      place.name,
      place.iata,
      place.subtitle,
      place.id,
    ]
      .join(" ")
      .toLowerCase();
    const idx = haystack.indexOf(q);
    const starts =
      place.name.toLowerCase().startsWith(q) ||
      place.iata.toLowerCase().startsWith(q);
    if (idx === -1 && !haystack.split(/\s+/).some((w) => w.startsWith(q))) {
      return { place, rank: -1 };
    }
    return { place, rank: starts ? 0 : idx + 1 };
  })
    .filter((x) => x.rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.place.name.localeCompare(b.place.name));

  return scored.slice(0, limit).map((x) => x.place);
}

export { MOCK_PLACES };
