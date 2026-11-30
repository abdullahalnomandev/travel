"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Clock,
  Heart,
  Images,
  MapPin,
  Star,
  Video,
} from "lucide-react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { authPaths } from "@/lib/auth/paths";
import { localeHref } from "@/lib/locale-href";
import { useTourFavorite } from "@/hooks/useTourFavorite";
import { cn } from "@/lib/utils";
import type { TourListing } from "./tour-listings";
import {
  hasListedDiscount,
  ListedPriceCardRow,
} from "@/components/common/listed-price";
import TourMediaModal from "./TourMediaModal";
import TourGalleryLightbox from "./TourGalleryLightbox";
import { getTourDetailCopy } from "./tour-detail-copy";
import type { TourGallerySlide } from "@/lib/tours/tour-gallery-slides";
import { youtubeVideoId } from "@/utils/youtubeEmbed";
import TourPromoRibbon from "./TourPromoRibbon";
import { formatListingDuration } from "./format-listing-duration";
import { tourDetailPath } from "@/lib/tours/tour-public-path";

const actionBtnClass =
  "flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-all duration-200 hover:scale-110 hover:bg-black/60 active:scale-95";

const detailHref = (lang: Locale, tour: Pick<TourListing, "id" | "slug">) =>
  localeHref(lang, tourDetailPath(tour));

const detailReviewsHref = (lang: Locale, tour: Pick<TourListing, "id" | "slug">) =>
  `${detailHref(lang, tour)}?tab=reviews`;

function youtubeSlidesFromEmbeds(
  embedUrls: string[],
  fallbackThumb: string,
): Extract<TourGallerySlide, { type: "youtube" }>[] {
  return embedUrls.map((embedUrl) => {
    const id =
      youtubeVideoId(embedUrl) ??
      embedUrl.split("/embed/")[1]?.split("?")[0] ??
      null;
    return {
      type: "youtube" as const,
      embedUrl,
      thumbnailUrl: id
        ? `https://img.youtube.com/vi/${id}/hqdefault.jpg`
        : fallbackThumb,
      watchUrl: id ? `https://www.youtube.com/watch?v=${id}` : embedUrl,
    };
  });
}

