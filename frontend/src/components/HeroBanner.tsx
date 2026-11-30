"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import HeroBookingBar from "@/components/HeroBookingBar";
import { HERO_BANNER_MEDIA, type HeroBannerMediaKind } from "@/lib/hero-banner-media";
import { cn } from "@/lib/utils";

const SLIDE_MS = 6000;
const VIDEO_SLIDE_MS = 12000;

type Banner = Dictionary["hero"]["banner"];

type ResolvedHeroSlide = {
  src: string;
  kind: HeroBannerMediaKind;
  titleLine1: string;
  titleAccent: string;
  subtitle: string;
  weatherCity: string;
};

const HERO_MEDIA_FILTER =
  "brightness-[0.92] contrast-[1.06] saturate-[0.94]";

function resolveSlides(banner: Banner): ResolvedHeroSlide[] {
  const copy = {
    titleLine1: banner.titleLine1,
    titleAccent: banner.titleAccent,
    subtitle: banner.subtitle,
    weatherCity: banner.weatherCity,
  };

  if (HERO_BANNER_MEDIA.length > 0) {
    return HERO_BANNER_MEDIA.map((item) => ({ ...item, ...copy }));
  }

  const fromDict = banner.slides;
  if (fromDict?.length) {
    return fromDict.map((slide, index) => ({
      src: slide.image,
      kind: "image" as const,
      titleLine1: index === 0 ? copy.titleLine1 : (slide.titleLine1 ?? copy.titleLine1),
      titleAccent: index === 0 ? copy.titleAccent : (slide.titleAccent ?? copy.titleAccent),
      subtitle: index === 0 ? copy.subtitle : (slide.subtitle ?? copy.subtitle),
      weatherCity: index === 0 ? copy.weatherCity : (slide.weatherCity ?? copy.weatherCity),
    }));
  }

  return [];
}

function slideDurationMs(kind: HeroBannerMediaKind): number {
  return kind === "video" ? VIDEO_SLIDE_MS : SLIDE_MS;
}

function HeroSlideBackground({
  slide,
  slideIndex,
  isActive,
  shouldLoad,
  motionOk,
}: {
  slide: ResolvedHeroSlide;
  slideIndex: number;
  isActive: boolean;
  shouldLoad: boolean;
  motionOk: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || slide.kind !== "video" || !shouldLoad) return;

    if (isActive) {
      video.currentTime = 0;
      void video.play().catch(() => {});
      return;
    }

    video.pause();
  }, [isActive, slide.kind, slide.src, shouldLoad]);

  if (slide.kind === "video") {
    return (
      <video
        ref={videoRef}
        src={shouldLoad ? slide.src : undefined}
        className={cn("absolute inset-0 h-full w-full object-cover object-center", HERO_MEDIA_FILTER)}
        muted
        loop
        playsInline
        preload={isActive ? "auto" : shouldLoad ? "metadata" : "none"}
        aria-hidden
      />
    );
  }

  if (!shouldLoad) {
    return <div className="absolute inset-0 bg-neutral-900" aria-hidden />;
  }

  const isLcpCandidate = slideIndex === 0 && isActive;

  return (
    <div
      className={cn(
        "absolute inset-0 overflow-hidden",
        isActive && motionOk ? "hero-slide-bg-active" : "scale-[1.06]",
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- hero backgrounds need native lazy loading */}
      <img
        src={slide.src}
        alt=""
        decoding="async"
        loading={isLcpCandidate ? "eager" : "lazy"}
        fetchPriority={isLcpCandidate ? "high" : "auto"}
        className={cn(
          "absolute inset-0 h-full w-full object-cover object-center will-change-transform",
          HERO_MEDIA_FILTER,
        )}
        draggable={false}
      />
    </div>
  );
}

