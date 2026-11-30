/** Shared “Enjoy your journey” loop timing (step 2 map + step 3 illustration). */

export const HIW_JOURNEY_FADE_IN_MS = 900;
export const HIW_JOURNEY_TRAVEL_MS = 9500;
export const HIW_JOURNEY_CYCLE_MS = 13_000;
export const HIW_JOURNEY_FADE_OUT_MS = 500;

export const hiwEaseInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
export const hiwClamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function hiwLoopFade(elapsed: number): number {
  if (elapsed < HIW_JOURNEY_FADE_IN_MS) return elapsed / HIW_JOURNEY_FADE_IN_MS;
  if (elapsed > HIW_JOURNEY_CYCLE_MS - HIW_JOURNEY_FADE_OUT_MS) {
    return (HIW_JOURNEY_CYCLE_MS - elapsed) / HIW_JOURNEY_FADE_OUT_MS;
  }
  return 1;
}

/** 0–1 travel phase (linear), before ease — same formula as step 3. */
export function hiwTravelT(elapsed: number): number {
  return hiwClamp01((elapsed - HIW_JOURNEY_FADE_IN_MS) / HIW_JOURNEY_TRAVEL_MS);
}

/** 0–1 distance along path (eased) — same as step 3 `p`. */
export function hiwPathProgress(elapsed: number): number {
  return hiwEaseInOutSine(hiwTravelT(elapsed));
}

export type LatLng = { lat: number; lng: number };

export type PathLengthSampler = {
  path: LatLng[];
  cumulativeM: number[];
  totalM: number;
};

export function buildPathLengthSampler(
  path: LatLng[],
  distanceBetween: (a: LatLng, b: LatLng) => number
): PathLengthSampler | null {
  if (path.length < 2) return null;
  const cumulativeM = [0];
  for (let i = 1; i < path.length; i++) {
    cumulativeM.push(cumulativeM[i - 1] + distanceBetween(path[i - 1], path[i]));
  }
  const totalM = cumulativeM[cumulativeM.length - 1];
  if (totalM <= 0) return null;
  return { path, cumulativeM, totalM };
}

/** Position at eased progress `p` (0–1), by arc length — mirrors SVG getPointAtLength. */
/** Position at arc length `targetM` along the path. */
export function pointAtMeters(sampler: PathLengthSampler, targetM: number): { pos: LatLng; atM: number } {
  const p = sampler.totalM > 0 ? hiwClamp01(targetM / sampler.totalM) : 0;
  return pointAtPathRatio(sampler, p);
}

export function pointAtPathRatio(sampler: PathLengthSampler, p: number): { pos: LatLng; atM: number } {
  const atM = hiwClamp01(p) * sampler.totalM;
  const { path, cumulativeM } = sampler;
  let i = 1;
  while (i < cumulativeM.length && cumulativeM[i] < atM) i++;
  const i0 = Math.max(0, i - 1);
  const segStart = cumulativeM[i0];
  const segEnd = cumulativeM[Math.min(i, cumulativeM.length - 1)];
  const segLen = segEnd - segStart;
  const local = segLen > 0 ? (atM - segStart) / segLen : 0;
  const a = path[i0];
  const b = path[Math.min(i0 + 1, path.length - 1)];
  return {
    atM,
    pos: {
      lat: a.lat + (b.lat - a.lat) * local,
      lng: a.lng + (b.lng - a.lng) * local,
    },
  };
}

/** Sub-path from start through distance `atM` (for trail stroke). */
export function pathPrefixToM(sampler: PathLengthSampler, atM: number): LatLng[] {
  const target = Math.max(0, Math.min(atM, sampler.totalM));
  const { path, cumulativeM } = sampler;
  const out: LatLng[] = [path[0]];
  for (let i = 1; i < path.length; i++) {
    if (cumulativeM[i] <= target) {
      out.push(path[i]);
    } else {
      const segStart = cumulativeM[i - 1];
      const segLen = cumulativeM[i] - segStart;
      const local = segLen > 0 ? (target - segStart) / segLen : 0;
      const a = path[i - 1];
      const b = path[i];
      out.push({
        lat: a.lat + (b.lat - a.lat) * local,
        lng: a.lng + (b.lng - a.lng) * local,
      });
      break;
    }
  }
  return out.length >= 2 ? out : [path[0], path[Math.min(1, path.length - 1)]];
}
