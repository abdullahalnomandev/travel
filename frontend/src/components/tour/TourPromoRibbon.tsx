"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { cn } from "@/lib/utils";
import type { PromotionalTag } from "@/lib/tours/promotional-tag";
import { HoverTooltip } from "@/components/common/hover-tooltip";

/** Space for top-right wishlist / media buttons on listing cards */
const CARD_ACTION_GUTTER = "3.75rem";

type TourPromoRibbonProps = {
  tag?: PromotionalTag | null;
  className?: string;
};

function usePromoLabelTruncated(textRef: RefObject<HTMLSpanElement | null>, text: string) {
  const [isTruncated, setIsTruncated] = useState(false);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el || !text) {
      setIsTruncated(false);
      return;
    }

    const measure = () => {
      setIsTruncated(el.scrollWidth > el.clientWidth + 1);
    };

    measure();
    requestAnimationFrame(measure);

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.parentElement) {
      observer.observe(el.parentElement);
    }
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [textRef, text]);

  return isTruncated;
}

export default function TourPromoRibbon({
  tag,
  className,
}: TourPromoRibbonProps) {
  const label = tag?.text?.trim() ?? "";
  const textRef = useRef<HTMLSpanElement>(null);
  const isTruncated = usePromoLabelTruncated(textRef, label);

  if (!label || !tag) return null;

  const wrapStyle = {
    ["--promo-ribbon-gutter" as string]: CARD_ACTION_GUTTER,
  } as CSSProperties;

  return (
    <HoverTooltip
      content={label}
      side="bottom"
      disabled={!isTruncated}
      className="pointer-events-auto absolute left-2 top-2 z-[20] block w-max max-w-[calc(100%-var(--promo-ribbon-gutter))] cursor-default"
      style={wrapStyle}
    >
      <span
        className={cn(
          "flex w-full min-w-0 max-w-full overflow-hidden rounded-full px-2 py-0.5 text-[11px] font-bold leading-none text-white shadow-md sm:px-2.5 sm:py-1 sm:text-xs",
          className,
        )}
        style={{ backgroundColor: tag.color }}
        aria-label={isTruncated ? label : undefined}
      >
        <span ref={textRef} className="block min-w-0 truncate">
          {label}
        </span>
      </span>
    </HoverTooltip>
  );
}
