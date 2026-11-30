"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import {
  resolveHowItWorksMeetingPoints,
  type HowItWorksMeetingPoint,
} from "@/lib/how-it-works-meeting-points";
import {
  COMPACT_MAP_OPTIONS,
  GOOGLE_MAPS_API_KEY,
  loadGoogleMaps,
  meetingStopIcon,
} from "@/lib/google-maps-client";
import {
  buildPathLengthSampler,
  hiwLoopFade,
  HIW_JOURNEY_CYCLE_MS,
  hiwPathProgress,
  pathPrefixToM,
  pointAtMeters,
  pointAtPathRatio,
  type PathLengthSampler,
} from "@/lib/how-it-works-journey-motion";

/** Short tangent sample — matches step 3 (few path units) so the car hugs bends. */
const VEHICLE_LOOK_AHEAD_M = 16;
const VEHICLE_LOOK_BEHIND_M = 14;

/** Pick-up title at loop start; then Seltún, then the bridge by leg distance. */
function activeStopIndex(atM: number, pathProgress: number, legEndsM: number[]) {
  if (pathProgress < 0.03) return 0;
  if (legEndsM.length >= 1 && atM < legEndsM[0]) return 1;
  return 2;
}

/* ── Gold route — thin, road-like line (original colors kept) ──────── */
const ROUTE_LINE = "#c4a046";
const ROUTE_LINE_DIM = 0.6;
const ROUTE_CASING_COLOR = "#ffffff";
const ROUTE_CASING_OPACITY = 0.6;
const ROUTE_PASSED = "#c4a046";
const ROUTE_WEIGHT = 3.5;
const ROUTE_CASING_WEIGHT = 5.5;

/**
 * Normal Google road map (roads, road names, terrain visible).
 * Only POI + transit clutter is hidden so the route and roads read clearly.
 */
const ROAD_MAP_STYLES: google.maps.MapTypeStyle[] = [
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
];

/** Top-down car only — no circle background (reads on the gold route). */
function vehicleIcon(maps: typeof google.maps, headingDeg: number): google.maps.Icon {
  const h = Math.round(headingDeg);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36">
    <g transform="translate(18 18) rotate(${h})">
      <rect x="-4.2" y="-7" width="8.4" height="14" rx="2.6" fill="#09090b" stroke="#ffffff" stroke-width="1.15"/>
      <rect x="-3.2" y="-5.2" width="6.4" height="4.2" rx="0.7" fill="#fafafa"/>
      <rect x="-3.2" y="1.6" width="6.4" height="2.8" rx="0.6" fill="#3f3f46" opacity="0.85"/>
    </g>
  </svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new maps.Size(36, 36),
    anchor: new maps.Point(18, 18),
  };
}

function latLng(maps: typeof google.maps, p: google.maps.LatLngLiteral) {
  return new maps.LatLng(p.lat, p.lng);
}

function pathFromDirectionsRoute(route: google.maps.DirectionsRoute): google.maps.LatLngLiteral[] {
  const out: google.maps.LatLngLiteral[] = [];
  for (const leg of route.legs) {
    for (const step of leg.steps) {
      if (!step.path?.length) continue;
      for (const ll of step.path) {
        out.push({ lat: ll.lat(), lng: ll.lng() });
      }
    }
  }
  return out;
}

/** Drop duplicate / nearly-identical points when stitching legs. */
function appendPathChunk(
  out: google.maps.LatLngLiteral[],
  chunk: google.maps.LatLngLiteral[],
  maps: typeof google.maps,
) {
  const mergeM = 18;
  for (const point of chunk) {
    const prev = out[out.length - 1];
    if (!prev) {
      out.push(point);
      continue;
    }
    const d = maps.geometry.spherical.computeDistanceBetween(latLng(maps, prev), latLng(maps, point));
    if (d < mergeM) continue;
    out.push(point);
  }
}

function concatenateLegs(legs: google.maps.LatLngLiteral[][], maps: typeof google.maps) {
  const out: google.maps.LatLngLiteral[] = [];
  for (const leg of legs) appendPathChunk(out, leg, maps);
  return out.length >= 2 ? out : legs.flat();
}

