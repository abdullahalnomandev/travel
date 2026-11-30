'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { createPortal } from 'react-dom';
import {
  IconMapOff,
  IconMapPin,
  IconMaximize,
  IconMinimize,
  IconPencil,
  IconX,
} from '@tabler/icons-react';
import MapPointModal from '@/components/tours/MapPointModal';

const GoogleMapView = dynamic(() => import('@/components/common/google-map-view'), { ssr: false });

const HAS_MAPS_KEY = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);
const PLACE_ZOOM = 10;

/** Points are numbered by position, mirroring the itinerary step numbering. */
function numbered(points) {
  return points.map((point, index) => ({ ...point, number: index + 1 }));
}

function MapSurface({
  place,
  points,
  onMapClick,
  onPointClick,
  activeNumber,
  focusNumber,
  onPointHover,
  showSearch = false,
}) {
  return (
    <GoogleMapView
      place={place}
      zoom={PLACE_ZOOM}
      points={points}
      onMapClick={onMapClick}
      onPointClick={onPointClick}
      onPointHover={onPointHover}
      activePointNumber={activeNumber}
      focusPointNumber={focusNumber}
      showSearch={showSearch}
      showHoverCard
    />
  );
}

/**
 * Itinerary map for the tour form: click the map to drop a numbered pin, then
 * name it, describe it and give it an image.
 */
export default function ItineraryMapEditor({
  label = 'Itinerary map',
  place,
  points = [],
  onChange,
  height = 320,
}) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [focused, setFocused] = useState(null);

  const list = numbered(points);

  // `title` arrives when the point came from a place search, so the name is
  // already filled in.
  const addPoint = ({ lat, lng, title = '' }) => {
    setEditing({ lat, lng, title, description: '', image: '', number: list.length + 1, isNew: true });
  };

  const savePoint = (values) => {
    if (!editing) return;

    const lat = values.lat ?? editing.lat;
    const lng = values.lng ?? editing.lng;
    const { lat: _lat, lng: _lng, ...fields } = values;

    if (editing.isNew) {
      onChange([...points, { lat, lng, ...fields }]);
    } else {
      onChange(points.map((point, index) => (
        index === editing.number - 1 ? { ...point, lat, lng, ...fields } : point
      )));
    }

    setEditing(null);
  };

  const deletePoint = () => {
    if (!editing || editing.isNew) return;

    onChange(points.filter((_, index) => index !== editing.number - 1));
    setEditing(null);
  };

  // Place search is only offered full screen, where there is room for it.
  const renderMap = (withSearch) => (
    <MapSurface
      place={place}
      points={list}
      onMapClick={addPoint}
      onPointClick={(point) => setEditing({ ...point, isNew: false })}
      onPointHover={(point) => setHovered(point?.number ?? hovered)}
      activeNumber={hovered}
      focusNumber={focused}
      showSearch={withSearch}
    />
  );

  const addManually = () => addPoint({ lat: '', lng: '' });

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label className="block text-xs font-semibold text-gray-600">
          {label}
          {HAS_MAPS_KEY ? (
            <span className="ml-2 font-normal text-gray-400">click the map to add a point</span>
          ) : (
            <span className="ml-2 font-normal text-gray-400">add coordinates manually</span>
          )}
        </label>
        {HAS_MAPS_KEY ? (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-600 transition hover:border-primary hover:text-primary"
          >
            <IconMaximize className="h-3.5 w-3.5" />
            Full screen
          </button>
        ) : (
          <button
            type="button"
            onClick={addManually}
            className="text-xs font-semibold text-primary"
          >
            + Add map point
          </button>
        )}
      </div>

      {HAS_MAPS_KEY ? (
        <div
          className="overflow-hidden rounded-2xl border border-black/5 bg-gray-50 shadow-[0_10px_28px_-20px_rgba(15,23,42,0.4)]"
          style={{ height }}
        >
          {renderMap(false)}
        </div>
      ) : (
        <div
          className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-4 text-center text-sm text-gray-400"
          style={{ height }}
        >
          <IconMapOff className="h-5 w-5" />
          <p className="font-medium text-gray-500">Map not configured</p>
          <p className="max-w-md text-xs leading-relaxed">
            Set <code className="text-[11px] text-gray-600">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> in{' '}
            <code className="text-[11px] text-gray-600">.env.local</code> to use the interactive map.
            You can still add stops with latitude and longitude below.
          </p>
          <button
            type="button"
            onClick={addManually}
            className="mt-1 text-xs font-semibold text-primary"
          >
            + Add map point
          </button>
        </div>
      )}

      {list.length > 0 ? (
        <ul className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {list.map((point) => (
            <li key={point.number}>
              <button
                type="button"
                onClick={() => setEditing({ ...point, isNew: false })}
                onMouseEnter={() => {
                  setHovered(point.number);
                  setFocused(point.number);
                }}
                className={`flex h-[56px] w-full items-center gap-2 overflow-hidden rounded-xl border px-2.5 py-2 text-left transition-all duration-300 ease-out ${
                  hovered === point.number
                    ? '-translate-y-0.5 border-primary/40 bg-white shadow-[0_10px_22px_-16px_rgba(15,23,42,0.45)]'
                    : 'border-black/5 bg-white hover:-translate-y-0.5 hover:border-primary/30'
                }`}
              >
                {point.image ? (
                  <span className="h-8 w-8 shrink-0 overflow-hidden rounded-lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={point.image} alt="" className="h-full w-full object-cover" />
                  </span>
                ) : (
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white transition-colors duration-300 ${
                      'bg-gray-900'
                    }`}
                  >
                    {point.number}
                  </span>
                )}

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-semibold leading-tight text-gray-900">
                    {point.title || `Point ${point.number}`}
                  </span>
                  {point.description ? (
                    <span className="mt-0.5 block truncate text-[10px] leading-[1.4] text-gray-400">
                      {point.description}
                    </span>
                  ) : null}
                </span>
                <IconPencil className="h-3 w-3 shrink-0 text-gray-400" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-400">
          <IconMapPin className="h-3.5 w-3.5" />
          {HAS_MAPS_KEY
            ? 'No points yet — click anywhere on the map to add the first one.'
            : 'No points yet — use “Add map point” to enter coordinates.'}
        </p>
      )}

      {HAS_MAPS_KEY && expanded && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[200] flex flex-col bg-black/80 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-white sm:px-6">
            <p className="min-w-0 truncate text-sm font-semibold">
              {label}
              <span className="ml-2 font-normal text-white/70">
                {list.length} point{list.length === 1 ? '' : 's'} · click the map to add
              </span>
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
            {renderMap(true)}
          </div>
        </div>,
        document.body,
      )}

      <MapPointModal
        point={editing}
        onCancel={() => setEditing(null)}
        onSave={savePoint}
        onDelete={deletePoint}
        allowEditCoords={!HAS_MAPS_KEY}
      />
    </div>
  );
}
