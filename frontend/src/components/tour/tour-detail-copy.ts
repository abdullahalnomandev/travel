import type { Dictionary } from "@/lib/dictionaries";
import { tourDetailLocaleCopy } from "@/lib/dictionaries/tour-detail-locale";

export type TourDetailBookingUi = {
  stepsHintTransport: string;
  stepsHint: string;
  dateHintTransport: string;
  dateHint: string;
  startingTimeSingle: string;
  startingTimeSelect: string;
  pickupLocation: string;
  pickupPlaceholder: string;
  pickupSearch: string;
  dropoffLocation: string;
  dropoffPlaceholder: string;
  dropoffSearch: string;
  placeSearchHint: string;
  placeSearchNoResults: string;
  cancelFreeShort: string;
  taxesIncluded: string;
  continueCheckout: string;
  choosePickup: string;
  chooseDropoff: string;
  adjustGuestsSidebar: string;
  selectOption: string;
  guestsFallback: string;
  noOptionsForDate: string;
  chooseFromOptionsOne: string;
  chooseFromOptionsMany: string;
  durationPrefix: string;
  oneGuest: string;
  minGuestsSuffix: string;
  maxGuestsSuffix: string;
  tourOptionFallback: string;
  guestAtLeastOne: string;
  guestMinRequired: string;
  guestMaxExceeded: string;
  startingTimeAria: string;
};

export function formatGuestLimitMessage(
  ui: TourDetailBookingUi,
  { min, max, total }: { min: number; max: number; total: number }
): string | null {
  if (total < min) {
    return min === 1 ? ui.guestAtLeastOne : ui.guestMinRequired.replace("{min}", String(min));
  }
  if (max && total > max) {
    return ui.guestMaxExceeded.replace("{max}", String(max));
  }
  return null;
}

export type TourDetailLocaleBundle = TourDetailCopy & {
  bookingUi: TourDetailBookingUi;
};

/** Static UI copy — English fallback only */
export const TOUR_DETAIL_STATIC = {
  share: "Share",
  wishlist: "Wishlist",
  savedToWishlist: "Saved",
  copyLink: "Copy link",
  linkCopied: "Link copied to clipboard.",
  linkCopyFailed: "Could not copy link.",
  shareOnFacebook: "Facebook",
  shareOnX: "X (Twitter)",
  shareOnWhatsApp: "WhatsApp",
  shareByEmail: "Email",
  shareWithDevice: "Share via device",
  previousImage: "Previous image",
  nextImage: "Next image",
  playVideo: "Play video",
  playVideos: "Play videos ({count})",
  playVideoHint: "Opens in a fullscreen player",
  playVideosHint: "{count} videos — tap to watch",
  closeVideo: "Close video",
  previousVideo: "Previous video",
  nextVideo: "Next video",
  highlights: "Highlights",
  tourPlanPlaceholder: "A detailed itinerary for this tour will be available soon.",
  locationPlaceholder: "Meeting point, pickup area, and map details will be shown here.",
  reviewsPlaceholder: "Reviews from verified guests will appear here.",
  noReviewsYet: "No reviews yet.",
  reviewsLoadErrorTitle: "Couldn't load reviews",
  reviewsLoadErrorBody: "Something went wrong while fetching guest reviews. Refresh the page or try again in a moment.",
  exploreMore: "Explore other options",
  selectDate: "Select date",
  selectDateRequired: "Please select a tour date to continue.",
  continue: "Continue",
  decrease: "Decrease",
  increase: "Increase",
  maxGuests: "Maximum {max} guests total.",
  perVehicle: "per vehicle",
  guestsSelected: "{count} selected",
  checkingAvailability: "Checking live availability…",
  bookingUnavailable:
    "This experience cannot be booked for the selected date and guests right now. Please choose another date or option, or contact us.",
  pickupLocationRequired: "Choose a pickup location to continue.",
  freeCancellation: "Free cancellation",
  freeCancellationBody: "Cancel up to 24 hours before the tour starts for a full refund.",
  reserveNowPayLater: "Reserve now, pay later",
  reserveNowPayLaterBody: "Hold your spot today — pay when it suits you.",
  tourMap: "Tour map",
  tabs: {
    overview: "Overview",
    plan: "Tour plan",
    location: "Location",
    reviews: "Reviews",
  },
  guestLabels: {
    adult: "Adults",
    youth: "Youth",
    child: "Children",
    infant: "Infants",
  },
  guestAgeRanges: {
    adult: "Age 18+",
    youth: "Age 13–17",
    child: "Age 3–12",
    infant: "Age 0–2",
  },
} as const;

export type TourDetailCopy = {
  backToTours: string;
  bookNow: string;
  overview: string;
  duration: string;
  location: string;
  category: string;
  fromPrice: string;
  perPerson: string;
  perVehicle: string;
  guestsSelected: string;
  checkingAvailability: string;
  bookingUnavailable: string;
  pickupLocationRequired: string;
  notFoundTitle: string;
  notFoundBody: string;
  fallbackOverview: string;
  share: string;
  wishlist: string;
  savedToWishlist: string;
  copyLink: string;
  linkCopied: string;
  linkCopyFailed: string;
  shareOnFacebook: string;
  shareOnX: string;
  shareOnWhatsApp: string;
  shareByEmail: string;
  shareWithDevice: string;
  previousImage: string;
  nextImage: string;
  playVideo: string;
  playVideos: string;
  playVideoHint: string;
  playVideosHint: string;
  closeVideo: string;
  previousVideo: string;
  nextVideo: string;
  highlights: string;
  tourPlanPlaceholder: string;
  locationPlaceholder: string;
  reviewsPlaceholder: string;
  noReviewsYet: string;
  reviewsLoadErrorTitle: string;
  reviewsLoadErrorBody: string;
  exploreMore: string;
  selectDate: string;
  selectDateRequired: string;
  continue: string;
  decrease: string;
  increase: string;
  maxGuests: string;
  freeCancellation: string;
  freeCancellationBody: string;
  reserveNowPayLater: string;
  reserveNowPayLaterBody: string;
  tourMap: string;
  tabs: {
    overview: string;
    plan: string;
    location: string;
    reviews: string;
  };
  guestLabels: Record<"adult" | "youth" | "child" | "infant", string>;
  guestAgeRanges: Record<"adult" | "youth" | "child" | "infant", string>;
  bookingUi: TourDetailBookingUi;
};

export function getTourDetailCopy(dict: Dictionary): TourDetailCopy {
  const localized = tourDetailLocaleCopy(dict.lang);
  const fromDict = dict.tourPage.detail;

  return {
    ...localized,
    backToTours: fromDict.backToTours || localized.backToTours,
    bookNow: fromDict.bookNow || localized.bookNow,
    overview: fromDict.overview || localized.overview,
    tabs: {
      ...localized.tabs,
      overview: fromDict.overview || localized.tabs.overview,
    },
  };
}