/** Rounds every corner (Chaikin), keeps both end points fixed. */
function smoothPath(path: google.maps.LatLngLiteral[], iterations = 3): google.maps.LatLngLiteral[] {
  let pts = path;
  for (let k = 0; k < iterations; k++) {
    if (pts.length < 3) break;
    const next: google.maps.LatLngLiteral[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      next.push({ lat: a.lat * 0.75 + b.lat * 0.25, lng: a.lng * 0.75 + b.lng * 0.25 });
      next.push({ lat: a.lat * 0.25 + b.lat * 0.75, lng: a.lng * 0.25 + b.lng * 0.75 });
    }
    next.push(pts[pts.length - 1]);
    pts = next;
  }
  return pts;
}

/** Extra points so straight fallback still draws as a smooth solid line. */
function densifyPath(path: google.maps.LatLngLiteral[], maps: typeof google.maps): google.maps.LatLngLiteral[] {
  if (path.length < 2) return path;
  const out: google.maps.LatLngLiteral[] = [path[0]];
  const stepM = 65;
  for (let i = 1; i < path.length; i++) {
    const a = out[out.length - 1];
    const b = path[i];
    let dist = maps.geometry.spherical.computeDistanceBetween(
      new maps.LatLng(a.lat, a.lng),
      new maps.LatLng(b.lat, b.lng),
    );
    const heading = maps.geometry.spherical.computeHeading(
      new maps.LatLng(a.lat, a.lng),
      new maps.LatLng(b.lat, b.lng),
    );
    while (dist > stepM) {
      const next = maps.geometry.spherical.computeOffset(
        new maps.LatLng(out[out.length - 1].lat, out[out.length - 1].lng),
        stepM,
        heading,
      );
      out.push({ lat: next.lat(), lng: next.lng() });
      dist -= stepM;
    }
    out.push(b);
  }
  return out;
}

/** Smooth curved fallback (bezier arc) so the route never looks like a ruler line. */
function arcLeg(
  from: google.maps.LatLngLiteral,
  to: google.maps.LatLngLiteral,
  bend = 0.5,
  steps = 120,
): google.maps.LatLngLiteral[] {
  const kx = Math.cos((from.lat * Math.PI) / 180);
  const vx = (to.lng - from.lng) * kx;
  const vy = to.lat - from.lat;
  // unit-ish perpendicular (in lat/lng space)
  const px = vx;
  const py = vy;
  const ctrl = {
    lat: (from.lat + to.lat) / 2 + bend * px,
    lng: (from.lng + to.lng) / 2 + (bend * -py) / kx,
  };
  const out: google.maps.LatLngLiteral[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    // gentle S-wobble (fades to 0 at both ends) so it reads like a real winding road
    const w = Math.sin(t * Math.PI * 2.5) * Math.sin(t * Math.PI) * 0.07;
    out.push({
      lat: a * from.lat + b * ctrl.lat + c * to.lat + w * px,
      lng: a * from.lng + b * ctrl.lng + c * to.lng + (w * -py) / kx,
    });
  }
  return out;
}

function headingBetween(
  maps: typeof google.maps,
  from: google.maps.LatLngLiteral,
  to: google.maps.LatLngLiteral,
) {
  return maps.geometry.spherical.computeHeading(
    new maps.LatLng(from.lat, from.lng),
    new maps.LatLng(to.lat, to.lng),
  );
}

const VIEWPORT_PADDING = { top: 14, right: 32, bottom: 156, left: 30 } as const;
const BOUNDS_MARGIN = 0.06;
const CENTER_SHIFT_SOUTH = 0.09;
/** + = shift route right on the card; − = left (zoom unchanged) */
const PAN_ROUTE_X_PX = 22;
function stopBounds(maps: typeof google.maps, stops: HowItWorksMeetingPoint[]) {
  const bounds = new maps.LatLngBounds();
  stops.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
  const ne = bounds.getNorthEast();
  const sw = bounds.getSouthWest();
  const latPad = (ne.lat() - sw.lat()) * BOUNDS_MARGIN;
  const lngPad = (ne.lng() - sw.lng()) * BOUNDS_MARGIN;
  return new maps.LatLngBounds(
    new maps.LatLng(sw.lat() - latPad, sw.lng() - lngPad),
    new maps.LatLng(ne.lat() + latPad, ne.lng() + lngPad),
  );
}

