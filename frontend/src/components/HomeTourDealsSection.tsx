"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import type { TourListing } from "@/components/tour/tour-listings";
import { siteContentWideClassName } from "@/lib/site-layout";
import { TOUR_PANEL } from "@/components/tour/tour-layout";
import { fadeLeft, fadeRight } from "@/lib/aos";
import { cn } from "@/lib/utils";
import { type as ty } from "@/lib/typography";
import TourListingCard from "@/components/tour/TourListingCard";
import { tourDetailPath } from "@/lib/tours/tour-public-path";

const CARD_WIDTH = 300;
const CARD_GAP = 16;
const FEATURED_LIMIT = 10;
const DRAG_CLICK_THRESHOLD = 6;
const MOMENTUM_FRICTION = 0.965;
const MOMENTUM_MIN_VELOCITY = 0.012;
const MOMENTUM_VELOCITY_SCALE = 14;
const SCROLL_SMOOTH_MS = 680;
const AUTO_ADVANCE_MS = 4000;

export type HomeDealsSectionCopy = Dictionary["homeTourDeals"];

export default function HomeTourDealsSection({
  dict,
  lang,
  tours: toursProp,
  copy: copyOverride,
  viewAllPath = "/tour",
}: {
  dict: Dictionary;
  lang: Locale;
  tours: TourListing[];
  copy?: HomeDealsSectionCopy;
  viewAllPath?: string;
}) {
  const copy = copyOverride ?? dict.homeTourDeals;
  const tours = useMemo(
    () => toursProp.slice(0, FEATURED_LIMIT),
    [toursProp],
  );

  const loopEnabled = tours.length > 1;
  const loopedTours = useMemo(
    () =>
      loopEnabled
        ? [...tours, ...tours, ...tours]
        : tours,
    [tours, loopEnabled],
  );

  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activePage, setActivePage] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [leadTourIndex, setLeadTourIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const cardStep = CARD_WIDTH + CARD_GAP;

  const drag = useRef({
    active: false,
    dragging: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
    lastX: 0,
    lastT: 0,
    velocity: 0,
  });
  const blockClickRef = useRef(false);
  const momentumRafRef = useRef<number | null>(null);
  const dragScrollRafRef = useRef<number | null>(null);
  const dragScrollTargetRef = useRef<number | null>(null);
  const scrollSyncRafRef = useRef<number | null>(null);
  const dotNavLockRef = useRef(false);
  const dotNavTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollSuppressRef = useRef(false);
  const activePageRef = useRef(0);
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const pauseAutoAdvanceRef = useRef(false);
  const pageCountRef = useRef(1);

  const loopSetWidth = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || !loopEnabled) return el?.scrollWidth ?? 0;
    return el.scrollWidth / 3;
  }, [loopEnabled]);

  const recenterLoopIfNeeded = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || !loopEnabled) return;
    const setWidth = loopSetWidth();
    if (setWidth <= 0) return;

    let adjusted = false;
    if (el.scrollLeft < setWidth) {
      el.scrollLeft += setWidth;
      adjusted = true;
    } else if (el.scrollLeft >= 2 * setWidth) {
      el.scrollLeft -= setWidth;
      adjusted = true;
    } else {
      const max = Math.max(0, el.scrollWidth - el.clientWidth);
      if (max > 0 && el.scrollLeft >= max - 1) {
        el.scrollLeft -= setWidth;
        adjusted = true;
      }
    }

    if (adjusted) {
      scrollSuppressRef.current = true;
      requestAnimationFrame(() => {
        scrollSuppressRef.current = false;
      });
    }
  }, [loopEnabled, loopSetWidth]);

  const maxScrollLeft = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return 0;
    return Math.max(0, el.scrollWidth - el.clientWidth);
  }, []);

  const clampScroll = useCallback(
    (left: number) => {
      const max = maxScrollLeft();
      return Math.min(max, Math.max(0, left));
    },
    [maxScrollLeft],
  );

  const getScrollMetrics = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return { max: 0, pages: 1, clientWidth: 1, setStart: 0 };
    const clientWidth = Math.max(1, el.clientWidth);
    const setStart = loopEnabled ? loopSetWidth() : 0;
    const setSpan = loopEnabled ? setStart : el.scrollWidth;
    const maxInSet = Math.max(0, setSpan - clientWidth);
    if (maxInSet <= 0) return { max: 0, pages: 1, clientWidth, setStart };
    const pages = Math.max(1, Math.floor(maxInSet / clientWidth) + 1);
    return { max: maxInSet, pages, clientWidth, setStart };
  }, [loopEnabled, loopSetWidth]);

  const positionInLoopSet = useCallback(
    (scrollLeft: number) => {
      const { setStart, max } = getScrollMetrics();
      if (!loopEnabled) return scrollLeft;
      const setWidth = loopSetWidth();
      if (setWidth <= 0) return 0;
      const relative = scrollLeft - setStart;
      const normalized =
        ((relative % setWidth) + setWidth) % setWidth;
      return Math.min(max, Math.max(0, normalized));
    },
    [loopEnabled, getScrollMetrics, loopSetWidth],
  );

  const pageFromScroll = useCallback((): number => {
    const el = scrollerRef.current;
    if (!el) return 0;
    const { max, pages } = getScrollMetrics();
    if (pages <= 1 || max <= 0) return 0;
    const pos = positionInLoopSet(el.scrollLeft);
    if (pos <= 6) return 0;
    if (pos >= max - 6) return pages - 1;
    return Math.round((pos / max) * (pages - 1));
  }, [getScrollMetrics, positionInLoopSet]);

  const scrollLeftForPage = useCallback(
    (page: number) => {
      const { max, pages, setStart } = getScrollMetrics();
      if (pages <= 1 || max <= 0) return setStart;
      const safePage = Math.min(pages - 1, Math.max(0, page));
      const posInSet =
        safePage === 0
          ? 0
          : safePage === pages - 1
            ? max
            : (safePage / (pages - 1)) * max;
      return setStart + posInSet;
    },
    [getScrollMetrics],
  );

  const leadTourIndexFromScroll = useCallback((): number => {
    const el = scrollerRef.current;
    if (!el || tours.length === 0) return 0;
    const articles = el.querySelectorAll<HTMLElement>("article");
    if (articles.length === 0) return 0;

    const lead = el.scrollLeft + 20;
    let idx = 0;
    for (let i = 0; i < articles.length; i += 1) {
      if (articles[i].offsetLeft <= lead + 2) idx = i;
    }
    return tours.length > 0 ? idx % tours.length : 0;
  }, [tours.length]);

  const syncCarouselState = useCallback(() => {
    if (tours.length === 0 || dotNavLockRef.current) return;
    const { pages } = getScrollMetrics();
    setPageCount(pages);
    setActivePage(pageFromScroll());
    setLeadTourIndex(leadTourIndexFromScroll());
  }, [tours.length, getScrollMetrics, pageFromScroll, leadTourIndexFromScroll]);

  const updateActiveIndex = syncCarouselState;

  const handleScroll = useCallback(() => {
    if (dotNavLockRef.current || scrollSuppressRef.current) return;
    if (scrollSyncRafRef.current != null) {
      cancelAnimationFrame(scrollSyncRafRef.current);
    }
    scrollSyncRafRef.current = requestAnimationFrame(() => {
      scrollSyncRafRef.current = null;
      if (drag.current.dragging) {
        recenterLoopIfNeeded();
      }
      updateActiveIndex();
    });
  }, [updateActiveIndex, recenterLoopIfNeeded]);

  const jumpToMiddleSet = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || !loopEnabled) return;
    scrollSuppressRef.current = true;
    el.scrollLeft = loopSetWidth();
    requestAnimationFrame(() => {
      scrollSuppressRef.current = false;
      syncCarouselState();
    });
  }, [loopEnabled, loopSetWidth, syncCarouselState]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !loopEnabled) return;
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => jumpToMiddleSet());
    });
    return () => cancelAnimationFrame(id);
  }, [jumpToMiddleSet, loopEnabled, tours.length]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    el.addEventListener("scroll", handleScroll, { passive: true });
    const onScrollEnd = () => {
      recenterLoopIfNeeded();
      updateActiveIndex();
    };
    el.addEventListener("scrollend", onScrollEnd);
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        recenterLoopIfNeeded();
        updateActiveIndex();
      }, 120);
    });
    ro.observe(el);
    updateActiveIndex();
    return () => {
      el.removeEventListener("scroll", handleScroll);
      el.removeEventListener("scrollend", onScrollEnd);
      if (resizeTimer) clearTimeout(resizeTimer);
      ro.disconnect();
    };
  }, [handleScroll, updateActiveIndex, tours.length, recenterLoopIfNeeded, jumpToMiddleSet]);

  const cancelMomentum = useCallback(() => {
    if (momentumRafRef.current != null) {
      cancelAnimationFrame(momentumRafRef.current);
      momentumRafRef.current = null;
    }
  }, []);

  const cancelDragScrollRaf = useCallback(() => {
    if (dragScrollRafRef.current != null) {
      cancelAnimationFrame(dragScrollRafRef.current);
      dragScrollRafRef.current = null;
    }
    dragScrollTargetRef.current = null;
  }, []);

  const applyScrollLeft = useCallback(
    (left: number) => {
      const el = scrollerRef.current;
      if (!el) return;
      const max = maxScrollLeft();
      const target = loopEnabled
        ? Math.min(max, Math.max(0, left))
        : clampScroll(left);
      dragScrollTargetRef.current = target;
      el.scrollLeft = target;
      if (loopEnabled) recenterLoopIfNeeded();
    },
    [clampScroll, loopEnabled, maxScrollLeft, recenterLoopIfNeeded],
  );

  const scrollToPage = useCallback(
    (page: number) => {
      const el = scrollerRef.current;
      if (!el || tours.length === 0) return;
      cancelMomentum();
      cancelDragScrollRaf();

      const { pages } = getScrollMetrics();
      const safePage = Math.min(pages - 1, Math.max(0, page));
      const target = scrollLeftForPage(safePage);

      if (dotNavTimerRef.current) clearTimeout(dotNavTimerRef.current);
      dotNavLockRef.current = true;
      setPageCount(pages);
      setActivePage(safePage);

      el.scrollTo({ left: target, behavior: "smooth" });

      dotNavTimerRef.current = setTimeout(() => {
        el.scrollLeft = target;
        setActivePage(safePage);
        dotNavLockRef.current = false;
        dotNavTimerRef.current = null;
        syncCarouselState();
      }, SCROLL_SMOOTH_MS);
    },
    [
      tours.length,
      cancelMomentum,
      cancelDragScrollRaf,
      getScrollMetrics,
      scrollLeftForPage,
      syncCarouselState,
    ],
  );

  const snapToNearestPage = useCallback(
    (behavior: ScrollBehavior = "smooth") => {
      const el = scrollerRef.current;
      if (!el || tours.length === 0) return;
      const page = pageFromScroll();
      const target = scrollLeftForPage(page);
      el.scrollTo({ left: target, behavior });
      setActivePage(page);
    },
    [tours.length, pageFromScroll, scrollLeftForPage],
  );

  const runMomentum = useCallback(
    (initialVelocityPxPerMs: number) => {
      cancelMomentum();
      let velocity = initialVelocityPxPerMs * MOMENTUM_VELOCITY_SCALE;

      const step = () => {
        const el = scrollerRef.current;
        if (!el || drag.current.dragging) {
          momentumRafRef.current = null;
          return;
        }

        if (Math.abs(velocity) < MOMENTUM_MIN_VELOCITY) {
          momentumRafRef.current = null;
          recenterLoopIfNeeded();
          if (loopEnabled) {
            syncCarouselState();
          } else {
            snapToNearestPage("smooth");
          }
          return;
        }

        const max = maxScrollLeft();
        const raw = el.scrollLeft - velocity;
        const next = loopEnabled
          ? Math.min(max, Math.max(0, raw))
          : clampScroll(raw);
        if (next === el.scrollLeft) {
          velocity = 0;
        } else {
          el.scrollLeft = next;
          if (loopEnabled) recenterLoopIfNeeded();
        }
        velocity *= MOMENTUM_FRICTION;
        momentumRafRef.current = requestAnimationFrame(step);
      };

      momentumRafRef.current = requestAnimationFrame(step);
    },
    [cancelMomentum, clampScroll, maxScrollLeft, snapToNearestPage, recenterLoopIfNeeded, loopEnabled, syncCarouselState],
  );

  useEffect(() => {
    activePageRef.current = activePage;
  }, [activePage]);

  useEffect(() => {
    pageCountRef.current = pageCount;
  }, [pageCount]);

  const advanceCarouselPage = useCallback(() => {
    if (tours.length === 0) return;
    if (
      pauseAutoAdvanceRef.current ||
      dotNavLockRef.current ||
      drag.current.dragging
    ) {
      return;
    }
    const pages = pageCountRef.current;
    if (pages <= 1) return;
    const next = (activePageRef.current + 1) % pages;
    scrollToPage(next);
  }, [tours.length, scrollToPage]);

  const advanceCarouselPageRef = useRef(advanceCarouselPage);
  advanceCarouselPageRef.current = advanceCarouselPage;

  useEffect(() => {
    if (pageCount <= 1) {
      if (autoAdvanceTimerRef.current) {
        clearInterval(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      return;
    }

    autoAdvanceTimerRef.current = setInterval(() => {
      advanceCarouselPageRef.current();
    }, AUTO_ADVANCE_MS);

    return () => {
      if (autoAdvanceTimerRef.current) {
        clearInterval(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
    };
  }, [pageCount]);

  useEffect(
    () => () => {
      cancelMomentum();
      cancelDragScrollRaf();
      if (scrollSyncRafRef.current != null) {
        cancelAnimationFrame(scrollSyncRafRef.current);
      }
      if (dotNavTimerRef.current) clearTimeout(dotNavTimerRef.current);
      if (autoAdvanceTimerRef.current) {
        clearInterval(autoAdvanceTimerRef.current);
      }
    },
    [cancelMomentum, cancelDragScrollRaf],
  );

  useEffect(() => {
    const resetDragIfNeeded = (e: PointerEvent) => {
      const d = drag.current;
      if (!d.active || d.pointerId !== e.pointerId) return;
      if (d.dragging) return;
      d.active = false;
    };
    window.addEventListener("pointerup", resetDragIfNeeded);
    window.addEventListener("pointercancel", resetDragIfNeeded);
    return () => {
      window.removeEventListener("pointerup", resetDragIfNeeded);
      window.removeEventListener("pointercancel", resetDragIfNeeded);
    };
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;

    cancelMomentum();
    cancelDragScrollRaf();
    blockClickRef.current = false;
    const now = performance.now();
    drag.current = {
      active: true,
      dragging: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      lastX: e.clientX,
      lastT: now,
      velocity: 0,
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    const d = drag.current;
    if (!el || !d.active || e.pointerId !== d.pointerId) return;
    if (e.pointerType === "touch") return;

    const dx = e.clientX - d.startX;
    if (Math.abs(dx) <= DRAG_CLICK_THRESHOLD) return;

    if (!d.dragging) {
      d.dragging = true;
      blockClickRef.current = true;
      setIsDragging(true);
      el.setPointerCapture(e.pointerId);
    }

    const now = performance.now();
    const dt = now - d.lastT;
    if (dt > 0) {
      const instant = (e.clientX - d.lastX) / dt;
      d.velocity = d.velocity * 0.55 + instant * 0.45;
    }
    d.lastX = e.clientX;
    d.lastT = now;

    e.preventDefault();
    applyScrollLeft(d.startScrollLeft - (e.clientX - d.startX));
  };

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    const d = drag.current;
    if (!d.active || e.pointerId !== d.pointerId) return;
    if (e.pointerType === "touch") return;
    if (!el) {
      d.active = false;
      return;
    }

    cancelDragScrollRaf();
    const pending = dragScrollTargetRef.current;
    if (pending != null) {
      el.scrollLeft = pending;
      if (loopEnabled) recenterLoopIfNeeded();
    }

    if (d.dragging) {
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }

      const flick = d.velocity;
      d.active = false;
      d.dragging = false;
      setIsDragging(false);

      if (Math.abs(flick) > 0.06) {
        runMomentum(flick);
      } else if (loopEnabled) {
        recenterLoopIfNeeded();
        syncCarouselState();
      } else {
        snapToNearestPage("smooth");
      }
      updateActiveIndex();
    } else {
      d.active = false;
      d.dragging = false;
      setIsDragging(false);
    }

    if (blockClickRef.current) {
      window.setTimeout(() => {
        blockClickRef.current = false;
      }, 100);
    }
  };

  const onCardClickCapture = (e: React.MouseEvent) => {
    if (blockClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  if (tours.length === 0) return null;

  return (
    <section className="relative z-0 bg-[#ececec] py-10 md:py-14">
      <div className={siteContentWideClassName}>
        <div
          className={cn(
            TOUR_PANEL,
            "relative overflow-hidden px-5 py-8 sm:px-7 sm:py-9 lg:px-9 lg:py-10",
          )}
        >
          <div className="relative grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
            <div className="lg:max-w-xs" {...fadeRight(0, 600)}>
              <p className={ty.eyebrowCaps}>{copy.eyebrow}</p>
              <h2 className={cn(ty.sectionTitle, "mt-2 text-[var(--ink)]")}>{copy.title}</h2>
              <p className={cn(ty.bodySm, "mt-3 text-zinc-600")}>{copy.description}</p>
              <Link
                href={localeHref(lang, viewAllPath)}
                className="btn-interactive mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:brightness-110"
              >
                {copy.viewAll}
                <ArrowRight className="size-3.5 text-white" aria-hidden />
              </Link>
            </div>

            <div className="min-w-0" {...fadeLeft(60, 650)}>
              <div
                onMouseEnter={() => {
                  pauseAutoAdvanceRef.current = true;
                }}
                onMouseLeave={() => {
                  pauseAutoAdvanceRef.current = false;
                }}
              >
                <p className="mb-3 text-[11px] font-medium uppercase tracking-widest text-zinc-400">
                  {copy.dragToBrowse ?? "Drag to browse"}
                </p>
                <div className="relative">
                  <div
                    ref={scrollerRef}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={finishDrag}
                    onPointerCancel={finishDrag}
                    className={cn(
                      "flex items-stretch gap-4 overflow-x-auto overscroll-x-contain pb-1",
                      "[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                      "[touch-action:pan-x] [-webkit-overflow-scrolling:touch]",
                      isDragging
                        ? "cursor-grabbing scroll-auto snap-none"
                        : "cursor-grab snap-x snap-proximity motion-safe:scroll-smooth",
                    )}
                    aria-label={copy.carouselLabel}
                  >
                    {loopedTours.map((tour, index) => (
                    <div
                      key={`${tour.id}-${index}`}
                      className={cn(
                        "flex w-[300px] shrink-0 snap-start select-none flex-col self-stretch",
                        index % tours.length === leadTourIndex &&
                          "rounded-2xl ring-1 ring-[var(--gold-600)]/35",
                      )}
                      onClickCapture={onCardClickCapture}
                    >
                      <TourListingCard
                        tour={tour}
                        dict={dict}
                        lang={lang}
                        linkHref={localeHref(lang, tourDetailPath(tour))}
                        hideOverlayActions
                        ctaVariant="carousel"
                        className="h-full"
                        imageSizes="300px"
                      />
                    </div>
                  ))}
                  </div>

                  {/* Edge fade — disabled per design request
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-white to-transparent sm:w-10"
                  aria-hidden
                />
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-white to-transparent sm:w-10"
                  aria-hidden
                />
                */}
                </div>

                {pageCount > 1 ? (
                  <div className="relative z-10 mt-5 flex max-w-full flex-wrap justify-center gap-2 px-1">
                    {Array.from({ length: pageCount }, (_, i) => (
                      <button
                        key={`page-${i}`}
                        type="button"
                        aria-label={`${copy.carouselLabel} page ${i + 1} of ${pageCount}`}
                        aria-current={i === activePage ? "true" : undefined}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          scrollToPage(i);
                        }}
                        className={cn(
                          "h-2 min-w-[8px] shrink-0 cursor-pointer rounded-full transition-all duration-300",
                          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold-600)]",
                          i === activePage
                            ? "w-7 bg-[var(--gold-600)]"
                            : "w-2 bg-zinc-300 hover:bg-zinc-500",
                        )}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
