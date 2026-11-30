"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import TourGalleryLightbox from "./TourGalleryLightbox";
import type { TourGallerySlide } from "@/lib/tours/tour-gallery-slides";

type TourDetailGalleryProps = {
  images?: string[];
  slides?: TourGallerySlide[];
  tourTitle: string;
  previousLabel: string;
  nextLabel: string;
  youtubeEmbedUrls?: string[];
  playVideoLabel: string;
  playVideoHint: string;
  closeVideoLabel: string;
  previousVideoLabel: string;
  nextVideoLabel: string;
};

const GAP_PX = 12;
const SLIDE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const DRAG_THRESHOLD_PX = 6;

type DragState = {
  active: boolean;
  moved: boolean;
  captured: boolean;
  pointerId: number;
  startX: number;
  startOffset: number;
  startTime: number;
};

export default function TourDetailGallery({
  images = [],
  slides,
  tourTitle,
  previousLabel,
  nextLabel,
  youtubeEmbedUrls = [],
  playVideoLabel,
  closeVideoLabel,
  previousVideoLabel,
  nextVideoLabel,
}: TourDetailGalleryProps) {
  const mediaSlides: TourGallerySlide[] =
    slides && slides.length > 0
      ? slides
      : images.map((src) => ({ type: "image" as const, src }));

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxSlides, setLightboxSlides] = useState<TourGallerySlide[]>([]);
  const [index, setIndex] = useState(0);
  const [trackOffset, setTrackOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const count = mediaSlides.length;

  const offsetForIndex = useCallback((i: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const slide = track.children[i] as HTMLElement | undefined;
    if (!slide) return 0;
    return -slide.offsetLeft;
  }, []);

  const findClosestIndex = useCallback(
    (offset: number) => {
      const track = trackRef.current;
      if (!track || count === 0) return 0;

      let best = 0;
      let bestDist = Infinity;

      for (let i = 0; i < track.children.length; i++) {
        const slide = track.children[i] as HTMLElement;
        const slideLeft = slide.offsetLeft + offset;
        const dist = Math.abs(slideLeft);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
      return best;
    },
    [count],
  );

  const goTo = useCallback(
    (next: number) => {
      if (count <= 1) return;
      setIndex((next + count) % count);
    },
    [count],
  );

  const goPrev = useCallback(() => goTo(index - 1), [goTo, index]);
  const goNext = useCallback(() => goTo(index + 1), [goTo, index]);

  const centerActiveSlide = useCallback(() => {
    setTrackOffset(offsetForIndex(index));
  }, [index, offsetForIndex]);

  const openLightboxAt = useCallback(
    (slideIndex: number) => {
      if (!Number.isFinite(slideIndex) || slideIndex < 0 || slideIndex >= count) return;
      const clicked = mediaSlides[slideIndex];
      if (!clicked) return;

      const sameKind = (slide: TourGallerySlide) => slide.type === clicked.type;
      const filtered = mediaSlides.filter(sameKind);
      const list = filtered.length > 0 ? filtered : mediaSlides;

      const indexInList = list.findIndex((slide) => {
        if (slide.type !== clicked.type) return false;
        if (slide.type === "image" && clicked.type === "image") {
          return slide.src === clicked.src;
        }
        if (slide.type === "youtube" && clicked.type === "youtube") {
          return slide.embedUrl === clicked.embedUrl;
        }
        return false;
      });

      setLightboxSlides(list);
      setLightboxIndex(indexInList >= 0 ? indexInList : 0);
      setLightboxOpen(true);
    },
    [count, mediaSlides],
  );

  useLayoutEffect(() => {
    if (!isDragging) centerActiveSlide();
  }, [centerActiveSlide, count, isDragging]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const observer = new ResizeObserver(() => {
      if (!dragRef.current?.active) centerActiveSlide();
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [centerActiveSlide]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (lightboxOpen) return;
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goPrev, goNext, lightboxOpen]);

  const onViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (lightboxOpen) return;

    dragRef.current = {
      active: true,
      moved: false,
      captured: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startOffset: trackOffset,
      startTime: performance.now(),
    };
  };

  const onViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag?.active || e.pointerId !== drag.pointerId) return;

    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) <= DRAG_THRESHOLD_PX) return;

    drag.moved = true;
    if (!drag.captured) {
      drag.captured = true;
      viewportRef.current?.setPointerCapture(e.pointerId);
      setIsDragging(true);
    }

    setTrackOffset(drag.startOffset + dx);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag?.active || e.pointerId !== drag.pointerId) return;

    const viewport = viewportRef.current;
    if (drag.captured) {
      viewport?.releasePointerCapture(e.pointerId);
    }

    if (drag.moved) {
      suppressClickRef.current = true;
      const dx = e.clientX - drag.startX;
      const finalOffset = drag.startOffset + dx;
      const dt = Math.max(e.timeStamp - drag.startTime, 1);
      const velocity = dx / dt;

      let nextIndex = findClosestIndex(finalOffset);
      if (Math.abs(velocity) > 0.25) {
        nextIndex = velocity < 0 ? index + 1 : index - 1;
        nextIndex = (nextIndex + count) % count;
      } else if (Math.abs(dx) > 48) {
        nextIndex = dx < 0 ? index + 1 : index - 1;
        nextIndex = (nextIndex + count) % count;
      }

      setIndex(nextIndex);
    } else {
      const fromTarget = (e.target as HTMLElement | null)?.closest?.("[data-slide-index]");
      const slideIndex = fromTarget
        ? Number.parseInt(fromTarget.getAttribute("data-slide-index") ?? "", 10)
        : index;
      if (Number.isFinite(slideIndex)) {
        openLightboxAt(slideIndex);
      }
    }

    dragRef.current = null;
    setIsDragging(false);
  };

  const onSlideClick = (i: number) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    openLightboxAt(i);
  };

  if (count === 0) return null;

  const dragIndex = isDragging ? findClosestIndex(trackOffset) : index;

  return (
    <section
      className="relative mt-6 w-full min-w-0 max-w-full overflow-x-clip"
      aria-label={tourTitle}
      aria-roledescription="carousel"
    >
      <div
        ref={viewportRef}
        className={cn(
          "relative w-full max-w-full overflow-hidden touch-pan-y select-none",
          count > 1 && "cursor-grab active:cursor-grabbing",
        )}
        onPointerDown={onViewportPointerDown}
        onPointerMove={onViewportPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        <div
          ref={trackRef}
          className={cn(
            "flex",
            !isDragging &&
              "motion-safe:transition-transform motion-safe:duration-500 motion-reduce:transition-none",
          )}
          style={{
            gap: GAP_PX,
            transform: `translate3d(${trackOffset}px, 0, 0)`,
            transitionTimingFunction: SLIDE_EASE,
          }}
        >
          {mediaSlides.map((slide, i) => {
            const active = i === dragIndex;
            const src = slide.type === "image" ? slide.src : slide.thumbnailUrl;
            const isVideo = slide.type === "youtube";
            return (
              <button
                key={`slide-${i}-${src}`}
                type="button"
                data-slide-index={i}
                onClick={() => onSlideClick(i)}
                aria-label={
                  isVideo
                    ? `${tourTitle} — ${playVideoLabel}`
                    : `${tourTitle} — photo ${i + 1} of ${count}`
                }
                aria-current={i === index ? "true" : undefined}
                className={cn(
                  "relative aspect-[16/10] w-full min-w-full shrink-0 overflow-hidden rounded-2xl bg-zinc-200 sm:min-w-0 sm:w-[46%] sm:max-w-[520px]",
                  !isDragging &&
                    "motion-safe:transition-[transform,opacity,box-shadow] motion-safe:duration-500 motion-reduce:transition-none",
                  active
                    ? "z-10 scale-100 opacity-100 shadow-md ring-1 ring-black/5"
                    : "scale-[0.97] opacity-80 hover:opacity-95",
                )}
              >
                <Image
                  src={src || "/images/placeholder-tour.jpg"}
                  alt=""
                  fill
                  draggable={false}
                  className="pointer-events-none object-cover"
                  sizes="(max-width: 640px) 78vw, 46vw"
                  priority={i === 0}
                />
                {isVideo ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                    <span className="flex size-12 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-lg sm:size-14">
                      <Play className="size-5 fill-white sm:size-6" />
                    </span>
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {count > 1 && !lightboxOpen && (
          <>
            <button
              type="button"
              aria-label={previousLabel}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={goPrev}
              className="absolute left-3 top-1/2 z-20 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-zinc-200/80 bg-white text-zinc-800 shadow-md transition hover:bg-zinc-50 hover:shadow-lg sm:left-4"
            >
              <ChevronLeft className="size-5" strokeWidth={2} aria-hidden />
            </button>
            <button
              type="button"
              aria-label={nextLabel}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={goNext}
              className="absolute right-3 top-1/2 z-20 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-zinc-200/80 bg-white text-zinc-800 shadow-md transition hover:bg-zinc-50 hover:shadow-lg sm:right-4"
            >
              <ChevronRight className="size-5" strokeWidth={2} aria-hidden />
            </button>
          </>
        )}
      </div>

      {lightboxOpen && lightboxSlides.length > 0 ? (
        <TourGalleryLightbox
          key={`${lightboxIndex}-${lightboxSlides.length}-${lightboxSlides[0]?.type ?? "x"}`}
          slides={lightboxSlides}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxOpen(false)}
          closeLabel={closeVideoLabel}
          previousLabel={previousVideoLabel}
          nextLabel={nextVideoLabel}
          tourTitle={tourTitle}
        />
      ) : null}
    </section>
  );
}
