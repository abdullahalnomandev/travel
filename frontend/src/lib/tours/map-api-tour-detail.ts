import type { TourListing } from "@/components/tour/tour-listings";
import {
  getTourDetailGallery,
  getTourDetailStaticContent,
  type TourDetailPlanStep,
  type TourDetailStaticContent,
} from "@/components/tour/tour-detail-static-data";
import { mapApiTourToListing } from "@/lib/tours/public-tours";
import { toRenderableHtml } from "@/utils/htmlContent";

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeHighlights(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => stripHtml(String(item ?? "")))
    .filter((text) => text.length > 0);
}

function mapTourPlan(raw: unknown): TourDetailPlanStep[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((step) => {
      const row = step as Record<string, unknown>;
      const title = String(row.title ?? "").trim();
      const detailsRaw = String(row.details ?? "").trim();
      if (!title && !detailsRaw) return null;

      const rendered = detailsRaw ? toRenderableHtml(detailsRaw) : "";
      const hasHtmlMarkup = /<[a-z][\s\S]*>/i.test(rendered);

      const item: TourDetailPlanStep = {
        title: title || "Itinerary step",
        html: hasHtmlMarkup ? rendered : undefined,
        description: !hasHtmlMarkup && detailsRaw ? detailsRaw : undefined,
      };
      return item;
    })
    .filter((step): step is TourDetailPlanStep => step !== null);
}

function galleryFromApi(api: Record<string, unknown>): string[] {
  const fromImages = Array.isArray(api.images)
    ? api.images.filter((url) => typeof url === "string" && url.length > 0)
    : [];

  if (fromImages.length > 0) return fromImages as string[];

  const gallery = api.gallery;
  if (Array.isArray(gallery)) {
    return gallery
      .map((item) => {
        if (typeof item === "string") return item;
        const row = item as Record<string, unknown>;
        return typeof row.image === "string" ? row.image : "";
      })
      .filter(Boolean);
  }

  return [];
}

export type TourDetailViewModel = {
  tour: TourListing;
  content: TourDetailStaticContent;
};

export function buildTourDetailViewModel(
  api: Record<string, unknown>,
  fallbackOverviewTemplate: string,
): TourDetailViewModel {
  const baseListing = mapApiTourToListing(api);
  const gallery = galleryFromApi(api);
  const highlights = normalizeHighlights(api.highlights);

  const tour: TourListing = {
    ...baseListing,
    images: gallery.length > 0 ? gallery : baseListing.images,
    highlights: highlights.length > 0 ? highlights : baseListing.highlights,
    category:
      baseListing.category ??
      (api.category ? String(api.category) : undefined),
  };

  const fallback = getTourDetailStaticContent(tour, fallbackOverviewTemplate);
  const description = api.description ? stripHtml(String(api.description)) : "";
  const plan = mapTourPlan(api.tour_plan);
  const locationNotes = api.location_description
    ? stripHtml(String(api.location_description))
    : fallback.location.notes;

  const mapSubtitle =
    String(api.location ?? tour.location) || fallback.location.mapSubtitle;

  const content: TourDetailStaticContent = {
    ...fallback,
    reviews: [],
    images: getTourDetailGallery(tour),
    highlights:
      highlights.length > 0 ? highlights : fallback.highlights,
    overview: description || fallback.overview,
    plan: plan.length > 0 ? plan : fallback.plan,
    location: {
      ...fallback.location,
      mapSubtitle,
      mapQuery: mapSubtitle,
      notes: locationNotes,
      meetingPoint:
        locationNotes.split("\n")[0]?.trim() || fallback.location.meetingPoint,
    },
  };

  return { tour, content };
}
