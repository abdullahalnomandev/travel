import type { TourListing } from "./tour-listings";

/** Minimum photos on tour detail gallery */
export const TOUR_DETAIL_GALLERY_MIN = 5;

/** Unsplash — use auto=format; some legacy ?w= IDs return 404 */
const img = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;

/** Extra gallery shots when catalog has no `images` (Rome / Italy demo set) */
const GALLERY_POOL = [
  img("1552832230-c0197dd311b5"),
  img("1548013146-72479768bada"),
  img("1506744038136-46273834b3fb"),
  img("1519125323398-675f0ddb6308"),
  img("1534445867742-43195f401b6c"),
  img("1523906834658-6e24ef2386f9"),
  img("1502602898657-3e91760cbb34"),
  img("1436491865332-7a61a109cc05"),
] as const;

const GALLERY_BY_TOUR_ID: Record<string, readonly string[]> = {
  borghese: [
    img("1552832230-c0197dd311b5"),
    img("1506744038136-46273834b3fb"),
    img("1523906834658-6e24ef2386f9"),
    img("1548013146-72479768bada"),
  ],
  vesuvio: [
    img("1519125323398-675f0ddb6308"),
    img("1534445867742-43195f401b6c"),
    img("1523906834658-6e24ef2386f9"),
    img("1502602898657-3e91760cbb34"),
  ],
  "rome-taxi": [
    img("1523906834658-6e24ef2386f9"),
    img("1552832230-c0197dd311b5"),
    img("1506744038136-46273834b3fb"),
  ],
  colosseum: [
    img("1506744038136-46273834b3fb"),
    img("1552832230-c0197dd311b5"),
    img("1523906834658-6e24ef2386f9"),
    img("1548013146-72479768bada"),
  ],
  vatican: [
    img("1548013146-72479768bada"),
    img("1552832230-c0197dd311b5"),
    img("1506744038136-46273834b3fb"),
    img("1523906834658-6e24ef2386f9"),
    img("1436491865332-7a61a109cc05"),
  ],
  amalfi: [
    img("1534445867742-43195f401b6c"),
    img("1519125323398-675f0ddb6308"),
    img("1523906834658-6e24ef2386f9"),
    img("1502602898657-3e91760cbb34"),
  ],
};

const DEFAULT_HIGHLIGHTS = [
  "Skip-the-line or priority entry where applicable",
  "Licensed local guide (English-speaking)",
  "Small-group experience",
  "Instant confirmation on booking",
  "Mobile voucher accepted",
] as const;

const HIGHLIGHTS_BY_TOUR_ID: Record<string, readonly string[]> = {
  vesuvio: [
    "Round-trip transport from Naples",
    "Volcano crater hike with guide",
    "Panoramic views of the Bay of Naples",
    "Free time for photos at the summit",
    "Safety briefing before the ascent",
  ],
  colosseum: [
    "Skip-the-line Colosseum entry",
    "Roman Forum & Palatine Hill access",
    "Expert archaeologist guide",
    "Headsets included for groups",
  ],
  vatican: [
    "Vatican Museums fast-track entry",
    "Sistine Chapel visit",
    "St. Peter's Basilica (when open)",
    "Official licensed Vatican guide",
  ],
};

export type TourDetailPlanStep = {
  title: string;
  /** Plain text (demo / legacy fallback). */
  description?: string;
  bullets?: string[];
  /** Rich HTML from admin itinerary editor. */
  html?: string;
};

export type TourDetailReview = {
  author: string;
  date: string;
  rating: number;
  comment: string;
};

export type TourDetailStaticContent = {
  images: string[];
  highlights: string[];
  overview: string;
  plan: TourDetailPlanStep[];
  location: {
    mapSubtitle: string;
    mapQuery: string;
    meetingPoint: string;
    endPoint: string;
    notes: string;
  };
  reviews: TourDetailReview[];
};

function uniqueImages(urls: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const u of urls) {
    if (!seen.has(u)) {
      seen.add(u);
      out.push(u);
    }
  }
  return out;
}

function padGallery(urls: string[], min: number): string[] {
  const out = uniqueImages(urls);
  if (out.length >= min) return out;
  for (const url of GALLERY_POOL) {
    if (out.length >= min) break;
    if (!out.includes(url)) out.push(url);
  }
  let i = 0;
  while (out.length < min && i < GALLERY_POOL.length * 2) {
    const url = GALLERY_POOL[i % GALLERY_POOL.length];
    if (!out.includes(url)) out.push(url);
    i += 1;
  }
  return out.slice(0, Math.max(min, out.length));
}

