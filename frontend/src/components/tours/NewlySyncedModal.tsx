'use client';

import { useState } from 'react';
import {
  IconX,
  IconLoader2,
  IconSparkles,
  IconMapPin,
  IconPlayerPlay,
} from '@tabler/icons-react';
import { resolveStorageUrl } from '@/utils/storageUrl';

function formatCurrency(value) {
  return `$${Number(value ?? 0).toFixed(2)}`;
}

function NewlySyncedList({ tours, meta, initialSelectedIds, onSubmit, onDismiss, isSubmitting, isDismissing }) {
  const [selectedIds, setSelectedIds] = useState(initialSelectedIds);

  const selectableIds = tours.map((tour) => tour.id);
  const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selectedIds.includes(id));
  const selectedCount = selectedIds.length;

  const onToggle = (id) => {
    setSelectedIds((current) => (
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    ));
  };

  const onToggleAll = (ids, checked) => {
    setSelectedIds(checked ? ids : []);
  };

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-base font-semibold text-gray-900">
            <IconSparkles className="h-5 w-5 text-primary" />
            {tours.length} new {tours.length === 1 ? 'item' : 'items'} synced from Bókun
          </p>
          <p className="mt-1.5 text-sm text-gray-500">
            New tours were saved as drafts. Select the ones you want to publish on the site now —
            you can activate the rest later from the tours list.
          </p>
          {meta?.last_sync_updated > 0 && (
            <p className="mt-1 text-xs text-gray-400">
              {meta.last_sync_updated} existing item{meta.last_sync_updated === 1 ? ' was' : 's were'} updated.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close"
          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
        >
          <IconX className="h-5 w-5" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 border-b border-gray-100 bg-gray-50/70 px-5 py-2.5">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-gray-700">
          <input
            type="checkbox"
            checked={allSelected}
            disabled={selectableIds.length === 0}
            onChange={(e) => onToggleAll(selectableIds, e.target.checked)}
            className="h-4 w-4 cursor-pointer rounded border-gray-300 text-primary focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-40"
          />
          Select all
        </label>
        <span className="text-xs text-gray-500">{selectedCount} selected</span>
      </div>

      <ul className="max-h-[min(50vh,420px)] divide-y divide-gray-100 overflow-y-auto">
        {tours.map((tour) => {
          const checked = selectedIds.includes(tour.id);

          return (
            <li key={tour.id} className="flex gap-3 px-5 py-3.5">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(tour.id)}
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-gray-300 text-primary focus:ring-primary/30"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-900">{tour.title}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                  <IconMapPin className="h-3.5 w-3.5 shrink-0" />
                  {tour.location || 'No location'}
                  <span className="text-gray-300">·</span>
                  {formatCurrency(tour.price ?? tour.from_price)}
                </p>
              </div>
              {tour.image && (
                <img
                  src={resolveStorageUrl(tour.image)}
                  alt=""
                  className="h-12 w-16 shrink-0 rounded-lg object-cover"
                />
              )}
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col-reverse gap-2 border-t border-gray-100 px-5 py-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onDismiss}
          disabled={isDismissing}
          className="rounded-lg px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 disabled:opacity-60"
        >
          {isDismissing ? 'Saving…' : 'Keep as drafts'}
        </button>
        <button
          type="button"
          onClick={() => onSubmit(selectedIds)}
          disabled={selectedCount === 0 || isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? <IconLoader2 className="h-4 w-4 animate-spin" /> : <IconPlayerPlay className="h-4 w-4" />}
          Activate {selectedCount || ''} on site
        </button>
      </div>
    </>
  );
}

export default function NewlySyncedModal({
  open,
  tours = [],
  meta,
  isLoading,
  isSubmitting,
  isDismissing,
  onSubmit,
  onDismiss,
}) {
  if (!open) return null;

  const initialSelectedIds = tours.map((tour) => tour.id);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={onDismiss} aria-hidden />
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 px-6 py-16 text-sm text-gray-500">
            <IconLoader2 className="h-5 w-5 animate-spin text-primary" />
            Loading new tours…
          </div>
        ) : tours.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-gray-500">
            No new tours to show.
            <button type="button" onClick={onDismiss} className="mt-4 block w-full rounded-lg bg-gray-100 py-2 font-medium text-gray-700">
              Close
            </button>
          </div>
        ) : (
          <NewlySyncedList
            tours={tours}
            meta={meta}
            initialSelectedIds={initialSelectedIds}
            onSubmit={onSubmit}
            onDismiss={onDismiss}
            isSubmitting={isSubmitting}
            isDismissing={isDismissing}
          />
        )}
      </div>
    </div>
  );
}
