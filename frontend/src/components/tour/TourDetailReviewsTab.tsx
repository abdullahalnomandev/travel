"use client";

import { Loader2, MessageSquareQuote, Quote } from "lucide-react";
import { useEffect } from "react";
import { useGetTourReviewsQuery } from "@/redux/fetures/tours/tourReviewsApi";
import ReviewSourceAttribution from "@/components/reviews/ReviewSourceAttribution";
import TourListingStars from "./TourListingStars";
import type { TourDetailCopy } from "./tour-detail-copy";
import { cn } from "@/lib/utils";

type Props = {
  tourId: string;
  d: TourDetailCopy;
  active: boolean;
  highlightReviewId?: string | null;
};

export function TourDetailReviewsPrefetch({ tourId }: { tourId: string }) {
  useGetTourReviewsQuery({ tourId, perPage: 20 }, { skip: !tourId });
  return null;
}

type ReviewRow = Record<string, unknown>;

function reviewInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

function TourDetailReviewCard({
  review,
  highlighted,
}: {
  review: ReviewRow;
  highlighted?: boolean;
}) {
  const author =
    String(review.customer_name ?? review.name ?? "Guest").trim() || "Guest";
  const comment = String(review.comment ?? review.text ?? "").trim();
  const rating = Math.min(5, Math.max(0, Number(review.rating) || 0));
  const date = String(review.date ?? review.created_at ?? "");
  const avatar = review.customer_avatar as string | undefined;
  const hasSource = Boolean(String(review.source_name ?? "").trim());
  const initials = reviewInitials(author);
  const reviewId =
    review.id != null && String(review.id).length > 0
      ? String(review.id)
      : undefined;

  return (
    <article
      id={reviewId ? `tour-review-${reviewId}` : undefined}
      className={cn(
        "scroll-mt-28 rounded-2xl border border-zinc-200/75 bg-white p-6 sm:p-7",
        "shadow-[0_8px_30px_-14px_rgba(0,0,0,0.08)]",
        "transition-[box-shadow,transform] duration-300 hover:-translate-y-px hover:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.1)]",
        highlighted && "ring-2 ring-[var(--gold-600)]/40 ring-offset-2",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <Quote
          className="size-7 shrink-0 text-[var(--gold-600)]/40"
          strokeWidth={1.25}
          aria-hidden
        />
        <div className="flex shrink-0 items-center gap-2">
          <TourListingStars rating={rating} count={0} hideCount />
          <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-zinc-700">
            {rating.toFixed(1)}
          </span>
        </div>
      </div>

      {comment ? (
        <blockquote className="mt-4 border-none p-0 text-[15px] leading-[1.65] text-zinc-700 sm:text-base">
          <span className="text-zinc-400">&ldquo;</span>
          {comment}
          <span className="text-zinc-400">&rdquo;</span>
        </blockquote>
      ) : null}

      <footer className="mt-6 border-t border-zinc-100 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-zinc-100 to-zinc-200/90 text-sm font-bold text-zinc-800 ring-1 ring-zinc-200/80"
              aria-hidden
            >
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatar} alt="" className="size-full object-cover" />
              ) : (
                initials
              )}
            </span>
            <p className="truncate text-sm font-bold text-zinc-900">{author}</p>
          </div>
          {date ? (
            <time className="shrink-0 text-xs font-medium tabular-nums text-zinc-400">
              {date}
            </time>
          ) : null}
        </div>

        {hasSource ? (
          <ReviewSourceAttribution
            className="mt-4"
            sourceName={review.source_name as string}
            sourceUrl={review.source_url as string}
            sourceLogo={review.source_logo as string}
          />
        ) : null}
      </footer>
    </article>
  );
}

export default function TourDetailReviewsTab({
  tourId,
  d,
  active,
  highlightReviewId = null,
}: Props) {
  const { data, isLoading, isError } = useGetTourReviewsQuery(
    { tourId, perPage: 20 },
    { skip: !tourId || !active },
  );

  const reviews = (data?.data ?? []) as ReviewRow[];

  useEffect(() => {
    if (!active || !highlightReviewId || isLoading || reviews.length === 0) {
      return;
    }
    const id = `tour-review-${highlightReviewId}`;
    const frame = requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [active, highlightReviewId, isLoading, reviews.length]);

  if (!active) {
    return null;
  }

  if (isLoading && !data) {
    return (
      <div
        className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-200/60 bg-zinc-50/50 py-16 text-sm text-zinc-500"
        aria-busy="true"
        aria-label={d.tabs.reviews}
      >
        <Loader2 className="size-4 animate-spin text-zinc-400" aria-hidden />
        Loading reviews…
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyReviewsCard
        title={d.reviewsLoadErrorTitle}
        body={d.reviewsLoadErrorBody}
      />
    );
  }

  if (reviews.length === 0) {
    return (
      <EmptyReviewsCard title={d.noReviewsYet} body={d.reviewsPlaceholder} />
    );
  }

  return (
    <section className="flex flex-col gap-5">
      {reviews.map((review, i) => {
        const id =
          review.id != null && String(review.id).length > 0
            ? String(review.id)
            : null;
        return (
          <TourDetailReviewCard
            key={(review.id as number) ?? i}
            review={review}
            highlighted={
              highlightReviewId != null &&
              id != null &&
              id === highlightReviewId
            }
          />
        );
      })}
    </section>
  );
}

function EmptyReviewsCard({ title, body }: { title: string; body: string }) {
  return (
    <div
      className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/50 px-6 py-14 text-center"
      role="status"
    >
      <span
        className="flex size-12 items-center justify-center rounded-full bg-white text-zinc-400 shadow-sm ring-1 ring-zinc-100"
        aria-hidden
      >
        <MessageSquareQuote className="size-5" />
      </span>
      <p className="mt-4 text-sm font-semibold text-zinc-900">{title}</p>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-zinc-500">{body}</p>
    </div>
  );
}
