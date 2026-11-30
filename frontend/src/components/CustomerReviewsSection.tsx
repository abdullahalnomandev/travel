"use client";

import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import {
  type HomeReviewCarouselItem,
  type HomeReviewsPayload,
  formatHomeReviewCount,
  homeRatingLabel,
} from "@/lib/reviews/public-home-reviews";
import { aos } from "@/lib/aos";
import { cn } from "@/lib/utils";
import { type as ty } from "@/lib/typography";

const CARD_WIDTH = 360;
const CARD_GAP = 20;
const CARD_SCROLL = CARD_WIDTH + CARD_GAP;
const SCROLL_EDGE = 4;

function StarRating({ value, size = "md" }: { value: number; size?: "md" | "sm" }) {
  const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  return (
    <div className="flex gap-0.5" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={cn(
            iconClass,
            i < value
              ? "fill-[var(--gold-600)] text-[var(--gold-600)]"
              : "fill-zinc-200 text-zinc-200",
          )}
          strokeWidth={1.5}
          aria-hidden
        />
      ))}
    </div>
  );
}

function initials(name: string) {
  const parts = name.replace(/&/g, " ").split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function reviewHref(lang: Locale, item: HomeReviewCarouselItem): string | null {
  if (!item.tourId) return null;
  const base = `/tour/${item.tourId}?tab=reviews`;
  if (item.id > 0) {
    return localeHref(lang, `${base}&reviewId=${item.id}`);
  }
  return localeHref(lang, base);
}

function ReviewCard({
  item,
  lang,
  viewReviewAria,
}: {
  item: HomeReviewCarouselItem;
  lang: Locale;
  viewReviewAria: string;
}) {
  const href = reviewHref(lang, item);
  const cardClass = cn(
    "flex h-[320px] min-h-[320px] max-h-[320px] w-[min(360px,calc(100vw-2.5rem))] shrink-0 flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-6 sm:w-[360px] sm:p-7",
    "shadow-[0_8px_30px_-12px_rgba(0,0,0,0.08)]",
    "transition-[box-shadow,border-color,background-color] duration-300",
    href
      ? cn(
          "cursor-pointer no-underline text-inherit outline-none",
          "hover:border-[var(--gold-600)]/25 hover:bg-zinc-50/40 hover:shadow-[0_16px_36px_-14px_rgba(0,0,0,0.12)]",
          "focus-visible:ring-2 focus-visible:ring-[var(--gold-600)]/35 focus-visible:ring-offset-2",
        )
      : "hover:border-zinc-300 hover:shadow-[0_16px_36px_-14px_rgba(0,0,0,0.1)]",
  );

  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <Quote
          className="h-7 w-7 shrink-0 text-[var(--gold-600)]/45"
          strokeWidth={1.25}
          aria-hidden
        />
        <StarRating value={item.rating} size="sm" />
      </div>
      <blockquote
        className={cn(
          ty.body,
          "mt-5 min-h-0 flex-1 overflow-hidden text-zinc-700 line-clamp-6 [overflow-wrap:anywhere]",
        )}
        title={item.text}
      >
        “{item.text}”
      </blockquote>
      <footer className="mt-auto flex shrink-0 items-center gap-3 border-t border-zinc-100 pt-5">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-zinc-100 to-zinc-200/90 text-sm font-bold text-zinc-800 ring-1 ring-zinc-200/80"
          aria-hidden
        >
          {initials(item.author)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-zinc-900">{item.author}</p>
          <p className="truncate text-xs font-medium text-zinc-500">{item.meta}</p>
          {item.date ? (
            <p className="text-[11px] text-zinc-400">{item.date}</p>
          ) : null}
        </div>
      </footer>
    </>
  );

  if (!href) {
    return <article className={cardClass}>{inner}</article>;
  }

  return (
    <Link
      href={href}
      className={cardClass}
      aria-label={viewReviewAria.replace("{author}", item.author)}
    >
      {inner}
    </Link>
  );
}

export default function CustomerReviewsSection({
  dict,
  lang,
  homeReviews,
}: {
  dict: Dictionary;
  lang: Locale;
  homeReviews: HomeReviewsPayload;
}) {
  const section = dict.customerReviews;
  const items = homeReviews.items;
  const summary = homeReviews.summary;
  const hasSummary = summary && summary.reviewsCount > 0;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [fadeEdges, setFadeEdges] = useState({ left: false, right: false });

  const updateFadeEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= SCROLL_EDGE) {
      setFadeEdges({ left: false, right: false });
      return;
    }
    setFadeEdges({
      left: el.scrollLeft > SCROLL_EDGE,
      right: el.scrollLeft < maxScroll - SCROLL_EDGE,
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || window.location.hash !== "#reviews") return;
    const el = document.getElementById("reviews");
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateFadeEdges();
    el.addEventListener("scroll", updateFadeEdges, { passive: true });
    const ro = new ResizeObserver(updateFadeEdges);
    ro.observe(el);
    window.addEventListener("resize", updateFadeEdges);
    return () => {
      el.removeEventListener("scroll", updateFadeEdges);
      ro.disconnect();
      window.removeEventListener("resize", updateFadeEdges);
    };
  }, [updateFadeEdges, items.length]);

  const scrollBy = useCallback((direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * CARD_SCROLL, behavior: "smooth" });
  }, []);

  const summaryStars = hasSummary
    ? Math.min(5, Math.max(1, Math.round(summary!.avgRating)))
    : 5;

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      id="reviews"
      className="relative z-0 w-full scroll-mt-[5.5rem] overflow-hidden bg-[#f6f6f6] py-14 md:py-20"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div
          className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-12"
          {...aos(true, "fade-up", 0, { duration: 700 })}
        >
          <div className="max-w-2xl">
            <p className={ty.eyebrowCaps}>{section.eyebrow}</p>
            <h2 className={cn(ty.sectionTitle, "mt-2")}>{section.title}</h2>
            <p className={cn(ty.body, "mt-4")}>{section.subtitle}</p>
          </div>

          {hasSummary ? (
            <div
              className="flex shrink-0 flex-col rounded-2xl border border-zinc-200/90 bg-white px-6 py-5 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.12)] sm:flex-row sm:items-center sm:gap-6 sm:px-8"
              {...aos(true, "fade-up", 100, { duration: 650 })}
            >
              <div>
                <p className="text-4xl font-bold tracking-tight text-zinc-900">
                  {summary!.avgRating.toFixed(1)}
                  <span className="text-lg font-semibold text-zinc-400">/5</span>
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--gold-700)]">
                  {homeRatingLabel(summary!.avgRating)}
                </p>
              </div>
              <div className="mt-4 border-t border-zinc-100 pt-4 sm:mt-0 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                <StarRating value={summaryStars} />
                <p className="mt-2 text-sm font-medium text-zinc-700">
                  {formatHomeReviewCount(summary!.reviewsCount)}
                </p>
                <p className="mt-0.5 text-xs text-zinc-500">{section.sourceLabel}</p>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="relative mt-10 w-full md:mt-12">
        <div
          ref={scrollerRef}
          role="region"
          aria-label={section.title}
          className="reviews-scroller flex gap-[20px] overflow-x-auto overflow-y-visible overscroll-x-contain scroll-smooth px-[20px] py-2 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {items.map((item) => (
            <ReviewCard
              key={String(item.id)}
              item={item}
              lang={lang}
              viewReviewAria={section.viewReviewAria}
            />
          ))}
        </div>

        <div
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 z-10 w-14 bg-gradient-to-r from-[#f6f6f6] via-[#f6f6f6]/85 to-transparent transition-opacity duration-300 sm:w-20",
            fadeEdges.left ? "opacity-100" : "opacity-0",
          )}
          aria-hidden
        />
        <div
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 z-10 w-14 bg-gradient-to-l from-[#f6f6f6] via-[#f6f6f6]/85 to-transparent transition-opacity duration-300 sm:w-20",
            fadeEdges.right ? "opacity-100" : "opacity-0",
          )}
          aria-hidden
        />
      </div>

      <div
        className="mt-6 flex w-full justify-end gap-3 px-[20px]"
        {...aos(true, "fade-up", 200, { duration: 600 })}
      >
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          aria-label={section.prevAria}
          className="btn-interactive flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 text-[var(--gold-300)] shadow-md ring-1 ring-[var(--gold-600)]/50 transition hover:bg-zinc-800"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => scrollBy(1)}
          aria-label={section.nextAria}
          className="btn-interactive flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 text-[var(--gold-300)] shadow-md ring-1 ring-[var(--gold-600)]/50 transition hover:bg-zinc-800"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={2} />
        </button>
      </div>
    </section>
  );
}
