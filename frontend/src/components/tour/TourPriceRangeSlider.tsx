"use client";

import type { CSSProperties } from "react";

type Props = {
  minBound: number;
  maxBound: number;
  minValue: number;
  maxValue: number;
  onMinChange: (value: number) => void;
  onMaxChange: (value: number) => void;
  minLabel?: string;
  maxLabel?: string;
};

export default function TourPriceRangeSlider({
  minBound,
  maxBound,
  minValue,
  maxValue,
  onMinChange,
  onMaxChange,
  minLabel = "Minimum price",
  maxLabel = "Maximum price",
}: Props) {
  const span = Math.max(maxBound - minBound, 1);
  const rangeStart = ((minValue - minBound) / span) * 100;
  const rangeEnd = 100 - ((maxValue - minBound) / span) * 100;

  const trackVars = {
    "--range-start": rangeStart,
    "--range-end": rangeEnd,
  } as CSSProperties;

  return (
    <div className="tour-price-dual relative h-7 w-full" style={trackVars}>
      <input
        type="range"
        min={minBound}
        max={maxBound}
        value={minValue}
        onChange={(e) => {
          onMinChange(Math.min(Number(e.target.value), maxValue));
        }}
        className="tour-price-dual__input tour-price-dual__input--min"
        aria-label={minLabel}
      />
      <input
        type="range"
        min={minBound}
        max={maxBound}
        value={maxValue}
        onChange={(e) => {
          onMaxChange(Math.max(Number(e.target.value), minValue));
        }}
        className="tour-price-dual__input tour-price-dual__input--max"
        aria-label={maxLabel}
      />
    </div>
  );
}
