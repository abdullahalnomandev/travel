"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TourGallerySlide } from "@/lib/tours/tour-gallery-slides";
import { youtubeEmbedWithAutoplay } from "@/utils/youtubeEmbed";

type TourGalleryLightboxProps = {
  slides: TourGallerySlide[];
  initialIndex?: number;
  onClose: () => void;
  closeLabel: string;
  previousLabel: string;
  nextLabel: string;
  tourTitle: string;
};

export default function TourGalleryLightbox({
  slides,
  initialIndex = 0,
  onClose,
  closeLabel,
  previousLabel,
  nextLabel,
  tourTitle,
}: TourGalleryLightboxProps) {
  const [mounted, setMounted] = useState(false);
  const [index, setIndex] = useState(initialIndex);
  const length = slides.length;
  const slide = slides[index];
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
    setIndex(initialIndex);
  }, [initialIndex]);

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

  if (!slide || !mounted) return null;

  const isVideo = slide.type === "youtube";

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={tourTitle}
      onClick={onClose}
    >
      <div
        className="relative flex h-full max-h-[min(92vh,56rem)] w-full max-w-5xl flex-col"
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
          {hasMultiple ? (
            <button
              type="button"
              onClick={goPrev}
              aria-label={previousLabel}
              className="absolute left-0 top-1/2 z-20 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 sm:static sm:shrink-0"
            >
              <ChevronLeft className="size-6" aria-hidden />
            </button>
          ) : null}

          <div
            className={cn(
              "relative mx-auto flex w-full min-w-0 flex-1 items-center justify-center overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-white/10",
              isVideo ? "aspect-video max-h-[min(72vh,40rem)]" : "max-h-[min(72vh,40rem)]",
            )}
          >
            {isVideo ? (
              <iframe
                key={slide.embedUrl}
                src={youtubeEmbedWithAutoplay(slide.embedUrl)}
                title={`${tourTitle} — video`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="absolute inset-0 h-full w-full border-0"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={slide.src}
                alt=""
                className="max-h-[min(72vh,40rem)] w-full object-contain"
              />
            )}
          </div>

          {hasMultiple ? (
            <button
              type="button"
              onClick={goNext}
              aria-label={nextLabel}
              className="absolute right-0 top-1/2 z-20 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 sm:static sm:shrink-0"
            >
              <ChevronRight className="size-6" aria-hidden />
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
