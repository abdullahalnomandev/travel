"use client";

import {
  useState,
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

type HoverTooltipProps = {
  content: string;
  children: ReactNode;
  side?: "top" | "bottom";
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
};

function showFromTarget(
  target: HTMLElement,
  side: "top" | "bottom",
  setCoords: (c: { x: number; y: number; placement: "top" | "bottom" }) => void,
) {
  const rect = target.getBoundingClientRect();
  setCoords({
    x: rect.left + rect.width / 2,
    y: side === "bottom" ? rect.bottom + 8 : rect.top - 8,
    placement: side,
  });
}

/** Portal tooltip for public UI (avoids card overflow clipping). */
export function HoverTooltip({
  content,
  children,
  side = "bottom",
  className,
  style,
  disabled = false,
}: HoverTooltipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({ x: 0, y: 0, placement: side });
  const text = content.trim();

  const reveal = (event: MouseEvent<HTMLSpanElement> | FocusEvent<HTMLSpanElement>) => {
    if (disabled || !text) return;
    showFromTarget(event.currentTarget, side, setCoords);
    setVisible(true);
  };

  const hide = () => setVisible(false);

  return (
    <span
      className={cn("inline-flex max-w-full", className)}
      style={style}
      onMouseEnter={reveal}
      onMouseLeave={hide}
      onFocus={reveal}
      onBlur={hide}
    >
      {children}
      {visible &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="tooltip"
            className={cn(
              "pointer-events-none fixed z-[300] max-w-[min(18rem,calc(100vw-1.5rem))] rounded-lg bg-gray-900 px-2.5 py-1.5 text-[11px] font-medium leading-snug text-white shadow-lg",
              coords.placement === "bottom"
                ? "-translate-x-1/2"
                : "-translate-x-1/2 -translate-y-full",
            )}
            style={{
              left: coords.x,
              top: coords.y,
            }}
          >
            {text}
          </div>,
          document.body,
        )}
    </span>
  );
}
