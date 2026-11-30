'use client';

import { useEffect, useState } from 'react';
import { IconStar, IconStarFilled } from '@tabler/icons-react';
import Link from 'next/link';
import { formatStartingPrice, mapTourToCard } from '@/utils/tourPublic';
import { tourPathSegment } from '@/lib/tours/tour-public-path';

function RangeSlider({ min = 0, max = 300, value, onChange }) {
  const [low, high] = value;

  const handleLow = (e) => {
    const next = Math.min(Number(e.target.value), high - 1);
    onChange([next, high]);
  };
  const handleHigh = (e) => {
    const next = Math.max(Number(e.target.value), low + 1);
    onChange([low, next]);
  };

  const lowPct = ((low - min) / (max - min)) * 100;
  const highPct = ((high - min) / (max - min)) * 100;

  return (
    <div className="pt-1">
      <div className="relative h-1.5 rounded-full bg-gray-200">
        <div
          className="absolute h-1.5 rounded-full bg-orange-500"
          style={{ left: `${lowPct}%`, right: `${100 - highPct}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          value={low}
          onChange={handleLow}
          className="range-thumb absolute inset-0 h-1.5 w-full appearance-none bg-transparent"
        />
        <input
          type="range"
          min={min}
          max={max}
          value={high}
          onChange={handleHigh}
          className="range-thumb absolute inset-0 h-1.5 w-full appearance-none bg-transparent"
        />
      </div>

      <style jsx>{`
        .range-thumb::-webkit-slider-thumb {
          appearance: none;
          pointer-events: auto;
          width: 16px;
          height: 16px;
          border-radius: 9999px;
          background: white;
          border: 2px solid #f97316;
          cursor: pointer;
        }
        .range-thumb::-moz-range-thumb {
          pointer-events: auto;
          width: 16px;
          height: 16px;
          border-radius: 9999px;
          background: white;
          border: 2px solid #f97316;
          cursor: pointer;
        }
      `}</style>

      <p className="mt-4 text-sm text-gray-600">
        Price: <span className="font-semibold text-gray-900">${low} - ${high}</span>
      </p>
    </div>
  );
}

function ReviewsFilter({ selected, onToggle }) {
  return (
    <div className="flex flex-col gap-2">
      {[5, 4, 3, 2, 1].map((count) => (
        <label
          key={count}
          className="flex cursor-pointer items-center gap-2 text-sm text-gray-700"
        >
          <input
            type="checkbox"
            checked={selected.includes(count)}
            onChange={() => onToggle(count)}
            className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
          />
          <span className="flex text-orange-400">
            {Array.from({ length: 5 }).map((_, i) =>
              i < count ? (
                <IconStarFilled key={i} className="h-4 w-4" />
              ) : (
                <IconStar key={i} className="h-4 w-4" stroke={1.5} />
              )
            )}
          </span>
        </label>
      ))}
    </div>
  );
}

function CheckboxFilter({ options, selected, onToggle }) {
  return (
    <div className="flex flex-col gap-2.5">
      {options.map((option) => {
        const value = typeof option === 'string' ? option : option.key;
        const label = typeof option === 'string' ? option : option.label;

        return (
          <label
            key={value}
            className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-700"
          >
            <input
              type="checkbox"
              checked={selected.includes(value)}
              onChange={() => onToggle(value)}
              className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
            />
            <span>{label}</span>
          </label>
        );
      })}
    </div>
  );
}

function TopRatedTours({ tours = [] }) {
  if (!tours.length) {
    return <p className="text-sm text-gray-500">No top rated tours yet.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      {tours.map((tour, index) => {
        const card = mapTourToCard(tour);
        return (
          <Link
            href={`/tour/${tourPathSegment({ id: String(card.id), slug: card.slug })}`}
            key={card.id}
            className={`flex cursor-pointer gap-5 py-2 ${
              index !== tours.length - 1 ? 'border-b border-dashed border-gray-200' : ''
            }`}
          >
            {card.image ? (
              <img
                alt={card.title}
                src={card.image}
                width={80}
                height={80}
                className="h-20 w-20 flex-shrink-0 rounded-xl object-cover"
              />
            ) : (
              <div className="h-20 w-20 flex-shrink-0 rounded-xl bg-gray-100" />
            )}
            <div className="flex flex-col justify-center">
              <p className="text-sm font-semibold leading-snug text-gray-900 hover:text-primary">
                {card.title}
              </p>
              <p className="mt-1 text-sm font-bold text-primary">
                {card.originalPrice > card.price ? (
                  <span className="inline-flex items-baseline gap-1.5">
                    <span className="text-xs font-medium text-gray-400 line-through">
                      {formatStartingPrice(card.originalPrice, card.currency).replace(/^Start from\s/, '')}
                    </span>
                    <span>{formatStartingPrice(card.price, card.currency)}</span>
                  </span>
                ) : (
                  formatStartingPrice(card.price, card.currency)
                )}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default function ToursFilterSidebar({
  facets,
  priceRange,
  selectedReviews = [],
  selectedDurations = [],
  onPriceChange,
  onReviewsChange,
  onDurationsChange,
  onReset,
}) {
  const priceMin = facets?.price?.min ?? 0;
  const priceMax = facets?.price?.max ?? 300;
  const [price, setPrice] = useState([
    priceRange?.[0] ?? priceMin,
    priceRange?.[1] ?? priceMax,
  ]);

  useEffect(() => {
    setPrice([
      priceRange?.[0] ?? priceMin,
      priceRange?.[1] ?? priceMax,
    ]);
  }, [priceRange, priceMin, priceMax]);

  const durationOptions = facets?.duration_buckets?.length
    ? facets.duration_buckets
    : [];

  const toggleReview = (count) => {
    const next = selectedReviews.includes(count)
      ? selectedReviews.filter((c) => c !== count)
      : [...selectedReviews, count];
    onReviewsChange?.(next);
  };

  const toggleDuration = (key) => {
    const next = selectedDurations.includes(key)
      ? selectedDurations.filter((d) => d !== key)
      : [...selectedDurations, key];
    onDurationsChange?.(next);
  };

  return (
    <aside className="flex w-full flex-col gap-6 lg:w-72 lg:shrink-0">
      {(selectedReviews.length > 0 || selectedDurations.length > 0 || price[0] > priceMin || price[1] < priceMax) && (
        <button
          type="button"
          onClick={onReset}
          className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:border-primary/40 hover:text-primary"
        >
          Clear filters
        </button>
      )}

      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-900">
          Filter by Price
        </h3>
        <RangeSlider
          min={priceMin}
          max={priceMax}
          value={price}
          onChange={(next) => {
            setPrice(next);
            onPriceChange?.(next);
          }}
        />
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-900">Reviews</h3>
        <ReviewsFilter selected={selectedReviews} onToggle={toggleReview} />
      </div>

      {durationOptions.length > 0 && (
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-semibold text-gray-900">Duration</h3>
          <CheckboxFilter
            options={durationOptions}
            selected={selectedDurations}
            onToggle={toggleDuration}
          />
        </div>
      )}

      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-semibold text-gray-900">
          Top Rated Tours
        </h3>
        <TopRatedTours tours={facets?.top_rated ?? []} />
      </div>
    </aside>
  );
}