export default function TourListingCard({
  tour,
  dict,
  lang,
  alwaysShowFavorite = false,
  linkHref,
  hideOverlayActions = false,
  className,
  imageSizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  ctaVariant = "listing",
}: {
  tour: TourListing;
  dict: Dictionary;
  lang: Locale;
  alwaysShowFavorite?: boolean;
  linkHref?: string;
  hideOverlayActions?: boolean;
  className?: string;
  imageSizes?: string;
  /** Home carousel: grey CTA until card hover. */
  ctaVariant?: "listing" | "carousel";
}) {
  const labels = dict.tourPage.listing;
  const detailCopy = getTourDetailCopy(dict);
  const loginHref = localeHref(lang, authPaths.login);
  const href = linkHref ?? detailHref(lang, tour);
  const reviewsHref = linkHref
    ? `${linkHref}${linkHref.includes("?") ? "&" : "?"}tab=reviews`
    : detailReviewsHref(lang, tour);
  const router = useRouter();
  const onSale = hasListedDiscount(tour.price, tour.originalPrice);
  const durationShort = formatListingDuration(tour.durationLabel);
  const ratingLabel = `${Number(tour.rating).toFixed(1)} (${tour.reviewCount})`;

  const { isFavorited, toggleFavorite, isLoggedIn, isUpdating } = useTourFavorite(
    tour.id,
    {
      loginRequired: labels.loginRequiredWishlist,
      added: labels.addedToWishlist,
      removed: labels.removedFromWishlist,
    },
  );
  const [loginTipOpen, setLoginTipOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [lightboxSlides, setLightboxSlides] = useState<TourGallerySlide[]>([]);
  const [mediaOpen, setMediaOpen] = useState(false);
  const loginTipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const allSlides =
    tour.gallerySlides && tour.gallerySlides.length > 0
      ? tour.gallerySlides
      : [{ type: "image" as const, src: tour.imageUrl }];

  const imageSlides = useMemo(
    () => allSlides.filter((s): s is Extract<TourGallerySlide, { type: "image" }> => s.type === "image"),
    [allSlides],
  );

  const videoSlides = useMemo(() => {
    const fromGallery = allSlides.filter(
      (s): s is Extract<TourGallerySlide, { type: "youtube" }> => s.type === "youtube",
    );
    if (fromGallery.length > 0) return fromGallery;
    const embeds = tour.youtubeEmbedUrls ?? [];
    if (embeds.length === 0) return [];
    return youtubeSlidesFromEmbeds(embeds, tour.imageUrl);
  }, [allSlides, tour.youtubeEmbedUrls, tour.imageUrl]);

  useEffect(() => {
    return () => {
      if (loginTipTimer.current) clearTimeout(loginTipTimer.current);
    };
  }, []);

  const showLoginTip = () => {
    setLoginTipOpen(true);
    if (loginTipTimer.current) clearTimeout(loginTipTimer.current);
    loginTipTimer.current = setTimeout(() => setLoginTipOpen(false), 4500);
  };

  const onWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoggedIn) {
      showLoginTip();
      return;
    }
    void toggleFavorite();
  };

  const openGalleryLightbox = (slides: TourGallerySlide[], startIndex = 0) => {
    if (slides.length === 0) return;
    setLightboxSlides(slides);
    setGalleryIndex(Math.max(0, Math.min(startIndex, slides.length - 1)));
    setGalleryOpen(true);
  };

  const openMedia = (mode: "gallery" | "video") => {
    if (mode === "gallery") {
      openGalleryLightbox(imageSlides, 0);
      return;
    }

    if (videoSlides.length > 0) {
      openGalleryLightbox(videoSlides, 0);
      return;
    }

    setMediaOpen(true);
  };

  return (
    <>
      <article
        className={cn(
          "group/card relative h-full overflow-hidden rounded-2xl bg-white shadow-lg shadow-zinc-200",
          "motion-safe:transition-all motion-safe:duration-300 motion-safe:ease-out",
          "motion-safe:hover:-translate-y-1.5 motion-safe:hover:shadow-[0_14px_32px_rgba(0,0,0,0.09)]",
          className,
        )}
      >
        <Link
          href={href}
          draggable={false}
          className="flex h-full cursor-pointer flex-col outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
        >
          <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100">
            <TourPromoRibbon tag={tour.promotionalTag} />
            {durationShort ? (
              <span className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-zinc-800 shadow-sm">
                <Clock className="size-3 text-gold-600" aria-hidden />
                {durationShort}
              </span>
            ) : null}
            <Image
              src={tour.imageUrl}
              alt=""
              fill
              draggable={false}
              className="object-cover transition-transform duration-500 ease-out group-hover/card:scale-[1.05]"
              sizes={imageSizes}
            />
          </div>

          <div className="flex flex-1 flex-col p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-1 text-xs text-zinc-500">
                <MapPin className="size-3.5 shrink-0 text-zinc-400" aria-hidden />
                <span className="truncate">{tour.location}</span>
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  router.push(reviewsHref);
                }}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md text-xs font-medium text-zinc-800 transition hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
                aria-label={`${ratingLabel}, view reviews`}
              >
                <Star
                  className="size-3.5 fill-gold-600 text-gold-600"
                  aria-hidden
                />
                {ratingLabel}
              </button>
            </div>

            <h2 className="mt-3 line-clamp-2 text-base font-bold leading-snug text-zinc-900 transition-colors duration-300 group-hover/card:text-zinc-950">
              {tour.title}
            </h2>

            <div className="mt-auto">
              <ListedPriceCardRow
                price={tour.price}
                originalPrice={tour.originalPrice}
                currency={labels.currency}
                discount={onSale ? tour.discount : null}
              />
            </div>

            <span
              className={cn(
                "mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-sm transition-all duration-300 ease-out group-active/card:scale-[0.98]",
                ctaVariant === "carousel"
                  ? "bg-zinc-100 text-zinc-800 group-hover/card:bg-[var(--accent)] group-hover/card:text-white group-hover/card:shadow-md"
                  : "bg-[var(--accent)] text-white group-hover/card:gap-3 group-hover/card:shadow-md group-hover/card:brightness-105",
              )}
            >
              {labels.moreInfo}
              {ctaVariant === "listing" ? (
                <ArrowRight
                  className="size-4 shrink-0 transition-transform duration-300 group-hover/card:translate-x-1"
                  aria-hidden
                />
              ) : null}
            </span>
          </div>
        </Link>

        {!hideOverlayActions ? (
          <div
            className={cn(
              "absolute right-3 top-3 z-20 flex flex-col gap-2 transition-opacity duration-200",
              alwaysShowFavorite || isFavorited || loginTipOpen
                ? "pointer-events-auto opacity-100"
                : "pointer-events-none opacity-0 group-hover/card:pointer-events-auto group-hover/card:opacity-100",
            )}
          >
            <div className="relative">
              {loginTipOpen ? (
                <div
                  id="wishlist-login-tip"
                  className="absolute right-full top-1/2 z-40 mr-2 w-[11.5rem] -translate-y-1/2 rounded-lg bg-zinc-900 px-3 py-2 text-left text-[11px] leading-snug text-white shadow-lg"
                  role="tooltip"
                >
                  {labels.loginRequiredWishlist}{" "}
                  <Link
                    href={loginHref}
                    className="cursor-pointer font-semibold text-white underline underline-offset-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {labels.loginLink}
                  </Link>
                  <span
                    className="absolute -right-1 top-1/2 size-2 -translate-y-1/2 rotate-45 bg-zinc-900"
                    aria-hidden
                  />
                </div>
              ) : null}
              <button
                type="button"
                aria-label={labels.wishlistLabel}
                aria-pressed={isFavorited}
                aria-describedby={loginTipOpen ? "wishlist-login-tip" : undefined}
                onClick={onWishlistClick}
                disabled={isUpdating}
                className={cn(
                  actionBtnClass,
                  isFavorited && "bg-[var(--accent)]/90",
                  isUpdating && "pointer-events-none opacity-70",
                )}
              >
                <Heart
                  className={cn(
                    "size-4 transition-transform duration-200",
                    isFavorited && "scale-110 fill-current",
                  )}
                  aria-hidden
                />
              </button>
            </div>
            {!alwaysShowFavorite ? (
              <>
                {imageSlides.length > 0 ? (
                  <button
                    type="button"
                    aria-label={labels.galleryLabel}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openMedia("gallery");
                    }}
                    className={actionBtnClass}
                  >
                    <Images className="size-4" aria-hidden />
                  </button>
                ) : null}
                {videoSlides.length > 0 ? (
                  <button
                    type="button"
                    aria-label={labels.videoLabel}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openMedia("video");
                    }}
                    className={actionBtnClass}
                  >
                    <Video className="size-4" aria-hidden />
                  </button>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}
      </article>

      <TourMediaModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        title={tour.title}
        imageUrl={tour.imageUrl}
        mode="video"
        closeLabel={labels.closeModal}
        videoCaption={labels.videoPreviewCaption}
      />

      {galleryOpen && lightboxSlides.length > 0 ? (
        <TourGalleryLightbox
          key={`${galleryIndex}-${lightboxSlides.length}-${lightboxSlides[0]?.type ?? "x"}`}
          slides={lightboxSlides}
          initialIndex={galleryIndex}
          onClose={() => setGalleryOpen(false)}
          closeLabel={detailCopy.closeVideo}
          previousLabel={detailCopy.previousImage}
          nextLabel={detailCopy.nextImage}
          tourTitle={tour.title}
        />
      ) : null}
    </>
  );
}
