"use client";

import { useEffect } from "react";
import { refreshAos } from "@/lib/aos";

/** Re-scan AOS when client-only content mounts or updates. */
export function useRefreshAos(deps: React.DependencyList) {
  useEffect(() => {
    refreshAos();
    const t = window.setTimeout(() => refreshAos(), 100);
    return () => window.clearTimeout(t);
  }, deps);
}
