'use client';

import { IconInfoCircle, IconStarFilled } from '@tabler/icons-react';
import { useGetTourReviewsQuery } from '@/redux/fetures/tours/tourReviewsApi';
import { reviewAvatar } from '@/utils/tourReviews';

function Stars({ count, size = 14 }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <IconStarFilled
          key={i}
          size={size}
          className={i < count ? 'text-primary' : 'text-gray-200'}
        />
      ))}
    </div>
  );
}

function ReviewCard({ review }) {
  const { initial, avatarColor } = reviewAvatar(review.name);

  return (
    <div className="rounded-2xl border border-gray-200 p-5">
      <div className="flex items-center gap-1.5">
        <Stars count={review.rating} />
        <span className="text-sm font-semibold text-[#1a2b49]">{review.rating}</span>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
          style={{ backgroundColor: avatarColor }}
        >
          {initial}
        </div>
        <div>
          <p className="text-sm font-bold text-[#1a2b49]">
            {review.name}
            {review.country ? ` – ${review.country}` : ''}
          </p>
          <p className="text-xs text-gray-500">
            {review.date}
            {review.verified_booking ? ' · Verified booking' : ''}
          </p>
        </div>
      </div>

      <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-[#1a2b49]">{review.comment}</p>
    </div>
  );
}

export default function TourDetailsExtraReviews({ tour, onSeeAllReviews }) {
  const tourId = tour?.id;

  const { data, isLoading, isError } = useGetTourReviewsQuery(
    { tourId, perPage: 20 },
    { skip: !tourId }
  );

  const reviews = data?.data ?? [];

  if (!tourId || isLoading) {
    return null;
  }

  if (isError || reviews.length === 0) {
    return null;
  }

  const previewReviews = reviews.slice(0, 2);

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-5">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-bold text-[#1a2b49]">What travelers loved</h2>
          <IconInfoCircle size={18} stroke={2} className="text-gray-400" />
        </div>

        <button
          type="button"
          onClick={onSeeAllReviews}
          className="rounded-full px-5 py-2.5 text-base font-semibold text-[#1a2b49] underline"
        >
          See more reviews
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {previewReviews.map((review) => (
          <ReviewCard key={review.id} review={review} />
        ))}
      </div>
    </div>
  );
}
