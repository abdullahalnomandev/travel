import type { Dictionary } from "@/lib/dictionaries";

export type HowItWorksMeetingMarker = "pickup" | "hill" | "bridge";

export type HowItWorksMeetingPoint = {
  number: number;
  marker: HowItWorksMeetingMarker;
  lat: number;
  lng: number;
  title: string;
  address: string;
  description: string;
};

/** City Hall bus stop → Seltún → Bridge Between Continents → loop */
const COORDS = [
  { lat: 64.1461, lng: -21.9419 },
  { lat: 63.8164, lng: -22.0522 },
  { lat: 63.8683, lng: -22.6744 },
] as const;

const MARKERS: HowItWorksMeetingMarker[] = ["pickup", "hill", "bridge"];

type MeetingPointCopy = {
  title: string;
  address: string;
  description: string;
};

const DEFAULT_MEETING_POINTS_COPY: MeetingPointCopy[] = [
  {
    title: "Bus stop #1 - Ráðhúsið - City Hall",
    address: "Tjarnargata 11, 101 Reykjavík",
    description: "Pick-up at City Hall bus stop · Name board · Driver meets you curbside",
  },
  {
    title: "Seltún Geothermal Area",
    address: "Krýsuvík, Reykjanes peninsula",
    description: "Seltún hot springs & mud pools · Scenic hill stop on your route",
  },
  {
    title: "Bridge Between Continents Iceland",
    address: "Sandvík, Reykjanes peninsula",
    description: "Continental divide bridge · Quick connector stop between continents",
  },
];

export function resolveHowItWorksMeetingPoints(dict: Dictionary): HowItWorksMeetingPoint[] {
  const fromDict = (dict.howItWorks as { meetingPoints?: MeetingPointCopy[] }).meetingPoints;

  const copy = fromDict?.length === 3 ? fromDict : DEFAULT_MEETING_POINTS_COPY;

  return copy.map((item, index) => ({
    number: index + 1,
    marker: MARKERS[index],
    lat: COORDS[index].lat,
    lng: COORDS[index].lng,
    title: item.title,
    address: item.address,
    description: item.description,
  }));
}
