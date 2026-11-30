"use client";

import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { aos } from "@/lib/aos";
import { type as ty } from "@/lib/typography";
import { cn } from "@/lib/utils";
import { HowItWorksDriverMap } from "@/components/how-it-works/how-it-works-driver-map";
import {
  HIW_JOURNEY_CYCLE_MS,
  HIW_JOURNEY_FADE_IN_MS,
  HIW_JOURNEY_TRAVEL_MS,
  hiwEaseInOutSine,
  hiwLoopFade,
  hiwTravelT,
} from "@/lib/how-it-works-journey-motion";

/* -------------------------------------------------------------------------- */
/*  Constants                                                                  */
/* -------------------------------------------------------------------------- */

const COLORS = {
  ink: "#09090b",
  accent: "var(--gold-600)",
  land: "#f0efec",
  block: "#e4e3df",
  blockAlt: "#e9e8e4",
  park: "#d5e4cb",
  water: "#c6dbe7",
  waterLine: "#d6e6ef",
  roadCasing: "#d9d8d3",
  road: "#ffffff",
  label: "#8f8e89",
} as const;

/** Shared height for all three step illustration tiles */
const ILLUSTRATION_TILE_CLASS = "h-[28rem] sm:h-[30rem]";

/** Animation + keyframes. Everything moving is gated behind prefers-reduced-motion. */
const HIW_CSS = `
  @keyframes hiw-flow { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -100; } }
  @keyframes hiw-ping { 0% { transform: scale(.6); opacity: .5; } 100% { transform: scale(2.8); opacity: 0; } }
  @media (prefers-reduced-motion: no-preference) {
    .hiw-flow  { animation: hiw-flow 2.8s linear infinite; }
    .hiw-ping  { animation: hiw-ping 2.4s ease-out infinite; transform-box: fill-box; transform-origin: center; }
  }
`;

/* -------------------------------------------------------------------------- */
/*  Hooks                                                                      */
/* -------------------------------------------------------------------------- */

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** True while the element is on (or near) screen, so off-screen animations pause. */
function useInView<T extends Element>(rootMargin = "80px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);
  return [ref, inView] as const;
}

/* -------------------------------------------------------------------------- */
/*  Shared card shell                                                          */
/* -------------------------------------------------------------------------- */

function IllustrationCard({
  children,
  className,
  cardRef,
}: {
  children: ReactNode;
  className?: string;
  cardRef?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={cardRef}
      aria-hidden="true"
      className={cn(
        "relative h-full min-h-0 w-full overflow-hidden rounded-[1.75rem] bg-[#ececec]",
        "shadow-[0_18px_48px_-24px_rgba(0,0,0,0.22)] ring-1 ring-zinc-900/[0.06]",
        className,
      )}
    >
      <style>{HIW_CSS}</style>
      {/* soft top-light for depth */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_70%_at_50%_-10%,rgba(255,255,255,0.75),transparent_60%)]" />
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Icons                                                                      */
/* -------------------------------------------------------------------------- */

function PersonIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={cn("size-3", className)}>
      <circle cx="8" cy="5.5" r="2.6" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M2.8 13.2c.6-2.4 2.7-3.7 5.2-3.7s4.6 1.3 5.2 3.7"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BagIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={cn("size-3", className)}>
      <rect x="3.5" y="5" width="9" height="8.5" rx="1.8" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M6 5V3.8c0-.7.5-1.3 1.2-1.3h1.6c.7 0 1.2.6 1.2 1.3V5"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  );
}