export function getTourDetailGallery(tour: TourListing): string[] {
  const min = TOUR_DETAIL_GALLERY_MIN;
  if (tour.images && tour.images.length >= min) {
    return tour.images;
  }
  const preset = GALLERY_BY_TOUR_ID[tour.id];
  return padGallery([tour.imageUrl, ...(tour.images ?? []), ...(preset ?? []), ...GALLERY_POOL], min);
}

function defaultPlan(tour: TourListing): TourDetailPlanStep[] {
  const city = tour.location.split(",")[0]?.trim() ?? tour.location;

  return [
    {
      title: `Meet in ${city} (port, station, airport, or city center)`,
      description: `Start your ${tour.title} with pickup or a central meeting point in ${tour.location}. Private transfers can be arranged on request — your confirmation email includes exact details.`,
      bullets: [
        "Flexible pickup time when transfer is included",
        "Free time to prepare before the guided portion",
        "Professional driver or guide, English-speaking",
        "Stress-free drop-off at the end of the day",
      ],
    },
    {
      title: `Main experience — about ${tour.durationLabel}`,
      description: `The guided portion of ${tour.title}. Your host shares history, tips, and the best photo spots along the route.`,
    },
    {
      title: `Free time & highlights near ${city}`,
      description:
        "Pause for photos, coffee, or shopping where the itinerary allows. Your guide suggests the best local spots.",
    },
    {
      title: `Return or drop-off in ${city}`,
      description:
        "Tour ends at the agreed location. Ask your guide for restaurant or transport recommendations before you leave.",
    },
  ];
}

const MAP_BY_TOUR_ID: Record<string, { mapSubtitle: string; mapQuery: string }> = {
  amalfi: {
    mapSubtitle: "Sorrento, Metropolitan City of Naples, Italy",
    mapQuery: "80067 Sorrento, Metropolitan City of Naples, Italy",
  },
  vesuvio: {
    mapSubtitle: "Mount Vesuvius, Metropolitan City of Naples, Italy",
    mapQuery: "Mount Vesuvius, 80044 Ottaviano NA, Italy",
  },
  borghese: {
    mapSubtitle: "Rome, Metropolitan City of Rome Capital, Italy",
    mapQuery: "Galleria Borghese, Piazzale Scipione Borghese, Rome, Italy",
  },
  colosseum: {
    mapSubtitle: "Rome, Metropolitan City of Rome Capital, Italy",
    mapQuery: "Colosseum, Piazza del Colosseo, Rome, Italy",
  },
  vatican: {
    mapSubtitle: "Vatican City",
    mapQuery: "Vatican Museums, Viale Vaticano, Vatican City",
  },
  "rome-taxi": {
    mapSubtitle: "Rome, Metropolitan City of Rome Capital, Italy",
    mapQuery: "Rome, Metropolitan City of Rome Capital, Italy",
  },
};

function defaultLocation(tour: TourListing): TourDetailStaticContent["location"] {
  const mapPreset = MAP_BY_TOUR_ID[tour.id];
  const mapSubtitle =
    mapPreset?.mapSubtitle ?? (tour.location.includes(",") ? tour.location : `${tour.location}, Italy`);
  const mapQuery = mapPreset?.mapQuery ?? mapSubtitle;

  return {
    mapSubtitle,
    mapQuery,
    meetingPoint: `Central meeting point in ${tour.location} — exact address sent in your confirmation email.`,
    endPoint: "Same area or nearby landmark (guide will confirm on the day).",
    notes: "Wear comfortable shoes. In peak season, allow extra time for security checks at major sites.",
  };
}

export function getTourDetailStaticContent(
  tour: TourListing,
  fallbackOverviewTemplate: string
): TourDetailStaticContent {
  const intro = fallbackOverviewTemplate
    .replace("{title}", tour.title)
    .replace("{location}", tour.location)
    .replace("{duration}", tour.durationLabel);

  const overview = [
    intro,
    `Experience ${tour.title} with a licensed local team. Plan for about ${tour.durationLabel}.`,
    "Please arrive 15 minutes early with your confirmation (digital or printed). This is demo static copy — replace with live CMS content when connected.",
  ].join("\n\n");

  return {
    images: getTourDetailGallery(tour),
    highlights:
      tour.highlights && tour.highlights.length > 0
        ? tour.highlights
        : [...(HIGHLIGHTS_BY_TOUR_ID[tour.id] ?? DEFAULT_HIGHLIGHTS)],
    overview,
    plan: defaultPlan(tour),
    location: defaultLocation(tour),
    reviews: [],
  };
}