function HeroSlideIndicators({
  slideCount,
  active,
  motionOk,
  activeDurationMs,
  onGoTo,
}: {
  slideCount: number;
  active: number;
  motionOk: boolean;
  activeDurationMs: number;
  onGoTo: (index: number) => void;
}) {
  return (
    <div
      className="hero-slide-dots relative z-10 flex justify-center gap-2.5"
      role="tablist"
      aria-label="Hero slides"
    >
      {Array.from({ length: slideCount }, (_, i) => {
        const isActive = i === active;
        return (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={`Slide ${i + 1} of ${slideCount}`}
            onClick={() => onGoTo(i)}
            className={cn(
              "hero-slide-dot focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/90 active:scale-95",
              isActive && "hero-slide-dot--active",
            )}
          >
            {isActive ? (
              <>
                <span className="absolute inset-0 rounded-full bg-white/10" aria-hidden />
                {motionOk ? (
                  <span
                    key={`progress-${active}-${activeDurationMs}`}
                    className="hero-slide-dot-progress absolute inset-y-0 left-0 w-full origin-left rounded-full bg-[var(--gold-300)]"
                    style={{ "--slide-duration": `${activeDurationMs}ms` } as CSSProperties}
                    aria-hidden
                  />
                ) : (
                  <span className="absolute inset-0 rounded-full bg-[var(--gold-300)]" aria-hidden />
                )}
              </>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export default function HeroBanner({
  dict,
  lang,
  initialTourLocations = [],
  initialTransferLocations = [],
}: {
  dict: Dictionary;
  lang: Locale;
  initialTourLocations?: string[];
  initialTransferLocations?: string[];
}) {
  const banner = dict.hero.banner;
  const slides = useMemo(() => resolveSlides(banner), [banner]);
  const [active, setActive] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const motionOk = !reduceMotion;

  useEffect(() => {
    setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (slides.length === 0) return;
    setActive((current) => Math.min(current, slides.length - 1));
  }, [slides.length]);

  const goTo = useCallback(
    (index: number) => {
      if (slides.length === 0) return;
      setActive((index + slides.length) % slides.length);
    },
    [slides.length],
  );

  const next = useCallback(() => goTo(active + 1), [active, goTo]);

  const activeSlide = slides[active];
  const activeDurationMs = activeSlide ? slideDurationMs(activeSlide.kind) : SLIDE_MS;

  const [loadedSlideIndices, setLoadedSlideIndices] = useState(() => new Set([0, slides.length > 1 ? 1 : 0]));

  useEffect(() => {
    if (slides.length === 0) return;
    setLoadedSlideIndices((prev) => {
      const next = new Set(prev);
      next.add(active);
      next.add((active + 1) % slides.length);
      return next;
    });
  }, [active, slides.length]);

  const shouldLoadSlide = useCallback(
    (index: number) => loadedSlideIndices.has(index),
    [loadedSlideIndices],
  );

  useEffect(() => {
    if (reduceMotion || slides.length <= 1 || !activeSlide) return;
    const id = window.setInterval(next, activeDurationMs);
    return () => window.clearInterval(id);
  }, [reduceMotion, next, slides.length, activeDurationMs, activeSlide]);

  const slideIndicators =
    slides.length > 1 ? (
      <HeroSlideIndicators
        slideCount={slides.length}
        active={active}
        motionOk={motionOk}
        activeDurationMs={activeDurationMs}
        onGoTo={goTo}
      />
    ) : undefined;

  if (!activeSlide) {
    return null;
  }

  return (
    <section className="relative min-h-svh overflow-hidden text-white">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {slides.map((s, i) => (
          <div
            key={`${s.kind}-${s.src}-${i}`}
            aria-hidden={i !== active}
            className={cn(
              "absolute inset-0 transition-opacity duration-[1200ms] ease-[cubic-bezier(0.33,1,0.68,1)]",
              i === active ? "z-[1] opacity-100" : "z-0 opacity-0",
            )}
          >
            <HeroSlideBackground
              slide={s}
              slideIndex={i}
              isActive={i === active}
              shouldLoad={shouldLoadSlide(i)}
              motionOk={motionOk}
            />
          </div>
        ))}

        <div
          className={cn(
            "absolute inset-0 bg-black/50",
            motionOk && "hero-gradient-breathe",
          )}
        />
        <div
          className={cn(
            "absolute inset-0 bg-linear-to-r from-black/60 via-black/30 to-black/50",
            motionOk && "hero-gradient-breathe-slow",
          )}
        />
        <div
          className={cn(
            "absolute inset-0 bg-[radial-gradient(ellipse_100%_90%_at_50%_38%,transparent_0%,rgb(0_0_0/0.58)_100%)]",
            motionOk && "hero-vignette-breathe",
          )}
        />
        <div className="absolute inset-x-0 top-0 h-36 bg-linear-to-b from-black/55 via-black/22 to-transparent" />
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 h-[min(68vh,720px)] bg-[linear-gradient(to_top,rgb(18_14_8/0.94)_0%,rgb(26_20_10/0.7)_32%,rgb(40_30_12/0.28)_55%,transparent_100%)]",
            motionOk && "hero-bottom-glow",
          )}
        />
      </div>

      <div className="relative mx-auto flex min-h-svh max-w-7xl flex-col px-5 pb-8 pt-28 sm:px-8 md:pt-32 lg:px-12">
        <div className="flex-1" aria-hidden />

        <div className="relative z-10 mt-auto w-full pb-6 sm:pb-10">
          <Suspense fallback={null}>
            <HeroBookingBar
              dict={dict}
              lang={lang}
              weatherCity={activeSlide.weatherCity}
              slideIndicators={slideIndicators}
              initialTourLocations={initialTourLocations}
              initialTransferLocations={initialTransferLocations}
            />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
