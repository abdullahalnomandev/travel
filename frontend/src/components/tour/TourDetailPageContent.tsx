"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { notFound, useSearchParams } from "next/navigation";
import { fadeUp } from "@/lib/aos";
import { useRefreshAos } from "@/lib/use-refresh-aos";
import {
  CheckCircle2,
  Clock,
  Compass,
  Ticket,
} from "lucide-react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { tourCategoryLabel } from "./tour-search";
import { buildTourDetailViewModel } from "@/lib/tours/map-api-tour-detail";
import { mapApiTourToListing } from "@/lib/tours/public-tours";
import { useGetTourQuery } from "@/redux/fetures/orders/orderApi";
import { useGetFeaturedToursQuery } from "@/redux/fetures/tours/publicToursApi";
import TourDetailAvailableOptions from "./TourDetailAvailableOptions";
import TourDetailBookingSidebar from "./TourDetailBookingSidebar";
import { TourDetailBookingProvider } from "./TourDetailBookingContext";
import TourDetailBackLink from "./TourDetailBackLink";
import TourDetailExploreMore from "./TourDetailExploreMore";
import TourDetailGallery from "./TourDetailGallery";
import TourDetailPageSkeleton from "./TourDetailPageSkeleton";
import ListedPrice from "@/components/common/listed-price";
import TourListingStars from "./TourListingStars";
import { getTourDetailCopy } from "./tour-detail-copy";
import TourDetailLocationSection from "./TourDetailLocationSection";
import TourPlanTimeline from "./TourPlanTimeline";
import TourItineraryMap from "@/components/tour-details/tour-itinerary-map";
import TourDetailReviewsTab, {
  TourDetailReviewsPrefetch,
} from "./TourDetailReviewsTab";
import TourDetailHeaderActions from "./TourDetailHeaderActions";
import { checkoutCurrencySymbol } from "@/lib/currency";
import { slidesFromApiTour } from "@/lib/tours/tour-gallery-slides";
import { TOUR_BG_DETAIL, tourPageShell } from "./tour-layout";

const TAB_PANEL = fadeUp(0, 650);