function CarSilhouette({ kind }: { kind: "estate" | "sedan" | "van" }) {
  return (
    <svg viewBox="0 0 64 36" className="h-full w-full" fill="none" aria-hidden="true">
      {kind === "van" ? (
        <path
          d="M5 27V16c0-2 1.2-3.6 3-4.4L19 7h24c2 0 3.6.9 4.6 2.4L56 19c1.8.6 3 2.2 3 4.2V27H5Z"
          fill="#1b1b1d"
        />
      ) : kind === "estate" ? (
        <path
          d="M4 27v-6c0-1.6.9-3 2.4-3.6L13 15l5-5.4c.8-.8 1.8-1.2 3-1.2h22c1.4 0 2.6.6 3.5 1.6L52 16l7 2.2c1.2.4 2 1.5 2 2.8v6H4Z"
          fill="#1b1b1d"
        />
      ) : (
        <path
          d="M3 27v-5c0-1.4.8-2.6 2.1-3.1L14 15l6-5.2c.8-.7 1.8-1 2.8-1h17c1.2 0 2.3.4 3.2 1.2L50 16l9 2.4c1.2.3 2 1.4 2 2.6v6H3Z"
          fill="#1b1b1d"
        />
      )}
      <path
        d={kind === "van" ? "M22 10h20l6 8H22V10Z" : "M23 11.5h17l5 5.5H20l3-5.5Z"}
        fill="#4a4d52"
        opacity="0.75"
      />
      <circle cx="17" cy="27.5" r="4.6" fill="#0c0c0d" />
      <circle cx="17" cy="27.5" r="2" fill="#6b6e73" />
      <circle cx="47" cy="27.5" r="4.6" fill="#0c0c0d" />
      <circle cx="47" cy="27.5" r="2" fill="#6b6e73" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  1. Book your ride                                                          */
/* -------------------------------------------------------------------------- */

const VEHICLES = [
  { name: "Economy", pax: 3, bags: 2, price: "£56.62", kind: "estate" },
  { name: "Standard Sedan", pax: 3, bags: 3, price: "£80.89", kind: "sedan" },
  { name: "Standard Van", pax: 7, bags: 7, price: "£93.08", kind: "van" },
] as const;

const BOOK_SELECTED = 0;

export function HowItWorksBookIllustration() {
  const selected = BOOK_SELECTED;

  return (
    <IllustrationCard className="flex flex-col justify-center px-4 py-4 sm:px-5 sm:py-5">
      {/* Route */}
      <div className="relative flex flex-col gap-2.5 pl-6 text-[12px] font-semibold leading-snug text-zinc-950 sm:text-[13px]">
        <span className="absolute left-[3px] top-[7px] h-[calc(100%-14px)] w-px bg-gradient-to-b from-zinc-400 to-zinc-950" />
        <span className="absolute left-0 top-[3px] size-[9px] rounded-full border-[1.5px] border-zinc-500 bg-white" />
        <span className="absolute bottom-[3px] left-0 size-[9px] rounded-full bg-zinc-950" />
        <span>Keflavik Airport</span>
        <span>Blue Lagoon</span>
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-zinc-500 sm:text-xs">
        <span>Fri 13 Nov · 13:45 ·</span>
        <PersonIcon />
        <span>2</span>
      </div>

      <div className="my-2.5 h-px bg-zinc-200" />

      {/* Vehicles */}
      <div className="flex flex-col gap-1.5">
        {VEHICLES.map((v, i) => {
          const isSelected = i === selected;
          return (
            <div
              key={v.name}
              className={cn(
                "relative flex items-center gap-2.5 rounded-xl border border-zinc-300/70 p-1.5 pr-3 sm:gap-3 sm:p-2 sm:pr-3.5",
                isSelected && "border-zinc-950 ring-1 ring-zinc-950",
                !isSelected && "opacity-90",
              )}
            >
              <div className="flex h-9 w-12 shrink-0 items-center justify-center rounded-lg p-1 sm:h-10 sm:w-[52px] sm:p-1.5">
                <CarSilhouette kind={v.kind} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-zinc-950 sm:text-sm">{v.name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-500">
                  <PersonIcon className="size-[11px]" />
                  {v.pax}
                  <BagIcon className="ml-1.5 size-[11px]" />
                  {v.bags}
                </p>
              </div>
              <span className="text-[13px] font-bold tabular-nums text-zinc-950 sm:text-sm">{v.price}</span>
            </div>
          );
        })}
      </div>

      <p className="mt-2.5 text-center text-[9px] leading-snug text-zinc-500 sm:mt-3">
        Fixed price · Free cancellation up to 24h before
      </p>
    </IllustrationCard>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. Meet your driver — Google map loop (City Hall → Seltún → Bridge)        */
/* -------------------------------------------------------------------------- */

export function HowItWorksDriverIllustration({ dict }: { dict: Dictionary }) {
  return (
    <IllustrationCard className="overflow-hidden p-0">
      <HowItWorksDriverMap dict={dict} />
    </IllustrationCard>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. Enjoy your journey                                                      */
/* -------------------------------------------------------------------------- */

/* Map geometry (viewBox 465 x 581) */
const VB_W = 465;
const VB_H = 581;
const V_ROADS = [20, 75, 130, 205, 279, 340, 395, 450];
const H_ROADS = [60, 103, 153, 230, 304, 395, 470, 540];
const MAIN_V = new Set([279]);
const MAIN_H = new Set([304]);
const ROAD_W = 8;
const MAIN_ROAD_W = 12;

const XS = [-10, ...V_ROADS, VB_W + 10];
const YS = [-10, ...H_ROADS, VB_H + 10];
const PARK_CELLS = new Set(["3,4", "6,2", "1,6", "7,5", "4,1"]);

const BLOCKS = (() => {
  const out: Array<{ x: number; y: number; w: number; h: number; kind: "park" | "a" | "b" }> = [];
  for (let i = 0; i < XS.length - 1; i++) {
    for (let j = 0; j < YS.length - 1; j++) {
      const x = XS[i] + 5;
      const y = YS[j] + 5;
      const w = XS[i + 1] - XS[i] - 10;
      const h = YS[j + 1] - YS[j] - 10;
      if (w <= 2 || h <= 2) continue;
      out.push({
        x,
        y,
        w,
        h,
        kind: PARK_CELLS.has(`${i},${j}`) ? "park" : (i * 7 + j * 3) % 3 === 0 ? "b" : "a",
      });
    }
  }
  return out;
})();

const RIVER_D = "M-12 520 C 90 498 170 566 280 524 S 430 436 480 444";

/** Rounded-corner route: Heathrow → Westminster → Tower of London */
const ROUTE_D =
  "M130 368 V318 Q130 304 144 304 H265 Q279 304 279 290 V167 Q279 153 293 153 H381 Q395 153 395 139 V103";

const STOPS = {
  origin: { x: 130, y: 368 },
  via: { x: 279, y: 153 },
  destination: { x: 395, y: 103 },
} as const;

/** Top-down car for map markers (viewBox 0 0 24 28, nose up). */
function MapCarGlyph({ fill = "#fff" }: { fill?: string }) {
  return (
    <g>
      <rect x="5" y="4" width="14" height="20" rx="3.5" fill={fill} />
      <rect x="7" y="7" width="10" height="5.5" rx="1.2" fill="#52525b" opacity="0.85" />
      <rect x="7" y="17" width="10" height="4.5" rx="1.2" fill="#52525b" opacity="0.65" />
    </g>
  );
}

const STREET_LABELS = [
  { text: "EUSTON RD", x: 160, y: 62.8, rotate: 0 },
  { text: "CROMWELL RD", x: 350, y: 232.8, rotate: 0 },
  { text: "EMBANKMENT", x: 150, y: 472.8, rotate: 0 },
  { text: "PARK LANE", x: 207.8, y: 440, rotate: -90 },
  { text: "STRAND", x: 342.8, y: 330, rotate: -90 },
  { text: "VICTORIA ST", x: 77.8, y: 215, rotate: -90 },
] as const;

const TOTAL_MIN = 80;
const TOTAL_KM = 30;

function formatEta(minutes: number) {
  if (minutes <= 0) return "Arrived";
  if (minutes >= 60) return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;
  return `${minutes} min`;
}

export function HowItWorksJourneyIllustration() {
  const [ref, inView] = useInView<HTMLDivElement>();
  const reduced = useReducedMotion();

  const cameraRef = useRef<SVGGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const carRef = useRef<SVGGElement>(null);
  const etaRef = useRef<HTMLSpanElement>(null);
  const kmRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  const elapsed = useRef(0);
  const angle = useRef(0);
  const cam = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    const total = path.getTotalLength();

    const render = (e: number, snapCamera: boolean) => {
      const travelT = hiwTravelT(e);
      const p = hiwEaseInOutSine(travelT);
      const len = p * total;
      const here = path.getPointAtLength(len);
      const ahead = path.getPointAtLength(Math.min(total, len + 4));
      const behind = path.getPointAtLength(Math.max(0, len - 4));

      /* Heading, smoothed along the shortest rotation */
      const target = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI + 90;
      const diff = ((target - angle.current + 540) % 360) - 180;
      angle.current = snapCamera ? target : angle.current + diff * 0.2;

      /* Car + trail visibility across the loop */
      const fade = hiwLoopFade(e);

      carRef.current?.setAttribute(
        "transform",
        `translate(${here.x.toFixed(2)} ${here.y.toFixed(2)}) rotate(${angle.current.toFixed(1)})`,
      );
      carRef.current?.setAttribute("opacity", String(fade));
      if (trailRef.current) {
        trailRef.current.style.strokeDashoffset = String(100 - p * 100);
        trailRef.current.style.opacity = String(fade);
      }

      /* Gentle follow camera */
      const tx = -(here.x - VB_W / 2) * 0.06;
      const ty = -(here.y - VB_H / 2) * 0.06;
      cam.current.x = snapCamera ? tx : cam.current.x + (tx - cam.current.x) * 0.05;
      cam.current.y = snapCamera ? ty : cam.current.y + (ty - cam.current.y) * 0.05;
      cameraRef.current?.setAttribute(
        "transform",
        `translate(${(VB_W / 2 + cam.current.x).toFixed(2)} ${(VB_H / 2 + cam.current.y).toFixed(2)}) scale(1.08) translate(${-VB_W / 2} ${-VB_H / 2})`,
      );

      /* Live ETA */
      const minutes = Math.round(TOTAL_MIN * (1 - p));
      const eta = formatEta(minutes);
      if (etaRef.current && etaRef.current.textContent !== eta) etaRef.current.textContent = eta;
      const km = `${(TOTAL_KM * (1 - p)).toFixed(1)} km`;
      if (kmRef.current && kmRef.current.textContent !== km) kmRef.current.textContent = km;
      if (barRef.current) barRef.current.style.width = `${(p * 100).toFixed(1)}%`;
    };

    if (reduced) {
      render(HIW_JOURNEY_FADE_IN_MS + HIW_JOURNEY_TRAVEL_MS * 0.62, true);
      return;
    }
    if (!inView) return;

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      elapsed.current = (elapsed.current + dt) % HIW_JOURNEY_CYCLE_MS;
      render(elapsed.current, false);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduced]);

  const roadWidth = (main: boolean) => (main ? MAIN_ROAD_W : ROAD_W);

  return (
    <IllustrationCard cardRef={ref}>
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <rect width={VB_W} height={VB_H} fill={COLORS.land} />

        <g ref={cameraRef} transform={`translate(${VB_W / 2} ${VB_H / 2}) scale(1.08) translate(${-VB_W / 2} ${-VB_H / 2})`}>
          {/* Land: blocks + parks */}
          {BLOCKS.map((b, i) => (
            <rect
              key={i}
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              rx="3"
              fill={b.kind === "park" ? COLORS.park : b.kind === "b" ? COLORS.blockAlt : COLORS.block}
            />
          ))}

          {/* River */}
          <path d={RIVER_D} fill="none" stroke={COLORS.water} strokeWidth="26" strokeLinecap="round" />
          <path d={RIVER_D} fill="none" stroke={COLORS.waterLine} strokeWidth="2" strokeOpacity="0.9" />

          {/* Roads: casing first, then fill, so intersections merge cleanly (bridges cross the river) */}
          <g stroke={COLORS.roadCasing} strokeLinecap="butt">
            {V_ROADS.map((x) => (
              <line key={`vc${x}`} x1={x} y1={-10} x2={x} y2={VB_H + 10} strokeWidth={roadWidth(MAIN_V.has(x)) + 2} />
            ))}
            {H_ROADS.map((y) => (
              <line key={`hc${y}`} x1={-10} y1={y} x2={VB_W + 10} y2={y} strokeWidth={roadWidth(MAIN_H.has(y)) + 2} />
            ))}
          </g>
          <g stroke={COLORS.road} strokeLinecap="butt">
            {V_ROADS.map((x) => (
              <line key={`vr${x}`} x1={x} y1={-10} x2={x} y2={VB_H + 10} strokeWidth={roadWidth(MAIN_V.has(x))} />
            ))}
            {H_ROADS.map((y) => (
              <line key={`hr${y}`} x1={-10} y1={y} x2={VB_W + 10} y2={y} strokeWidth={roadWidth(MAIN_H.has(y))} />
            ))}
          </g>

          {/* Street names */}
          <g fill={COLORS.label} fontSize="6.5" fontWeight="700" letterSpacing="0.8" textAnchor="middle">
            {STREET_LABELS.map((l) => (
              <text key={l.text} x={l.x} y={l.y} transform={l.rotate ? `rotate(${l.rotate} ${l.x} ${l.y})` : undefined}>
                {l.text}
              </text>
            ))}
          </g>

          {/* Route: white casing, soft base, traveled trail, flowing highlight */}
          <path d={ROUTE_D} fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path
            ref={pathRef}
            d={ROUTE_D}
            pathLength={100}
            fill="none"
            stroke={COLORS.accent}
            strokeOpacity="0.3"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            ref={trailRef}
            d={ROUTE_D}
            pathLength={100}
            fill="none"
            stroke={COLORS.accent}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="100 100"
            style={{ strokeDashoffset: 100 }}
          />
          <path
            d={ROUTE_D}
            pathLength={100}
            fill="none"
            stroke="#fff"
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="6 94"
            className="hiw-flow"
          />

          {/* Origin — car pickup (ground transfer), not flight */}
          <g transform={`translate(${STOPS.origin.x} ${STOPS.origin.y})`}>
            <circle r="17" fill={COLORS.ink} stroke="#fff" strokeWidth="2.5" />
            <g transform="translate(-12 -14)">
              <MapCarGlyph />
            </g>
          </g>

          {/* Via */}
          <g transform={`translate(${STOPS.via.x} ${STOPS.via.y})`}>
            <circle r="8" fill="#fff" stroke={COLORS.ink} strokeWidth="2.5" />
            <circle r="2.6" fill={COLORS.ink} />
          </g>

          {/* Destination pin */}
          <g transform={`translate(${STOPS.destination.x} ${STOPS.destination.y})`}>
            <circle r="7" fill={COLORS.accent} className="hiw-ping" />
            <ellipse cy="1" rx="6" ry="2.4" fill="#000" opacity="0.18" />
            <path
              d="M0 0 C-8 -10 -14 -16 -14 -23 a14 14 0 1 1 28 0 C14 -16 8 -10 0 0Z"
              fill={COLORS.accent}
              stroke="#fff"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cy="-23" r="5" fill="#fff" />
          </g>

          {/* Labels — placed away from overlay zones (see trip card at bottom) */}
          <g fontSize="12.5" fill={COLORS.ink} style={{ paintOrder: "stroke" }} stroke="#fff" strokeWidth="4" strokeLinejoin="round">
            <text x="130" y="338" textAnchor="middle" fontWeight="600">Heathrow T5</text>
            <text x="304" y="138" fontWeight="600" fillOpacity="0.7">Westminster</text>
            <text x="372" y="76" textAnchor="end" fontWeight="700">Tower of London</text>
          </g>

          {/* Live vehicle marker */}
          <g ref={carRef} opacity="0" transform={`translate(${STOPS.origin.x} ${STOPS.origin.y})`}>
            <circle r="14" fill={COLORS.accent} opacity="0.32" className="hiw-ping" />
            <circle r="13" fill={COLORS.ink} stroke="#fff" strokeWidth="2.5" />
            <g transform="translate(-10 -12) scale(0.88)">
              <MapCarGlyph />
            </g>
          </g>
        </g>
      </svg>

      {/* Bottom fade so map + trip panel read as one layer */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-[#ececec] via-[#ececec]/95 to-transparent" />

      {/* Bottom: destination on gradient (left) + compact trip chip (right) — map center/top unobstructed */}
      <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-5 sm:bottom-5">
        <div className="min-w-0 max-w-[55%] pb-0.5">
          <p className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">Tower of London</p>
          <p className="mt-0.5 text-[11px] text-zinc-600">Heathrow · Westminster · City</p>
        </div>
        <div className="w-[10.75rem] shrink-0 rounded-xl bg-white/95 px-3 py-2.5 shadow-[0_14px_28px_-16px_rgba(0,0,0,0.28)] ring-1 ring-zinc-900/[0.06] backdrop-blur-sm sm:w-[11.5rem]">
          <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-zinc-500">En route</p>
          <p className="mt-0.5 text-[14px] font-bold tabular-nums leading-tight text-zinc-950">
            <span ref={etaRef}>1 h 20 min</span>
            <span className="mx-1 font-normal text-zinc-400">·</span>
            <span ref={kmRef} className="text-[13px] font-semibold text-zinc-600">30.0 km</span>
          </p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-zinc-200/90">
            <span
              ref={barRef}
              className="block h-full rounded-full bg-[var(--gold-600)]"
              style={{ width: "0%" }}
            />
          </div>
        </div>
      </div>
    </IllustrationCard>
  );
}

/* -------------------------------------------------------------------------- */
/*  Homepage section                                                           */
/* -------------------------------------------------------------------------- */

function StepIllustration({ index, dict }: { index: number; dict: Dictionary }) {
  switch (index) {
    case 1:
      return <HowItWorksDriverIllustration dict={dict} />;
    case 2:
      return <HowItWorksJourneyIllustration />;
    default:
      return <HowItWorksBookIllustration />;
  }
}

export default function HowItWorksSection({
  dict,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const section = dict.howItWorks;

  return (
    <section
      className="relative z-0 overflow-hidden bg-gradient-to-b from-white via-white to-zinc-50 py-14 md:py-20 lg:py-24"
      aria-labelledby="how-it-works-heading"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-zinc-200 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-72 w-[60rem] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(0,0,0,0.035),transparent)]"
      />

      <div className="relative mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <header
          className="mb-12 max-w-xl md:mb-14"
          {...aos(true, "fade-up", 0, { duration: 650 })}
        >
          <h2
            id="how-it-works-heading"
            className={cn(ty.sectionTitle, "font-bold text-zinc-950")}
          >
            {section.title}
          </h2>
          {section.subtitle ? (
            <p className={cn(ty.body, "mt-3 max-w-lg text-zinc-600")}>{section.subtitle}</p>
          ) : null}
        </header>

        <ol className="grid grid-cols-1 gap-14 md:grid-cols-3 md:items-stretch md:gap-5 lg:gap-8">
          {section.steps.map((step, index) => {
            return (
              <li
                key={step.title}
                className="group relative flex min-w-0 flex-col md:h-full"
                {...aos(true, "fade-up", 40 + index * 70, { duration: 700 })}
              >
                <div
                  className={cn(
                    "w-full shrink-0 transition-transform duration-500 ease-out md:group-hover:-translate-y-1.5",
                    ILLUSTRATION_TILE_CLASS,
                  )}
                >
                  <StepIllustration index={index} dict={dict} />
                </div>

                <div className="mt-6 flex items-center gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold tabular-nums text-white">
                    {index + 1}
                  </span>
                  <h3
                    className={cn(
                      ty.cardTitle,
                      "font-bold text-xl tracking-tight text-zinc-950 sm:text-[1.35rem]",
                    )}
                  >
                    {step.title}
                  </h3>
                </div>
                <p className={cn(ty.bodySm, "mt-2.5 flex-1 pl-10 text-zinc-600")}>{step.description}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}