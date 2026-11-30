"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { youtubeEmbedWithAutoplay } from "@/utils/youtubeEmbed";

type TourYoutubeModalProps = {
  embedUrls: string[];
  initialIndex?: number;
  onClose: () => void;
  closeLabel: string;
  previousVideoLabel: string;
  nextVideoLabel: string;
  tourTitle: string;
};

export default function TourYoutubeModal({
  embedUrls,
  initialIndex = 0,
  onClose,
  closeLabel,
  previousVideoLabel,
  nextVideoLabel,
  tourTitle,
}: TourYoutubeModalProps) {
  const [mounted, setMounted] = useState(false);
  const [index, setIndex] = useState(initialIndex);
  const length = embedUrls.length;
  const currentEmbed = embedUrls[index] ?? embedUrls[0];
  const hasMultiple = length > 1;

  const goNext = useCallback(() => {
    setIndex((i) => (i + 1) % length);
  }, [length]);

  const goPrev = useCallback(() => {
    setIndex((i) => (i - 1 + length) % length);
  }, [length]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (hasMultiple && e.key === "ArrowRight") goNext();
      if (hasMultiple && e.key === "ArrowLeft") goPrev();
    };

    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [onClose, goNext, goPrev, hasMultiple]);

  if (!currentEmbed || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={tourTitle}
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-4xl max-h-[min(90vh,56rem)] flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex shrink-0 items-center justify-between gap-3 px-1">
          {hasMultiple ? (
            <p className="text-sm font-medium text-white/90">
              {index + 1} / {length}
            </p>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="flex size-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="relative flex min-h-0 flex-1 items-center justify-center gap-2 sm:gap-3">
          {hasMultiple && (
            <button
              type="button"
              onClick={goPrev}
              aria-label={previousVideoLabel}
              className="hidden shrink-0 sm:flex size-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
            >
              <ChevronLeft className="size-6" aria-hidden />
            </button>
          )}

          <div className="relative aspect-video w-full min-w-0 overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-white/10">
            <iframe
              key={currentEmbed}
              src={youtubeEmbedWithAutoplay(currentEmbed)}
              title={`${tourTitle} — video ${index + 1}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="absolute inset-0 h-full w-full border-0"
            />
          </div>

          {hasMultiple && (
            <button
              type="button"
              onClick={goNext}
              aria-label={nextVideoLabel}
              className="hidden shrink-0 sm:flex size-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
            >
              <ChevronRight className="size-6" aria-hidden />
            </button>
          )}
        </div>

        {hasMultiple && (
          <div className="mt-3 flex justify-center gap-3 sm:hidden">
            <button
              type="button"
              onClick={goPrev}
              aria-label={previousVideoLabel}
              className="flex size-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white"
            >
              <ChevronLeft className="size-6" aria-hidden />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={nextVideoLabel}
              className="flex size-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white"
            >
              <ChevronRight className="size-6" aria-hidden />
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
