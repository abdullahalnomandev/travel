'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { IconMapPin, IconPhoto, IconTrash, IconX } from '@tabler/icons-react';

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function parseCoord(value) {
  const n = Number.parseFloat(String(value).trim());

  return Number.isFinite(n) ? n : null;
}

function PointForm({ point, onCancel, onSave, onDelete, allowEditCoords = false }) {
  const [title, setTitle] = useState(point.title || '');
  const [description, setDescription] = useState(point.description || '');
  const [image, setImage] = useState(point.image || '');
  const [lat, setLat] = useState(String(point.lat ?? ''));
  const [lng, setLng] = useState(String(point.lng ?? ''));
  const [error, setError] = useState('');

  const pickImage = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (file.size > 4 * 1024 * 1024) {
      setError('Image must be 4MB or smaller.');
      return;
    }

    setError('');
    setImage(await readAsDataUrl(file));
  };

  return (
    <div className="fixed inset-0 z-[210] flex items-center justify-center px-4 py-6">
      <div onClick={onCancel} className="fixed inset-0 bg-black/50 backdrop-blur-sm" />

      <div className="relative flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
                {point.number}
              </span>
              {point.isNew ? 'New map point' : `Map point ${point.number}`}
            </p>
            {!allowEditCoords ? (
              <p className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                <IconMapPin className="h-3.5 w-3.5" />
                {Number(point.lat).toFixed(5)}, {Number(point.lng).toFixed(5)}
              </p>
            ) : (
              <p className="mt-1 text-xs text-gray-400">Enter coordinates from Google Maps or your GPS.</p>
            )}
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <IconX className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {allowEditCoords ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600">Latitude</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="e.g. 51.50735"
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600">Longitude</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="e.g. -0.12776"
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>
            </div>
          ) : null}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">Name</label>
            <input
              type="text"
              value={title}
              autoFocus
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Colosseum meeting point"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What happens at this stop?"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">Image</label>
            {image ? (
              <div className="relative overflow-hidden rounded-xl border border-gray-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt={title || 'Map point'} className="h-36 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImage('')}
                  aria-label="Remove image"
                  className="absolute right-2 top-2 rounded-lg bg-black/60 p-1.5 text-white transition hover:bg-black/80"
                >
                  <IconTrash className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-200 bg-gray-50/70 text-xs text-gray-400 transition hover:border-primary/40 hover:text-primary">
                <IconPhoto className="h-5 w-5" />
                Choose an image
                <input type="file" accept="image/*" onChange={pickImage} className="hidden" />
              </label>
            )}
            {error ? <p className="mt-1.5 text-xs text-red-500">{error}</p> : null}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-gray-100 px-5 py-4">
          {point.isNew ? (
            <span />
          ) : (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-500 transition hover:text-red-600"
            >
              <IconTrash className="h-4 w-4" />
              Delete point
            </button>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const payload = {
                  title: title.trim(),
                  description: description.trim(),
                  image,
                };

                if (allowEditCoords) {
                  const nextLat = parseCoord(lat);
                  const nextLng = parseCoord(lng);

                  if (nextLat === null || nextLat < -90 || nextLat > 90) {
                    setError('Enter a valid latitude between -90 and 90.');
                    return;
                  }

                  if (nextLng === null || nextLng < -180 || nextLng > 180) {
                    setError('Enter a valid longitude between -180 and 180.');
                    return;
                  }

                  setError('');
                  onSave({ ...payload, lat: nextLat, lng: nextLng });
                  return;
                }

                setError('');
                onSave(payload);
              }}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Save point
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MapPointModal({
  point,
  onCancel,
  onSave,
  onDelete,
  allowEditCoords = false,
}) {
  if (!point || typeof document === 'undefined') return null;

  // Portalled to <body> so its z-index competes with the full-screen map overlay
  // instead of being trapped inside the form drawer's stacking context.
  return createPortal(
    // Keyed so each pin opens with its own values rather than the previous pin's.
    <PointForm
      key={`${point.number}-${point.lat}-${point.lng}`}
      point={point}
      onCancel={onCancel}
      onSave={onSave}
      onDelete={onDelete}
      allowEditCoords={allowEditCoords}
    />,
    document.body,
  );
}
