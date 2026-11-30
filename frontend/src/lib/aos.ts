let aosModule: typeof import("aos").default | null = null;

export function getAos() {
  return aosModule;
}

export function setAosInstance(instance: typeof import("aos").default | null) {
  aosModule = instance;
}

/** Re-run AOS after dynamic content (e.g. hero slide) mounts. */
export function refreshAos() {
  if (typeof window === "undefined") return;
  requestAnimationFrame(() => {
    aosModule?.refresh();
  });
}

export type AosAttrs = {
  "data-aos"?: string;
  "data-aos-delay"?: number;
  "data-aos-duration"?: number;
  "data-aos-once"?: "true" | "false";
  "data-aos-easing"?: string;
};

export function aos(
  enabled: boolean,
  animation: string,
  delay = 0,
  opts?: { once?: boolean; duration?: number; easing?: string },
): AosAttrs {
  if (!enabled) return {};
  return {
    "data-aos": animation,
    "data-aos-delay": delay,
    ...(opts?.duration != null ? { "data-aos-duration": opts.duration } : {}),
    ...(opts?.easing ? { "data-aos-easing": opts.easing } : {}),
    ...(opts?.once === false ? { "data-aos-once": "false" } : {}),
  };
}

export function fadeUp(delay = 0, duration = 650) {
  return aos(true, "fade-up", delay, { duration });
}

export function fadeLeft(delay = 0, duration = 750) {
  return aos(true, "fade-left", delay, { duration });
}

export function fadeRight(delay = 0, duration = 750) {
  return aos(true, "fade-right", delay, { duration });
}

export function fadeStagger(index: number, base = 100, step = 65, cap = 11) {
  return fadeUp(base + Math.min(index, cap) * step);
}

export function zoomIn(delay = 0, duration = 720) {
  return aos(true, "zoom-in", delay, { duration });
}