function frameAllStops(map: google.maps.Map, maps: typeof google.maps, stops: HowItWorksMeetingPoint[]) {
  const bounds = stopBounds(maps, stops);
  const ne = bounds.getNorthEast();
  const sw = bounds.getSouthWest();
  const latSpan = ne.lat() - sw.lat();
  const geoCenter = bounds.getCenter();
  map.fitBounds(bounds, VIEWPORT_PADDING);
  maps.event.addListenerOnce(map, "idle", () => {
    map.setCenter(
      new maps.LatLng(geoCenter.lat() - latSpan * CENTER_SHIFT_SOUTH, geoCenter.lng()),
    );
    if (PAN_ROUTE_X_PX !== 0) {
      map.panBy(PAN_ROUTE_X_PX, 0);
    }
  });
}

let frameDebounce = 0;
function frameAllStopsDebounced(
  map: google.maps.Map,
  maps: typeof google.maps,
  stops: HowItWorksMeetingPoint[],
) {
  window.clearTimeout(frameDebounce);
  frameDebounce = window.setTimeout(() => frameAllStops(map, maps, stops), 120);
}

function fetchDrivingLeg(
  service: google.maps.DirectionsService,
  from: google.maps.LatLngLiteral,
  to: google.maps.LatLngLiteral,
  travelMode: google.maps.TravelMode,
  bend = 0.5,
): Promise<google.maps.LatLngLiteral[]> {
  return new Promise((resolve) => {
    service.route({ origin: from, destination: to, travelMode }, (result, status) => {
      const route = status === "OK" ? result?.routes[0] : undefined;
      if (route) {
        const detailed = pathFromDirectionsRoute(route);
        if (detailed.length >= 2) {
          resolve(detailed);
          return;
        }
        if (route.overview_path?.length) {
          resolve(
            route.overview_path.map((ll) => ({
              lat: ll.lat(),
              lng: ll.lng(),
            })),
          );
          return;
        }
      }
      resolve(arcLeg(from, to, bend));
    });
  });
}

/** Pick-up → Seltún → Bridge (one-way; no return to City Hall on the map). */
async function buildTourLegs(
  service: google.maps.DirectionsService,
  points: HowItWorksMeetingPoint[],
  mode: google.maps.TravelMode,
) {
  const pairs = [
    [0, 1],
    [1, 2],
  ] as const;
  const bends = [0.5, -0.5];
  const legs: google.maps.LatLngLiteral[][] = [];
  for (const [a, b] of pairs) {
    const from = { lat: points[a].lat, lng: points[a].lng };
    const to = { lat: points[b].lat, lng: points[b].lng };
    legs.push(await fetchDrivingLeg(service, from, to, mode, bends[legs.length]));
  }
  return legs;
}

