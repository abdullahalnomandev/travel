'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { IconMapPin } from '@tabler/icons-react';

const GoogleMapView = dynamic(() => import('@/components/common/google-map-view'), { ssr: false });

const HAS_MAPS_KEY = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);

function summarize(text, limit = 90) {
  const plain = String(text || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

  if (!plain) return '';

  return plain.length > limit ? `${plain.slice(0, limit).trimEnd()}…` : plain;
}

/**
 * Itinerary map on the public tour page.
 *
 * Full width, opens centred on every point, and hovering a pin (or a card
 * below it) shows that point's name, image and description summary.
 */
export default function TourItineraryMap({ tour }) {
  const points = Array.isArray(tour?.map_points) ? tour.map_points : [];
  const [activeNumber, setActiveNumber] = useState(null);
  // Separate from `activeNumber`: panning only follows a deliberate action, so
  // hovering a pin never yanks the map out from under the cursor.
  const [focusNumber, setFocusNumber] = useState(null);

  const focusOn = (number) => {
    setActiveNumber(number);
    setFocusNumber(number);
  };

  if (!HAS_MAPS_KEY || points.length === 0) return null;

  return (
    <section className="mt-12 w-full">
      <div className="mb-5">
        <h3 className="text-[24px] font-bold leading-tight text-[#111111]">Itinerary Map</h3>
        <p className="mt-1 text-[13px] text-[#777777]">
          {points.length} stop{points.length === 1 ? '' : 's'} along the way — hover a point to see the details.
        </p>
      </div>

      <div className="h-[420px] w-full overscroll-contain overflow-hidden rounded-3xl border border-black/5 bg-[#f4f4f5] shadow-[0_18px_48px_-24px_rgba(15,23,42,0.35)] sm:h-[480px]">
        <GoogleMapView
          place={tour?.location}
          points={points}
          activePointNumber={activeNumber}
          focusPointNumber={focusNumber}
          showHoverCard
          onPointHover={(point) => setActiveNumber(point?.number ?? activeNumber)}
          onPointClick={(point) => focusOn(point.number)}
        />
      </div>

      <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {points.map((point) => {
          const active = activeNumber === point.number;

          return (
            <li key={point.number}>
              <button
                type="button"
                onClick={() => focusOn(point.number)}
                onMouseEnter={() => focusOn(point.number)}
                onFocus={() => focusOn(point.number)}
                className={`group flex h-[64px] w-full items-center gap-3 overflow-hidden rounded-xl border p-2 text-left transition-all duration-300 ease-out ${
                  active
                    ? '-translate-y-0.5 border-primary/40 bg-white shadow-[0_10px_24px_-16px_rgba(15,23,42,0.45)]'
                    : 'border-black/5 bg-white hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_10px_24px_-18px_rgba(15,23,42,0.35)]'
                }`}
              >
                {point.image ? (
                  <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={point.image}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  </span>
                ) : (
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg transition-colors duration-300 ${
                      active ? 'bg-primary/10 text-primary' : 'bg-[#f4f4f5] text-[#c4c4c4]'
                    }`}
                  >
                    <IconMapPin className="h-4 w-4" />
                  </span>
                )}

                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold transition-colors duration-300 ${
                        active ? 'bg-gray-900 text-white' : 'bg-gray-700 text-white'
                      }`}
                    >
                      {point.number}
                    </span>
                    <span className="truncate text-[13px] font-bold text-[#111111]">
                      {point.title || `Point ${point.number}`}
                    </span>
                  </span>
                  {point.description ? (
                    <span className="mt-0.5 block truncate text-[11px] leading-[1.5] text-[#8a8a8a]">
                      {summarize(point.description)}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
