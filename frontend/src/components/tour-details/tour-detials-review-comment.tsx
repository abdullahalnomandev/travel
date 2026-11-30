'use client';

import { IconArrowNarrowRight, IconPlus, IconX } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import {
  useCreateTourReviewMutation,
  useUpdateTourReviewMutation,
} from '@/redux/fetures/tours/tourReviewsApi';
import { getApiErrorMessage } from '@/utils/apiError';

const ratingItems = ['Location', 'Amenities', 'Services', 'Price', 'Rooms'];
const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

function ReviewImagePicker({ images, onChange }) {
  const inputRef = useRef(null);
  const [error, setError] = useState('');

  const addFiles = (files) => {
    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) return;

    const selected = Array.from(files).slice(0, remaining);

    selected.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        setError('Only image files are supported.');
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setError('Each photo must be smaller than 4 MB.');
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        setError('');
        onChange((prev) => (prev.length >= MAX_IMAGES ? prev : [...prev, reader.result]));
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAt = (index) => {
    onChange((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="mb-5">
      <p className="mb-2 text-[14px] font-medium text-[#555555]">Photos (optional)</p>
      <div className="flex flex-wrap gap-3">
        {images.map((src, index) => (
          <div key={index} className="relative h-20 w-20 overflow-hidden rounded-xl border border-[#eeeeee]">
            <img src={src} alt={`Upload ${index + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => removeAt(index)}
              aria-label="Remove photo"
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black"
            >
              <IconX size={12} />
            </button>
          </div>
        ))}

        {images.length < MAX_IMAGES && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#d5d5d5] text-[#8a8a8a] transition hover:border-primary hover:text-primary"
          >
            <IconPlus size={18} />
            <span className="text-[10px]">Add photo</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) addFiles(e.target.files);
          e.target.value = '';
        }}
      />
      {error && <p className="mt-2 text-[12px] text-red-500">{error}</p>}
    </div>
  );
}

const defaultRatings = {
  Location: 0,
  Amenities: 0,
  Services: 0,
  Price: 0,
  Rooms: 0,
};

function buildRatingsFromReview(scores = {}) {
  return {
    Location: scores.Location ?? 0,
    Amenities: scores.Amenities ?? 0,
    Services: scores.Services ?? 0,
    Price: scores.Price ?? 0,
    Rooms: scores.Rooms ?? 0,
  };
}

export default function TourDetailsReviewComment({
  tourId,
  canReview,
  canEditReview,
  hasReviewed,
  isLoggedIn,
  myReview,
  reason,
  tourDate,
}) {
  const isEditing = canEditReview && !!myReview;
  const [createReview, { isLoading: isCreating }] = useCreateTourReviewMutation();
  const [updateReview, { isLoading: isUpdating }] = useUpdateTourReviewMutation();
  const isLoading = isCreating || isUpdating;

  const [rating, setRating] = useState(0);
  const [ratings, setRatings] = useState(defaultRatings);
  const [comment, setComment] = useState('');
  const [country, setCountry] = useState('');
  const [images, setImages] = useState([]);

  useEffect(() => {
    if (!myReview) return;

    setRating(myReview.rating ?? 0);
    setRatings(buildRatingsFromReview(myReview.scores));
    setComment(myReview.comment ?? '');
    setCountry(myReview.country ?? '');
    setImages(myReview.images ?? []);
  }, [myReview]);

  const handleRating = (item, value) => {
    setRatings((prev) => ({
      ...prev,
      [item]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const subScores = Object.values(ratings).filter(Boolean);
    const overallRating = rating || (subScores.length
      ? Math.round(subScores.reduce((sum, value) => sum + value, 0) / subScores.length)
      : 0);

    if (!overallRating) {
      toast.error('Please select a rating.');
      return;
    }

    if (!comment.trim() || comment.trim().length < 10) {
      toast.error('Please write at least 10 characters in your review.');
      return;
    }

    const hasSubRatings = Object.values(ratings).some(Boolean);
    const scores = hasSubRatings
      ? Object.fromEntries(
        Object.entries(ratings).filter(([, value]) => value > 0)
      )
      : null;

    const payload = {
      tourId,
      rating: overallRating,
      comment: comment.trim(),
      country: country.trim() || null,
      scores,
      images,
    };

    try {
      if (isEditing) {
        await updateReview(payload).unwrap();
        toast.success('Your review has been updated.');
      } else {
        await createReview(payload).unwrap();
        toast.success('Thank you! Your review has been published.');
        setRating(0);
        setRatings(defaultRatings);
        setComment('');
        setCountry('');
        setImages([]);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, isEditing ? 'Unable to update your review.' : 'Unable to submit your review.'));
    }
  };

  if (!canReview && !canEditReview) {
    if (hasReviewed) {
      return (
        <p className="text-[14px] text-[#777777]">
          You have already reviewed this tour. Thank you for sharing your experience.
        </p>
      );
    }

    if (!isLoggedIn) {
      return null;
    }

    if (reason === 'tour_not_completed') {
      return (
        <p className="text-[14px] text-[#777777]">
          You&apos;ll be able to review this tour after it takes place
          {tourDate ? ` on ${new Date(tourDate).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}` : ''}.
        </p>
      );
    }

    return (
      <p className="text-[14px] text-[#777777]">
        Reviews are available after you purchase and complete this tour.
      </p>
    );
  }

  return (
    <div className="max-w-[840px]">
      <h2 className="mb-2 text-[32px] font-bold leading-tight text-[#111111]">
        {isEditing ? 'Edit your review' : 'Leave a review'}
      </h2>

      <p className="mb-5 text-[16px] font-midum leading-[1.7] text-[#6f6f6f]">
        {isEditing
          ? 'Update your rating and feedback. Only you can change your review.'
          : 'Share your experience with other travelers. Your review will appear after submission.'}
      </p>

      <form onSubmit={handleSubmit}>
        <div className="mb-5">
          <p className="mb-2 text-[14px] font-medium text-[#555555]">Overall rating *</p>
          <div className="flex items-center gap-[3px]">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className={`text-[20px] leading-none transition ${star <= rating ? 'text-[#ECBE1D]' : 'text-[#d5d5d5] hover:text-[#ECBE1D]'}`}
                aria-label={`Overall rating ${star}`}
              >
                ★
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3 md:grid-cols-5">
          {ratingItems.map((item) => (
            <div key={item}>
              <p className="mb-1 text-[14px] font-medium text-[#555555]">{item}</p>
              <div className="flex items-center gap-[3px]">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => handleRating(item, star)}
                    className={`text-[13px] leading-none transition ${star <= ratings[item] ? 'text-[#ECBE1D]' : 'text-[#d5d5d5] hover:text-[#ECBE1D]'}`}
                    aria-label={`${item} rating ${star}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mb-5">
          <input
            type="text"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="Country (optional)"
            className="h-[48px] w-full rounded-full border border-[#eeeeee] bg-white px-6 text-[13px] text-[#111111] outline-none transition placeholder:text-[#8a8a8a] focus:border-[#ECBE1D]"
          />
        </div>

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Write your review *"
          rows={7}
          required
          className="mb-4 w-full resize-none rounded-[22px] border border-[#eeeeee] bg-white px-6 py-5 text-[13px] text-[#111111] outline-none transition placeholder:text-[#8a8a8a] focus:border-[#ECBE1D]"
        />

        <ReviewImagePicker images={images} onChange={setImages} />

        <button
          type="submit"
          disabled={isLoading}
          className="group flex h-[48px] items-center justify-center overflow-hidden rounded-full button-gradient px-7 text-[13px] font-semibold text-white transition-all duration-300 hover:bg-black/90 disabled:opacity-70"
        >
          <span className="relative mr-2 h-5 w-5 overflow-hidden">
            <IconArrowNarrowRight
              size={20}
              stroke={2}
              className="absolute left-0 top-0 transition-all duration-300 ease-out group-hover:translate-x-6 group-hover:opacity-0"
            />
          </span>
          <span className="transition-all duration-300 ease-out group-hover:-translate-x-1">
            {isLoading ? (isEditing ? 'Saving...' : 'Submitting...') : (isEditing ? 'Save changes' : 'Post review')}
          </span>
          <span className="relative ml-2 h-5 w-5 overflow-hidden">
            <IconArrowNarrowRight
              size={20}
              stroke={2}
              className="absolute right-0 top-0 translate-x-6 opacity-0 transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:opacity-100"
            />
          </span>
        </button>
      </form>
    </div>
  );
}
