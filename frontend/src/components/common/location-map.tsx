'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import {
  IconMapPin,
  IconMapOff,
  IconMaximize,
  IconMinimize,
  IconX,
} from '@tabler/icons-react';

// The Maps JS API touches `window`, so it only loads in the browser.
const GoogleMapView = dynamic(() => import('@/components/common/google-map-view'), {
  ssr: false,
});

const HAS_MAPS_KEY = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);

/** Place level: close enough to place the tour, before POI labels appear. */
const PLACE_ZOOM = 10;

/**
 * Google map for a place name or address.
 *
 * Rendered through the Maps JavaScript API so business / community POI labels
 * can be styled off. It needs NEXT_PUBLIC_GOOGLE_MAPS_API_KEY; without one the
 * component says the map is not configured rather than showing a fallback.
 */
export default function LocationMap({
  query,
  label,
  title = 'Location map',
  height = 280,
  emptyMessage = 'Add a destination to preview it on the map.',
  notConfiguredMessage = 'Map not configured',
  className = '',
}) {
  const [expanded, setExpanded] = useState(false);
  const place = String(query || '').trim();
  const canShowMap = HAS_MAPS_KEY && Boolean(place);

  // Escape closes the expanded map, and the page must not scroll behind it.
  useEffect(() => {
    if (!expanded) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setExpanded(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [expanded]);

  const header = label ? (
    <div className="mb-1.5 flex items-center justify-between gap-3">
      <label className="block text-xs font-semibold text-gray-600">{label}</label>
      <button
        type="button"
        onClick={() => setExpanded(true)}
        disabled={!canShowMap}
        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-600 transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
      >
        <IconMaximize className="h-3.5 w-3.5" />
        Full screen
      </button>
    </div>
  ) : null;

  return (
    <div className={className}>
      {header}

      {!HAS_MAPS_KEY ? (
        <div
          className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-4 text-center text-sm text-gray-400"
          style={{ height }}
        >
          <IconMapOff className="h-5 w-5" />
          {notConfiguredMessage}
        </div>
      ) : place ? (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50" style={{ height }}>
          <GoogleMapView place={place} zoom={PLACE_ZOOM} />
        </div>
      ) : (
        <div
          className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-4 text-center text-sm text-gray-400"
          style={{ height }}
        >
          <IconMapPin className="h-5 w-5" />
          {emptyMessage}
        </div>
      )}

      {expanded && canShowMap && typeof document !== 'undefined' && createPortal(
        // Above the tour form drawer (z-70) so it covers the whole screen.
        <div className="fixed inset-0 z-[200] flex flex-col bg-black/80 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-white sm:px-6">
            <p className="min-w-0 truncate text-sm font-semibold">
              {label || title}
              <span className="ml-2 font-normal text-white/70">{place}</span>
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                <IconMinimize className="h-3.5 w-3.5" />
                Exit full screen
              </button>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close map"
                className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <IconX className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-hidden bg-gray-100 sm:mx-6 sm:mb-6 sm:rounded-2xl">
            <GoogleMapView place={place} zoom={PLACE_ZOOM} />
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