export function HowItWorksDriverMap({ dict }: { dict: Dictionary }) {
  const points = useMemo(() => resolveHowItWorksMeetingPoints(dict), [dict]);
  const shellRef = useRef<HTMLDivElement>(null);
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const vehicleRef = useRef<google.maps.Marker | null>(null);
  const routeShadowRef = useRef<google.maps.Polyline | null>(null);
  const routeCasingRef = useRef<google.maps.Polyline | null>(null);
  const routeDimRef = useRef<google.maps.Polyline | null>(null);
  const routeTrailRef = useRef<google.maps.Polyline | null>(null);
  const routeFlowRef = useRef<google.maps.Polyline | null>(null);
  const flowOffsetRef = useRef(0);
  const legsRef = useRef<google.maps.LatLngLiteral[][]>([]);
  const fullPathRef = useRef<google.maps.LatLngLiteral[]>([]);
  const pathSamplerRef = useRef<PathLengthSampler | null>(null);
  const rafRef = useRef(0);
  const elapsedRef = useRef(0);
  const headingRef = useRef(0);
  const inViewRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [activeStop, setActiveStop] = useState(0);
  const legEndsMRef = useRef<number[]>([]);
  const routeStopsLabel = "City Hall · Seltún · Reykjanes";
  const stopTitle = points[activeStop]?.title ?? "";

  useEffect(() => {
    setActiveStop(0);
  }, [points]);

  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const viewIo = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = entry.isIntersecting;
      },
      { threshold: 0.15, rootMargin: "40px" },
    );
    viewIo.observe(shell);
    return () => viewIo.disconnect();
  }, []);

  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY || !mapDivRef.current) return undefined;

    let cancelled = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || mapRef.current) return;
        inViewRef.current = true;

        loadGoogleMaps()
          .then((maps) => {
            if (cancelled || !mapDivRef.current) return;

            const map = new maps.Map(mapDivRef.current, {
              ...COMPACT_MAP_OPTIONS,
              styles: ROAD_MAP_STYLES,
              center: { lat: 63.98, lng: -22.31 },
              zoom: 9,
              minZoom: 7,
            });
            mapRef.current = map;

            points.forEach((point) => {
              new maps.Marker({
                map,
                position: { lat: point.lat, lng: point.lng },
                icon: meetingStopIcon(maps, point.marker),
                title: point.title,
                zIndex: 10,
              });
            });

            maps.event.addListenerOnce(map, "tilesloaded", () => frameAllStops(map, maps, points));

            const lineOpts = { geodesic: false, clickable: false } as const;
            // White direction chevrons along the route, like Google navigation.
            const flowDash = {
              icon: {
                path: "M -1.6,1.1 0,-0.9 1.6,1.1",
                strokeOpacity: 0.85,
                strokeColor: "#ffffff",
                strokeWeight: 1.1,
                scale: 1.4,
              },
              offset: "0",
              repeat: "56px",
            } as google.maps.IconSequence;

            const setLegRoutes = (legs: google.maps.LatLngLiteral[][]) => {
              legsRef.current = legs;
              const joined = concatenateLegs(legs, maps);
              // No corner-cutting: use the exact road geometry from Directions so the
              // line sits precisely on the real roads (smoothing made it drift off them).
              const full = densifyPath(smoothPath(joined, 0), maps);
              fullPathRef.current = full;
              pathSamplerRef.current =
                buildPathLengthSampler(full, (a, b) =>
                  maps.geometry.spherical.computeDistanceBetween(
                    new maps.LatLng(a.lat, a.lng),
                    new maps.LatLng(b.lat, b.lng),
                  ),
                ) ??
                buildPathLengthSampler(
                  [
                    { lat: points[0].lat, lng: points[0].lng },
                    { lat: points[2].lat, lng: points[2].lng },
                  ],
                  (a, b) =>
                    maps.geometry.spherical.computeDistanceBetween(
                      new maps.LatLng(a.lat, a.lng),
                      new maps.LatLng(b.lat, b.lng),
                    ),
                );
              const legEnds: number[] = [];
              let acc = 0;
              for (const leg of legs) {
                for (let i = 1; i < leg.length; i++) {
                  acc += maps.geometry.spherical.computeDistanceBetween(
                    new maps.LatLng(leg[i - 1].lat, leg[i - 1].lng),
                    new maps.LatLng(leg[i].lat, leg[i].lng),
                  );
                }
                legEnds.push(acc);
              }
              const smoothTotal = pathSamplerRef.current?.totalM ?? acc;
              const ratio = acc > 0 ? smoothTotal / acc : 1;
              legEndsMRef.current = legEnds.map((e) => e * ratio);
              routeShadowRef.current?.setMap(null);
              routeCasingRef.current?.setMap(null);
              routeDimRef.current?.setMap(null);
              routeTrailRef.current?.setMap(null);
              routeFlowRef.current?.setMap(null);

              // Soft shadow under the route for depth
              routeShadowRef.current = new maps.Polyline({
                map,
                path: full,
                strokeColor: "#000000",
                strokeOpacity: 0.14,
                strokeWeight: ROUTE_CASING_WEIGHT + 3,
                zIndex: 0,
                ...lineOpts,
              });
              // White casing
              routeCasingRef.current = new maps.Polyline({
                map,
                path: full,
                strokeColor: ROUTE_CASING_COLOR,
                strokeOpacity: ROUTE_CASING_OPACITY,
                strokeWeight: ROUTE_CASING_WEIGHT,
                zIndex: 1,
                ...lineOpts,
              });
              // Remaining route (solid blue)
              routeDimRef.current = new maps.Polyline({
                map,
                path: full,
                strokeColor: ROUTE_LINE,
                strokeOpacity: ROUTE_LINE_DIM,
                strokeWeight: ROUTE_WEIGHT,
                zIndex: 2,
                ...lineOpts,
              });
              // Already-driven part behind the car (grey)
              routeTrailRef.current = new maps.Polyline({
                map,
                path: [full[0]],
                strokeColor: ROUTE_PASSED,
                strokeOpacity: 1,
                strokeWeight: ROUTE_WEIGHT,
                zIndex: 3,
                ...lineOpts,
              });
              routeFlowRef.current = new maps.Polyline({
                map,
                path: full,
                strokeOpacity: 0,
                strokeWeight: ROUTE_WEIGHT,
                zIndex: 4,
                icons: [flowDash],
                ...lineOpts,
              });
            };

            vehicleRef.current = new maps.Marker({
              map,
              position: { lat: points[0].lat, lng: points[0].lng },
              icon: vehicleIcon(maps, 0),
              optimized: false,
              zIndex: 250,
              opacity: 0,
            });

            const updateTrail = (sampler: PathLengthSampler, atM: number, fade: number) => {
              const trail = routeTrailRef.current;
              const dim = routeDimRef.current;
              const casing = routeCasingRef.current;
              const flow = routeFlowRef.current;
              if (!trail) return;
              trail.setPath(pathPrefixToM(sampler, atM));
              trail.setOptions({ strokeOpacity: fade });
              dim?.setOptions({ strokeOpacity: ROUTE_LINE_DIM * fade });
              casing?.setOptions({ strokeOpacity: ROUTE_CASING_OPACITY * fade });
              routeShadowRef.current?.setOptions({ strokeOpacity: 0.14 * fade });
              flowOffsetRef.current = (flowOffsetRef.current + 0.6) % 56;
              flow?.setOptions({
                icons: [{ ...flowDash, offset: `${flowOffsetRef.current}px` }],
              });
            };

            let stopLabelRef = 0;
            let vehicleIconHeading = -999;

            const applyStopOverlay = (idx: number) => {
              if (!points[idx]) return;
              setActiveStop(idx);
            };

            const snapAtPickup = (mapsApi: typeof google.maps) => {
              const start = { lat: points[0].lat, lng: points[0].lng };
              vehicleRef.current?.setPosition(start);
              if (legsRef.current[0]?.[1]) {
                headingRef.current = headingBetween(mapsApi, start, legsRef.current[0][1]);
              }
              vehicleIconHeading = -999;
              vehicleRef.current?.setIcon(vehicleIcon(mapsApi, headingRef.current));
              vehicleIconHeading = headingRef.current;
              if (pathSamplerRef.current) {
                updateTrail(pathSamplerRef.current, 0, hiwLoopFade(elapsedRef.current));
              }
              stopLabelRef = 0;
              applyStopOverlay(0);
            };

            const beginAnimation = (mapsApi: typeof google.maps) => {
              if (cancelled) return;
              setReady(true);

              const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              if (reduced) {
                snapAtPickup(mapsApi);
                vehicleRef.current?.setOpacity(1);
                return;
              }

              let last = performance.now();
              const tick = (now: number) => {
                if (cancelled) return;
                const sampler = pathSamplerRef.current;
                if (!sampler || !vehicleRef.current) {
                  rafRef.current = requestAnimationFrame(tick);
                  return;
                }
                const dt = Math.min(now - last, 64);
                last = now;
                if (inViewRef.current) {
                  const prevElapsed = elapsedRef.current;
                  const nextElapsed = (prevElapsed + dt) % HIW_JOURNEY_CYCLE_MS;
                  const cycleRestart = nextElapsed < prevElapsed;
                  elapsedRef.current = nextElapsed;
                  if (cycleRestart) snapAtPickup(mapsApi);
                }

                const fade = hiwLoopFade(elapsedRef.current);
                const p = hiwPathProgress(elapsedRef.current);
                const { pos, atM } = pointAtPathRatio(sampler, p);
                const aheadM = pointAtMeters(
                  sampler,
                  Math.min(sampler.totalM, atM + VEHICLE_LOOK_AHEAD_M),
                ).pos;
                const behindM = pointAtMeters(sampler, Math.max(0, atM - VEHICLE_LOOK_BEHIND_M)).pos;

                const stopIdx = activeStopIndex(atM, p, legEndsMRef.current);
                if (stopIdx !== stopLabelRef) {
                  stopLabelRef = stopIdx;
                  applyStopOverlay(stopIdx);
                }

                const targetHeading = headingBetween(mapsApi, behindM, aheadM);
                const diff = ((targetHeading - headingRef.current + 540) % 360) - 180;
                headingRef.current += diff * 0.2;

                vehicleRef.current.setPosition(pos);
                vehicleRef.current.setOpacity(fade);
                const iconDelta = Math.abs(
                  ((headingRef.current - vehicleIconHeading + 540) % 360) - 180,
                );
                if (iconDelta > 2) {
                  vehicleRef.current.setIcon(vehicleIcon(mapsApi, headingRef.current));
                  vehicleIconHeading = headingRef.current;
                }
                updateTrail(sampler, atM, fade);

                rafRef.current = requestAnimationFrame(tick);
              };
              snapAtPickup(mapsApi);
              rafRef.current = requestAnimationFrame(tick);
            };

            const service = new maps.DirectionsService();
            buildTourLegs(service, points, maps.TravelMode.DRIVING)
              .then((legs) => {
                if (cancelled || !mapRef.current) return;
                setLegRoutes(legs);
                beginAnimation(maps);
              })
              .catch(() => {
                if (!cancelled) {
                  const legs = [
                    arcLeg({ lat: points[0].lat, lng: points[0].lng }, { lat: points[1].lat, lng: points[1].lng }, 0.5),
                    arcLeg({ lat: points[1].lat, lng: points[1].lng }, { lat: points[2].lat, lng: points[2].lng }, -0.5),
                  ];
                  setLegRoutes(legs);
                  beginAnimation(maps);
                }
              });
          })
          .catch(() => {
            if (!cancelled) setLoadError(true);
          });
      },
      { rootMargin: "100px", threshold: 0.1 },
    );

    const shell = shellRef.current;
    if (shell) io.observe(shell);

    const resizeObserver =
      shell && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
          if (cancelled || !mapRef.current) return;
          const maps = window.google?.maps;
          if (!maps) return;
          frameAllStopsDebounced(mapRef.current, maps, points);
        })
        : null;
    if (shell && resizeObserver) resizeObserver.observe(shell);

    return () => {
      cancelled = true;
      window.clearTimeout(frameDebounce);
      resizeObserver?.disconnect();
      io.disconnect();
      cancelAnimationFrame(rafRef.current);
      vehicleRef.current?.setMap(null);
      routeShadowRef.current?.setMap(null);
      routeCasingRef.current?.setMap(null);
      routeDimRef.current?.setMap(null);
      routeTrailRef.current?.setMap(null);
      routeFlowRef.current?.setMap(null);
    };
  }, [points]);

  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <div className="flex h-full items-center justify-center text-[11px] text-zinc-500">
        Map preview unavailable
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex h-full items-center justify-center px-4 text-center text-[11px] text-zinc-500">
        Could not load Google Maps
      </div>
    );
  }

  return (
    <div
      ref={shellRef}
      className="relative h-full min-h-0 w-full overflow-hidden
        [&_.gm-bundled-control]:hidden [&_.gm-svpc]:hidden [&_.gmnoprint_button]:hidden
        [&_.gm-style-cc]:!hidden [&_.gm-style-moc]:!hidden
        [&_.gmnoprint_a]:!hidden [&_.gmnoprint_a+V]:!hidden
        [&_a[href*='terms_maps']]:!hidden [&_a[href*='google.com/maps']]:!hidden
        [&_img[alt='Google']]:!hidden"
    >
      {!ready ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-100 text-[11px] text-zinc-500">
          Loading map…
        </div>
      ) : null}
      {/* Extra height clipped so the default Google footer sits below the card edge */}
      <div ref={mapDivRef} className="h-[calc(100%+2.25rem)] w-full" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[6] h-24 bg-gradient-to-t from-[#ececec]/95 via-[#ececec]/55 to-transparent"
      />
      <div className="pointer-events-none absolute inset-x-4 bottom-2 z-10 max-w-[85%] sm:inset-x-5">
        <p className="text-xl font-bold leading-tight tracking-tight text-zinc-950 sm:text-2xl">{stopTitle}</p>
        <p className="mt-0.5 text-[11px] text-zinc-600">{routeStopsLabel}</p>
      </div>
    </div>
  );
}