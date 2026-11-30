"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { IconLoader2, IconStar } from "@tabler/icons-react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { authPaths } from "@/lib/auth/paths";
import { localeHref } from "@/lib/locale-href";
import { useAuthToken } from "@/hooks/useAuthToken";
import {
  useGetMyReviewsQuery,
  useGetPendingReviewsQuery,
} from "@/redux/fetures/tours/tourReviewsApi";
import { resolveStorageUrl } from "@/utils/storageUrl";
import ReviewSection from "./ReviewSection";
import WriteReviewModal from "./WriteReviewModal";

type PendingItem = {
  order_id: number;
  order_number: string;
  tour_id: number;
  tour_slug?: string;
  tour_title: string;
  tour_image?: string;
  tour_date?: string;
  completed_at?: string;
};

type MyReviewItem = {
  id: number;
  tour_id: number;
  rating: number;
  comment?: string;
  created_at?: string;
  date?: string;
  tour?: {
    id: number;
    title: string;
    slug?: string;
    image?: string;
  } | null;
};

export default function ReviewsPage({ dict, lang }: { dict: Dictionary; lang: Locale }) {
  const t = dict.account.reviews;
  const { token, isReady } = useAuthToken();
  const [writeTarget, setWriteTarget] = useState<PendingItem | null>(null);

  const { data: pendingData, isLoading: pendingLoading } = useGetPendingReviewsQuery(
    { perPage: 20 },
    { skip: !token },
  );
  const { data: mineData, isLoading: mineLoading } = useGetMyReviewsQuery(
    { perPage: 20 },
    { skip: !token },
  );

  const pending = (pendingData?.data ?? []) as PendingItem[];
  const mine = (mineData?.data ?? []) as MyReviewItem[];

  if (!isReady) {
    return (
      <div className="flex justify-center py-16 text-zinc-500">
        <IconLoader2 className="h-6 w-6 animate-spin" aria-hidden />
      </div>
    );
  }

  if (!token) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-200 px-6 py-14 text-center text-sm text-zinc-600">
        {t.signInRequired}{" "}
        <Link
          href={localeHref(lang, authPaths.login)}
          className="cursor-pointer font-semibold text-zinc-900 underline underline-offset-2"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{t.title}</h1>
        <p className="mt-1 text-sm text-zinc-500">{t.subtitle}</p>
      </header>

      <ReviewSection title={t.awaitingTitle} subtitle={t.awaitingSubtitle}>
        {pendingLoading ? (
          <div className="flex justify-center py-10 text-zinc-400">
            <IconLoader2 className="h-5 w-5 animate-spin" aria-hidden />
          </div>
        ) : pending.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-400">{t.awaitingEmpty}</p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {pending.map((item) => {
              const image = resolveStorageUrl(item.tour_image);
              const dateLabel = item.tour_date || item.completed_at;
              return (
                <li key={item.order_id} className="flex flex-col gap-4 py-4 first:pt-0 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    {image ? (
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                        <Image src={image} alt="" fill className="object-cover" sizes="56px" />
                      </div>
                    ) : (
                      <div className="h-14 w-14 shrink-0 rounded-xl bg-zinc-100" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-medium text-zinc-900">{item.tour_title}</p>
                      {dateLabel ? (
                        <p className="mt-0.5 text-xs text-zinc-500">{dateLabel}</p>
                      ) : null}
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-400">{item.order_number}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWriteTarget(item)}
                    className="cursor-pointer shrink-0 rounded-full bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800"
                  >
                    {t.writeReview}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </ReviewSection>

      <ReviewSection title={t.yoursTitle} subtitle={t.yoursSubtitle}>
        {mineLoading ? (
          <div className="flex justify-center py-10 text-zinc-400">
            <IconLoader2 className="h-5 w-5 animate-spin" aria-hidden />
          </div>
        ) : mine.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center">
            <IconStar className="h-8 w-8 text-zinc-300" stroke={1.25} aria-hidden />
            <p className="mt-3 text-sm text-zinc-400">{t.yoursEmpty}</p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {mine.map((review) => {
              const tourTitle = review.tour?.title ?? t.unknownTour;
              const image = review.tour?.image ? resolveStorageUrl(review.tour.image) : null;
              const tourHref = review.tour_id
                ? localeHref(lang, `/tour/${review.tour_id}`)
                : null;

              return (
                <li key={review.id} className="py-4 first:pt-0">
                  <div className="flex gap-4">
                    {image ? (
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                        <Image src={image} alt="" fill className="object-cover" sizes="48px" />
                      </div>
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {tourHref ? (
                          <Link
                            href={tourHref}
                            className="cursor-pointer font-medium text-zinc-900 hover:underline"
                          >
                            {tourTitle}
                          </Link>
                        ) : (
                          <span className="font-medium text-zinc-900">{tourTitle}</span>
                        )}
                        <span className="inline-flex items-center gap-0.5 text-xs text-amber-600">
                          <IconStar className="h-3.5 w-3.5 fill-current" aria-hidden />
                          {review.rating}/5
                        </span>
                      </div>
                      {review.comment ? (
                        <p className="mt-2 line-clamp-3 text-sm text-zinc-600">{review.comment}</p>
                      ) : null}
                      <p className="mt-2 text-xs text-zinc-400">{review.date ?? review.created_at}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </ReviewSection>

      {writeTarget && (
        <WriteReviewModal
          dict={dict}
          tourId={writeTarget.tour_id}
          tourTitle={writeTarget.tour_title}
          onClose={() => setWriteTarget(null)}
        />
      )}
    </div>
  );
}
