"use client";

import { useState } from "react";
import { IconLoader2, IconStar, IconX } from "@tabler/icons-react";
import { toast } from "react-toastify";
import type { Dictionary } from "@/lib/dictionaries";
import { useCreateTourReviewMutation } from "@/redux/fetures/tours/tourReviewsApi";
import { getApiErrorMessage } from "@/utils/apiError";

export default function WriteReviewModal({
  dict,
  tourId,
  tourTitle,
  onClose,
}: {
  dict: Dictionary;
  tourId: number;
  tourTitle: string;
  onClose: () => void;
}) {
  const t = dict.account.reviews.form;
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [createReview, { isLoading }] = useCreateTourReviewMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1) {
      toast.error(t.ratingRequired);
      return;
    }
    if (!comment.trim()) {
      toast.error(t.commentRequired);
      return;
    }

    try {
      await createReview({
        tourId,
        rating,
        comment: comment.trim(),
        scores: {
          Location: rating,
          Amenities: rating,
          Services: rating,
          Price: rating,
          Rooms: rating,
        },
      }).unwrap();
      toast.success(t.success);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, t.error));
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center px-4">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="fixed inset-0 cursor-pointer bg-zinc-900/40 backdrop-blur-sm"
      />
      <div className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 cursor-pointer rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          aria-label="Close"
        >
          <IconX className="h-5 w-5" />
        </button>

        <h2 className="pr-8 text-lg font-semibold text-zinc-900">{t.title}</h2>
        <p className="mt-1 text-sm text-zinc-500">{tourTitle}</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <p className="text-sm font-medium text-zinc-700">{t.ratingLabel}</p>
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  className="cursor-pointer rounded p-1 transition hover:scale-110"
                  aria-label={`${value} stars`}
                >
                  <IconStar
                    className={`h-8 w-8 ${value <= rating ? "fill-amber-400 text-amber-400" : "text-zinc-300"}`}
                    aria-hidden
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="review-comment" className="text-sm font-medium text-zinc-700">
              {t.commentLabel}
            </label>
            <textarea
              id="review-comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.commentPlaceholder}
              className="mt-2 w-full resize-none rounded-xl border border-zinc-200 px-3 py-2.5 text-sm text-zinc-900 outline-none ring-0 focus:border-zinc-400"
            />
          </div>

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="cursor-pointer rounded-full px-4 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-100 disabled:opacity-60"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-zinc-900 px-5 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              {isLoading ? <IconLoader2 className="h-4 w-4 animate-spin" /> : null}
              {t.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