export default function TourDetailPageContent({
  dict,
  lang,
  tourId,
}: {
  dict: Dictionary;
  lang: Locale;
  tourId: string;
}) {
  const d = getTourDetailCopy(dict);
  const listing = dict.tourPage.listing;

  const { data: apiTour, isLoading, isError } = useGetTourQuery(tourId);
  const { data: featuredTours = [] } = useGetFeaturedToursQuery(8);

  const searchParams = useSearchParams();
  const highlightReviewId = searchParams.get("reviewId");

  const [activeTab, setActiveTab] = useState<
    "overview" | "plan" | "location" | "reviews"
  >("overview");

  useEffect(() => {
    if (searchParams.get("tab") === "reviews") {
      setActiveTab("reviews");
      requestAnimationFrame(() => {
        document
          .getElementById("tour-detail-tabs")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [searchParams]);
  const viewModel = useMemo(() => {
    if (!apiTour) return null;
    return buildTourDetailViewModel(
      apiTour as Record<string, unknown>,
      d.fallbackOverview,
    );
  }, [apiTour, d.fallbackOverview]);

  const gallerySlides = useMemo(
    () => (apiTour ? slidesFromApiTour(apiTour as Record<string, unknown>) : []),
    [apiTour],
  );
  const youtubeEmbeds = useMemo(
    () =>
      gallerySlides
        .filter((s): s is Extract<(typeof gallerySlides)[number], { type: "youtube" }> => s.type === "youtube")
        .map((s) => s.embedUrl),
    [gallerySlides],
  );

  const playVideoLabel =
    youtubeEmbeds.length > 1
      ? d.playVideos.replace("{count}", String(youtubeEmbeds.length))
      : d.playVideo;

  const playVideoHint =
    youtubeEmbeds.length > 1
      ? d.playVideosHint.replace("{count}", String(youtubeEmbeds.length))
      : d.playVideoHint;

  const exploreMoreTours = useMemo(() => {
    const currentId = viewModel?.tour.id;
    if (!currentId) return [];
    return featuredTours
      .filter((item) => String(item?.id) !== String(currentId))
      .slice(0, 4)
      .map((item) => mapApiTourToListing(item as Record<string, unknown>));
  }, [featuredTours, viewModel?.tour.id]);

  useRefreshAos([activeTab]);

  if (!isLoading && (isError || !apiTour)) {
    notFound();
  }

  if (isLoading || !viewModel) {
    return <TourDetailPageSkeleton />;
  }

  const { tour, content } = viewModel;
  const images = content.images;
  const highlights = content.highlights;

  const category =
    tour.category != null ? tourCategoryLabel(dict, tour.category) : "—";

  const tabs: { key: typeof activeTab; label: string }[] = [
    { key: "overview", label: d.tabs.overview },
    { key: "plan", label: d.tabs.plan },
    { key: "location", label: d.tabs.location },
    { key: "reviews", label: d.tabs.reviews },
  ];

  return (
    <TourDetailBookingProvider
      dict={dict}
      lang={lang}
      d={d}
      tour={tour}
      apiTour={apiTour as Record<string, unknown>}
      currencyLabel={checkoutCurrencySymbol()}
    >
      <TourDetailReviewsPrefetch tourId={tour.id} />
      <div className={tourPageShell(TOUR_BG_DETAIL)}>
        <div className="mx-auto w-full min-w-0 max-w-7xl px-5 pb-20 pt-6 sm:px-8 sm:pt-8 lg:px-12">
          <div {...fadeUp(0, 600)}>
            <Suspense fallback={null}>
              <TourDetailBackLink dict={dict} lang={lang} />
            </Suspense>
          </div>

          {/* ── Header ─────────────────────────────────────────── */}
          <div
            {...fadeUp(60, 700)}
            className="mt-6 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between"
          >
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-sm text-zinc-500">
                {tour.location}
              </p>
              <h1 className="mt-1 font-heading text-3xl font-bold leading-tight text-zinc-900 sm:text-4xl">
                {tour.title}
              </h1>
            </div>
            <TourDetailHeaderActions
              tourId={tour.id}
              tourTitle={tour.title}
              shareLabel={d.share}
              wishlistLabel={d.wishlist}
              savedWishlistLabel={d.savedToWishlist}
              favoriteMessages={{
                loginRequired: listing.loginRequiredWishlist,
                added: listing.addedToWishlist,
                removed: listing.removedFromWishlist,
              }}
              shareCopy={{
                copyLink: d.copyLink,
                linkCopied: d.linkCopied,
                linkCopyFailed: d.linkCopyFailed,
                shareOnFacebook: d.shareOnFacebook,
                shareOnX: d.shareOnX,
                shareOnWhatsApp: d.shareOnWhatsApp,
                shareByEmail: d.shareByEmail,
                shareWithDevice: d.shareWithDevice,
              }}
            />
          </div>


          {/* ── Meta strip ─────────────────────────────────────── */}
          <div
            {...fadeUp(120, 650)}
            className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-zinc-200 pb-6"
          >
            <MetaItem icon={<Ticket className="size-4" aria-hidden />} label={d.fromPrice}>
              <ListedPrice
                price={tour.price}
                originalPrice={tour.originalPrice}
                currency={listing.currency}
                className="font-semibold text-[var(--accent)]"
                showPercent={false}
              />
            </MetaItem>
            <MetaItem icon={<Clock className="size-4" aria-hidden />} label={d.duration}>
              {tour.durationLabel}
            </MetaItem>
            <MetaItem icon={<Compass className="size-4" aria-hidden />} label={d.category}>
              {category}
            </MetaItem>
            <div className="ml-auto">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("reviews");
                  requestAnimationFrame(() => {
                    document
                      .getElementById("tour-detail-tabs")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  });
                }}
                className="cursor-pointer rounded-md transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
                aria-label={`${Number(tour.rating).toFixed(1)} (${tour.reviewCount}), ${d.tabs.reviews}`}
              >
                <TourListingStars rating={tour.rating} count={tour.reviewCount} />
              </button>
            </div>
          </div>

          <div {...fadeUp(180, 750)}>
            <TourDetailGallery
              images={images}
              slides={gallerySlides}
              tourTitle={tour.title}
              previousLabel={d.previousImage}
              nextLabel={d.nextImage}
              youtubeEmbedUrls={youtubeEmbeds}
              playVideoLabel={playVideoLabel}
              playVideoHint={playVideoHint}
              closeVideoLabel={d.closeVideo}
              previousVideoLabel={d.previousVideo}
              nextVideoLabel={d.nextVideo}
            />
          </div>

          {/* ── Body: content + sidebar (mobile: book first, then options, then tabs) ── */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px] lg:gap-10">
            <div
              className="order-2 min-w-0 lg:order-1 lg:col-start-1 lg:row-start-1"
              {...fadeUp(240, 700)}
            >
              <TourDetailAvailableOptions />

              {/* Tabs */}
              <div id="tour-detail-tabs" className="mt-8 flex flex-wrap gap-2 scroll-mt-24">
                {tabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`rounded-full cursor-pointer px-5 py-2 text-sm font-medium transition ${activeTab === tab.key
                      ? "bg-[var(--accent)] text-white shadow-sm"
                      : "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                      }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === "overview" && (
                <section {...TAB_PANEL} className="mt-6">
                  <h2 className="font-heading text-xl font-semibold text-zinc-900">
                    {d.overview}
                  </h2>
                  <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-zinc-600">
                    {content.overview}
                  </p>

                  <div className="mt-8">
                    <h3 className="font-heading text-lg font-semibold text-zinc-900">
                      {d.highlights}
                    </h3>
                    <ul className="mt-4 space-y-3">
                      {highlights.map((item, i) => (
                        <li
                          key={i}
                          {...fadeUp(80 + i * 50, 600)}
                          className="flex items-start gap-3 text-sm text-zinc-600"
                        >
                          <CheckCircle2
                            className="mt-0.5 size-4 shrink-0 text-[var(--accent)]"
                            aria-hidden
                          />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              )}

              {activeTab === "plan" && (
                <section {...TAB_PANEL} className="mt-6">
                  <TourPlanTimeline steps={content.plan} />
                  {apiTour ? <TourItineraryMap tour={apiTour} /> : null}
                </section>
              )}

              {activeTab === "location" && (
                <div {...TAB_PANEL}>
                  <TourDetailLocationSection
                    title={d.tourMap}
                    subtitle={content.location.mapSubtitle}
                    mapQuery={content.location.mapQuery}
                  />
                </div>
              )}

              {activeTab === "reviews" && (
                <div className="mt-6">
                  <TourDetailReviewsTab
                    tourId={tour.id}
                    d={d}
                    active={activeTab === "reviews"}
                    highlightReviewId={highlightReviewId}
                  />
                </div>
              )}
            </div>

            <div
              className="order-1 lg:order-2 lg:col-start-2 lg:row-start-1"
              {...fadeUp(200, 700)}
            >
              <TourDetailBookingSidebar />
            </div>
          </div>

          <TourDetailExploreMore
            dict={dict}
            lang={lang}
            tours={exploreMoreTours}
            title={d.exploreMore}
          />
        </div>
      </div>
    </TourDetailBookingProvider>
  );
}

function MetaItem({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="flex size-8 items-center justify-center rounded-full bg-white text-zinc-400 shadow-sm">
        {icon}
      </span>
      <span>
        <span className="block text-xs text-zinc-500">{label}</span>
        <span className="font-semibold text-zinc-900">{children}</span>
      </span>
    </div>
  );
}