'use client';

import { IconChevronLeft, IconChevronRight, IconUserFilled } from '@tabler/icons-react';
import { useEffect, useMemo, useState } from 'react';
import TourDetailsReviewComment from './tour-detials-review-comment';
import {
  useGetTourReviewsQuery,
  useGetTourReviewEligibilityQuery,
} from '@/redux/fetures/tours/tourReviewsApi';
import { buildScoreSummary, ratingLabel, reviewAvatar } from '@/utils/tourReviews';

const REVIEWS_PER_PAGE = 10;

function Stars({ count = 5 }) {
  return (
    <div className="flex items-center gap-[2px] text-[12px] leading-none text-[#ECBE1D]">
      {Array.from({ length: 5 }).map((_, index) => (
        <span key={index}>{index < count ? '★' : '☆'}</span>
      ))}
    </div>
  );
}

function ReviewsPagination({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <div className="mt-10 flex items-center justify-center gap-2">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
        disabled={currentPage === 1}
        aria-label="Previous page"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
      >
        <IconChevronLeft size={18} />
      </button>

      {Array.from({ length: totalPages }).map((_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onPageChange(i + 1)}
          aria-current={currentPage === i + 1 ? 'page' : undefined}
          className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition ${
            currentPage === i + 1
              ? 'bg-primary text-white'
              : 'border border-gray-200 text-gray-600 hover:border-primary hover:text-primary'
          }`}
        >
          {i + 1}
        </button>
      ))}

      <button
        type="button"
        onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
        disabled={currentPage === totalPages}
        aria-label="Next page"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
      >
        <IconChevronRight size={18} />
      </button>
    </div>
  );
}

export default function TourDetailsReviewTabs({ tour }) {
  const tourId = tour?.id;
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setIsLoggedIn(Boolean(localStorage.getItem('token')));
  }, []);

  useEffect(() => {
    setPage(1);
  }, [tourId]);

  const { data: reviewsData, isLoading: reviewsLoading, isError: reviewsError } = useGetTourReviewsQuery(
    { tourId, page, perPage: REVIEWS_PER_PAGE },
    { skip: !tourId }
  );

  const { data: eligibility, isLoading: eligibilityLoading } = useGetTourReviewEligibilityQuery(
    tourId,
    { skip: !tourId || !isLoggedIn }
  );

  const reviews = reviewsData?.data ?? [];
  const summary = reviewsData?.summary ?? {
    avg_rating: tour?.avg_rating ?? 0,
    reviews_count: tour?.reviews_count ?? 0,
  };
  const totalPages = reviewsData?.pagination?.last_page ?? 1;
  const ratingBars = useMemo(() => buildScoreSummary(reviews), [reviews]);

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const canReview = eligibility?.can_review ?? false;
  const canEditReview = eligibility?.can_edit_review ?? false;
  const hasReviewed = eligibility?.has_reviewed ?? false;
  const myReview = eligibility?.my_review ?? null;
  const reviewReason = eligibility?.reason ?? null;
  const reviewTourDate = eligibility?.tour_date ?? null;
  const hasPublishedReviews = reviews.length > 0;

  if (reviewsLoading) {
    return (
      <div className="max-w-[840px] py-6 text-sm text-[#999999]">
        Loading reviews...
      </div>
    );
  }

  if (reviewsError) {
    return (
      <div className="max-w-[840px]">
        <h2 className="mb-6 text-[32px] font-bold leading-tight text-[#111111]">
          Reviews
        </h2>
        <p className="mb-8 text-[14px] text-[#999999]">
          Unable to load reviews right now. Please refresh the page.
        </p>
        {!eligibilityLoading && (
          <TourDetailsReviewComment
            tourId={tourId}
            canReview={canReview}
            canEditReview={canEditReview}
            hasReviewed={hasReviewed}
            isLoggedIn={isLoggedIn}
            myReview={myReview}
            reason={reviewReason}
            tourDate={reviewTourDate}
          />
        )}
      </div>
    );
  }

  return (
    <div id="reviews-section" className="max-w-[840px] scroll-mt-24">
      <h2 className="mb-6 text-[32px] font-bold leading-tight text-[#111111]">
        Reviews
      </h2>

      {hasPublishedReviews ? (
        <>
          <div className="mb-10 rounded-2xl bg-[#f7f7f7] px-8 py-8 shadow-[0_8px_25px_rgba(0,0,0,0.03)]">
            <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-[210px_1fr]">
              <div className="flex items-start gap-3">
                <span className="text-[24px] text-primary">★</span>
                <div>
                  <div className="text-[26px] font-bold leading-none text-[#4d40ca]">
                    {Number(summary.avg_rating).toFixed(2)}/5
                  </div>
                  <div className="mt-2 text-[15px] font-semibold text-[#111111]">
                    {ratingLabel(summary.avg_rating)}
                  </div>
                  <div className="mt-1 text-[12px] text-[#8a8a8a]">
                    {summary.reviews_count} verified review{summary.reviews_count === 1 ? '' : 's'}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {ratingBars.map((item) => (
                  <div
                    key={item.name}
                    className="grid grid-cols-[90px_1fr] items-center gap-4"
                  >
                    <div className="flex items-center gap-2 text-[12px] text-[#666666]">
                      {item.name}
                      <span className="text-[#000000]">({item.score})</span>
                    </div>
                    <div className="h-[5px] overflow-hidden rounded-full bg-[#e9e9e9]">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-8">
            {reviews.map((review) => {
              const { initial } = reviewAvatar(review.name);
              const scores = review.scores && Object.keys(review.scores).length
                ? review.scores
                : {
                  Location: review.rating,
                  Amenities: review.rating,
                  Services: review.rating,
                  Price: review.rating,
                  Rooms: review.rating,
                };

              return (
                <div key={review.id}>
                  <div className="grid grid-cols-[58px_1fr] gap-5">
                    <div className="pt-1">
                      <div className="relative flex h-[46px] w-[46px] items-end justify-center rounded-full bg-[#d9d9d9]">
                        <span className="absolute z-10 text-sm font-bold text-white">{initial}</span>
                        <IconUserFilled size={40} className="absolute -bottom-1 text-white" />
                      </div>
                    </div>

                    <div>
                      <div className="relative rounded-xl bg-[#f6f6f6] px-7 py-6">
                        <span className="absolute left-[-6px] top-5 inline-block h-5 w-5 rotate-45 bg-[#f6f6f6]" />
                        <h4 className="text-[15px] font-bold leading-none text-[#111111]">
                          {review.name}
                          {review.country ? ` – ${review.country}` : ''}
                        </h4>
                        <p className="mt-2 text-[12px] text-[#999999]">
                          {review.date}
                          {review.verified_booking ? ' · Verified booking' : ''}
                        </p>

                        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-5">
                          {Object.entries(scores).map(([label, score]) => (
                            <div key={label}>
                              <div className="mb-1 text-[11px] text-[#777777]">{label}</div>
                              <Stars count={score} />
                            </div>
                          ))}
                        </div>

                        <p className="mt-5 text-[13px] leading-[1.8] text-[#666666]">
                          {review.comment}
                        </p>

                        {review.images?.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {review.images.map((src, index) => (
                              <a
                                key={src}
                                href={src}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block h-16 w-16 overflow-hidden rounded-lg border border-black/5"
                              >
                                <img
                                  src={src}
                                  alt={`Photo ${index + 1} from ${review.name}'s review`}
                                  className="h-full w-full object-cover"
                                />
                              </a>
                            ))}
                          </div>
                        )}

                        {review.vendor_response && (
                          <div className="mt-4 rounded-lg border-l-4 border-primary/40 bg-white px-4 py-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                              Response from the tour operator
                              {review.vendor_responded_at ? ` · ${review.vendor_responded_at}` : ''}
                            </p>
                            <p className="mt-1.5 text-[13px] leading-[1.7] text-[#555555]">
                              {review.vendor_response}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <ReviewsPagination currentPage={page} totalPages={totalPages} onPageChange={handlePageChange} />
        </>
      ) : (
        <p className="mb-8 text-[14px] text-[#999999]">
          No reviews yet. Be the first to share your experience after booking this tour.
        </p>
      )}

      <span className="my-5 block w-full border-b border-dashed" />

      {!eligibilityLoading && (
        <TourDetailsReviewComment
          tourId={tourId}
          canReview={canReview}
          canEditReview={canEditReview}
          hasReviewed={hasReviewed}
          isLoggedIn={isLoggedIn}
          myReview={myReview}
          reason={reviewReason}
          tourDate={reviewTourDate}
        />
      )}
    </div>
  );
}
