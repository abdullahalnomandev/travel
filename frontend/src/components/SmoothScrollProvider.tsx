"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

const HEADER_SCROLL_OFFSET = 72;

export default function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.09,
      smoothWheel: true,
      allowNestedScroll: true,
      anchors: {
        offset: HEADER_SCROLL_OFFSET,
      },
    });

    return () => {
      lenis.destroy();
    };
  }, []);

  return children;
}
