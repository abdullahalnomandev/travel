'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import {
  IconClock,
  IconGripVertical,
  IconHourglass,
  IconMapPin,
  IconPhoto,
  IconPlus,
  IconTag,
  IconUsers,
  IconX,
  IconBrandYoutube,
  IconStar,
} from '@tabler/icons-react';
import Link from 'next/link';
import BokunDiscountCheckoutAlert from '@/components/tours/BokunDiscountCheckoutAlert';
import {
  TOUR_DISCOUNT_MAX_PERCENT,
  tourDiscountFieldError,
} from '@/utils/tourAdmin';
import RichTextEditor from '@/components/common/rich-text-editor';
import ItineraryMapEditor from '@/components/tours/ItineraryMapEditor';
import { isValidYoutubeUrl, youtubeUrlFromMediaItem, youtubeThumbnailFromUrl } from '@/lib/tours/tour-gallery-slides';

function FieldLabel({ children }) {
  return <label className="mb-1.5 block text-xs font-semibold text-gray-600">{children}</label>;
}

const MEDIA_ADD_MODAL_SHELL =
  'relative flex w-full max-w-[28rem] min-h-[19.5rem] flex-col rounded-[1.75rem] bg-white px-8 py-7 shadow-2xl';

function galleryImageMatchesCover(itemUrl, coverUrl) {
  if (!itemUrl || !coverUrl) return false;
  if (itemUrl === coverUrl) return true;
  try {
    const a = itemUrl.split('?')[0];
    const b = coverUrl.split('?')[0];
    return a === b || a.endsWith(b) || b.endsWith(a);
  } catch {
    return false;
  }
}

function reorderGalleryItems(items, fromIndex, toIndex) {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return items;
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

function galleryItemKey(item) {
  if (item?.id) return `gallery-id-${item.id}`;
  if (item?.type === 'youtube') {
    return `gallery-yt-${String(item.youtubeUrl || '').slice(-48)}`;
  }
  const src = typeof item?.image === 'string' ? item.image : '';
  return `gallery-img-${src.slice(-64)}`;
}

function mediaThumb(item) {
  if (item?.type === 'youtube') {
    return youtubeThumbnailFromUrl(item.youtubeUrl || '') || '';
  }
  return item?.image || '';
}

function mediaListFingerprint(items) {
  if (!Array.isArray(items)) return '';
  return items
    .map((item) => {
      if (item?.type === 'youtube') {
        return `yt:${String(item.youtubeUrl ?? item.youtube_url ?? '').trim()}`;
      }
      return `img:${item?.id ?? 'n'}:${String(item?.image ?? '').slice(-48)}`;
    })
    .join('|');
}

function MediaGallery({ value = [], onChange, coverUrl = '', onSetCover }) {
  const inputRef = useRef(null);
  const gridRef = useRef(null);
  const pendingFlipRef = useRef(null);
  const orderRef = useRef(value);
  const draggingIndexRef = useRef(null);
  const ghostElRef = useRef(null);
  const ghostMetaRef = useRef(null);
  const flipBusyRef = useRef(false);
  const [orderedItems, setOrderedItems] = useState(value);
  const [dragOver, setDragOver] = useState(null);
  const [draggingIndex, setDraggingIndex] = useState(null);
  const dragOverRef = useRef(null);

  useEffect(() => {
    if (draggingIndex !== null) return;
    const incoming = mediaListFingerprint(value);
    const local = mediaListFingerprint(orderRef.current);
    if (incoming === local) return;
    const localCount = orderRef.current?.length ?? 0;
    const incomingCount = value?.length ?? 0;
    if (incomingCount < localCount) return;
    orderRef.current = value;
    setOrderedItems(value);
  }, [value, draggingIndex]);

  const resolveOverIndex = (clientX, clientY) => {
    const el = document.elementFromPoint(clientX, clientY);
    const tile = el?.closest('[data-gallery-index]');
    if (!tile || !gridRef.current?.contains(tile)) return draggingIndexRef.current;

    const idx = Number.parseInt(tile.getAttribute('data-gallery-index') ?? '', 10);
    if (!Number.isFinite(idx)) return draggingIndexRef.current;

    // Empty drop slot — keep current position (avoids back-and-forth shaking).
    if (!tile.hasAttribute('data-gallery-item-key')) {
      return draggingIndexRef.current;
    }

    return idx;
  };

  const updateGhostPosition = (clientX, clientY) => {
    const meta = ghostMetaRef.current;
    const node = ghostElRef.current;
    if (!meta || !node) return;
    node.style.transform = `translate3d(${clientX - meta.offsetX}px, ${clientY - meta.offsetY}px, 0)`;
  };

  const endDrag = () => {
    if (draggingIndexRef.current === null) return;
    onChange(orderRef.current);
    gridRef.current?.querySelectorAll('[data-gallery-item-key]').forEach((el) => {
      el.style.transition = '';
      el.style.transform = '';
    });
    draggingIndexRef.current = null;
    dragOverRef.current = null;
    ghostMetaRef.current = null;
    flipBusyRef.current = false;
    setDraggingIndex(null);
    setDragOver(null);
  };

  const captureGalleryRects = () => {
    const map = new Map();
    gridRef.current?.querySelectorAll('[data-gallery-item-key]').forEach((el) => {
      const key = el.getAttribute('data-gallery-item-key');
      if (key) map.set(key, el.getBoundingClientRect());
    });
    return map;
  };

  const moveDragToIndex = (toIndex) => {
    const fromIndex = draggingIndexRef.current;
    if (fromIndex === null || toIndex === null || toIndex === fromIndex || flipBusyRef.current) {
      return;
    }

    let target = toIndex;
    if (Math.abs(target - fromIndex) > 1) {
      target = fromIndex + (target > fromIndex ? 1 : -1);
    }
    if (target === fromIndex) return;

    pendingFlipRef.current = captureGalleryRects();
    const next = reorderGalleryItems(orderRef.current, fromIndex, target);
    orderRef.current = next;
    dragOverRef.current = target;
    draggingIndexRef.current = target;
    flipBusyRef.current = true;
    flushSync(() => {
      setOrderedItems(next);
      setDraggingIndex(target);
      setDragOver(target);
    });
  };

  useLayoutEffect(() => {
    const prev = pendingFlipRef.current;
    if (!prev || !gridRef.current) return;
    pendingFlipRef.current = null;

    let animating = 0;
    gridRef.current.querySelectorAll('[data-gallery-item-key]').forEach((el) => {
      const key = el.getAttribute('data-gallery-item-key');
      const first = key ? prev.get(key) : null;
      if (!first) return;
      const last = el.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

      animating += 1;
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      el.style.transition = 'transform 0s';

      requestAnimationFrame(() => {
        el.style.transition = 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = 'translate3d(0, 0, 0)';
        const onDone = () => {
          el.removeEventListener('transitionend', onDone);
          animating -= 1;
          if (animating <= 0) flipBusyRef.current = false;
        };
        el.addEventListener('transitionend', onDone);
      });
    });

    if (animating === 0) flipBusyRef.current = false;
  }, [orderedItems]);

  useEffect(() => {
    if (draggingIndex === null) return undefined;

    let frame = 0;
    let nextX = 0;
    let nextY = 0;

    const onPointerMove = (e) => {
      nextX = e.clientX;
      nextY = e.clientY;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        updateGhostPosition(nextX, nextY);
        const idx = resolveOverIndex(nextX, nextY);
        if (idx !== null && idx !== dragOverRef.current) {
          moveDragToIndex(idx);
        }
      });
    };

    const onPointerUp = () => {
      if (frame) window.cancelAnimationFrame(frame);
      endDrag();
    };

    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerUp);
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = 'none';

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointercancel', onPointerUp);
      document.body.style.userSelect = prevUserSelect;
    };
  }, [draggingIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  const [youtubeInput, setYoutubeInput] = useState('');
  const [youtubeError, setYoutubeError] = useState('');
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [youtubeModalOpen, setYoutubeModalOpen] = useState(false);

  const commitMedia = (media) => {
    orderRef.current = media;
    setOrderedItems(media);
    onChange(media);
  };

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    const next = [...orderRef.current];

    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
      });
      next.push({ id: null, type: 'image', image: dataUrl, alt: '' });
    }

    commitMedia(next);
  };

  const addYoutube = () => {
    const url = youtubeInput.trim();
    if (!url) {
      setYoutubeError('Paste a YouTube URL.');
      return;
    }
    if (!isValidYoutubeUrl(url)) {
      setYoutubeError('Enter a valid YouTube watch, Shorts, or youtu.be link.');
      return;
    }
    const base = orderRef.current;
    const already = base.some((item) => item.type === 'youtube' && item.youtubeUrl === url);
    if (already) {
      setYoutubeError('This video is already in the gallery.');
      return;
    }
    const next = [...base, { id: null, type: 'youtube', youtubeUrl: url }];
    commitMedia(next);
    closeYoutubeModal();
  };

  const closeMediaModal = () => {
    setMediaModalOpen(false);
  };

  const closeYoutubeModal = () => {
    setYoutubeModalOpen(false);
    setYoutubeInput('');
    setYoutubeError('');
  };

  const openMediaModal = () => {
    setYoutubeError('');
    setMediaModalOpen(true);
  };

  const openYoutubeModal = () => {
    setMediaModalOpen(false);
    setYoutubeInput('');
    setYoutubeError('');
    setYoutubeModalOpen(true);
  };

  const renderMediaModals = () => {
    if (typeof document === 'undefined') return null;

    const shell = (
      <>
        {mediaModalOpen ? (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <button
              type="button"
              aria-label="Close"
              onClick={closeMediaModal}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            />
            <div
              className={MEDIA_ADD_MODAL_SHELL}
              role="dialog"
              aria-modal="true"
              aria-labelledby="media-add-modal-title"
            >
              <button
                type="button"
                onClick={closeMediaModal}
                className="absolute right-6 top-6 rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close"
              >
                <IconX className="h-5 w-5" />
              </button>
              <h4 id="media-add-modal-title" className="pr-10 text-xl font-bold text-gray-900">
                Add media
              </h4>
              <p className="mt-2 text-sm text-gray-500">
                Choose a photo upload or paste a YouTube link.
              </p>
              <div className="mt-8 grid flex-1 grid-cols-2 gap-4 content-start">
                <button
                  type="button"
                  onClick={() => {
                    closeMediaModal();
                    inputRef.current?.click();
                  }}
                  className="flex min-h-[8.5rem] flex-col items-center justify-center gap-3 rounded-2xl border border-gray-200 bg-white px-3 py-6 transition hover:border-gray-300 hover:bg-gray-50"
                >
                  <IconPhoto className="h-9 w-9 text-primary" stroke={1.35} />
                  <span className="text-sm font-semibold text-gray-800">Photo file</span>
                </button>
                <button
                  type="button"
                  onClick={openYoutubeModal}
                  className="flex min-h-[8.5rem] flex-col items-center justify-center gap-3 rounded-2xl border border-gray-200 bg-white px-3 py-6 transition hover:border-gray-300 hover:bg-gray-50"
                >
                  <IconBrandYoutube className="h-9 w-9 text-red-500" stroke={1.35} />
                  <span className="text-sm font-semibold text-gray-800">YouTube</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}
        {youtubeModalOpen ? (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <button
              type="button"
              aria-label="Close"
              onClick={closeYoutubeModal}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            />
            <div
              className={MEDIA_ADD_MODAL_SHELL}
              role="dialog"
              aria-modal="true"
              aria-labelledby="youtube-modal-title"
            >
              <button
                type="button"
                onClick={closeYoutubeModal}
                className="absolute right-6 top-6 rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close"
              >
                <IconX className="h-5 w-5" />
              </button>
              <h4 id="youtube-modal-title" className="pr-10 text-xl font-bold text-gray-900">
                Add YouTube video
              </h4>
              <div className="mt-6 flex flex-1 flex-col">
                <FieldLabel>YouTube URL</FieldLabel>
                <input
                  type="text"
                  inputMode="url"
                  autoComplete="off"
                  autoFocus
                  value={youtubeInput}
                  onChange={(e) => {
                    setYoutubeInput(e.target.value);
                    setYoutubeError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addYoutube();
                    }
                  }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
                <p className="mt-2 text-xs text-gray-400">
                  Supports youtube.com, youtu.be, and Shorts links.
                </p>
                {youtubeError ? (
                  <p className="mt-2 text-xs font-medium text-red-500">{youtubeError}</p>
                ) : null}
                <div className="mt-auto grid grid-cols-2 gap-3 pt-8">
                  <button
                    type="button"
                    onClick={closeYoutubeModal}
                    className="rounded-full border border-gray-200 bg-white py-3.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={addYoutube}
                    className="rounded-full bg-primary py-3.5 text-sm font-semibold text-white hover:opacity-90"
                  >
                    Add video
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </>
    );

    return createPortal(shell, document.body);
  };

  return (
    <div>
      <FieldLabel>Media</FieldLabel>
      <p className="mb-2 text-xs text-gray-400">
        Add media, then choose photo or YouTube. Drag to set the order visitors see. Only photos can be the cover.
      </p>
      <div ref={gridRef} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {orderedItems.map((item, index) => {
          if (draggingIndex !== null && index === draggingIndex) {
            return (
              <div
                key="gallery-drag-placeholder"
                data-gallery-index={index}
                className="aspect-video w-full rounded-xl"
                aria-hidden
              />
            );
          }

          const isVideo = item.type === 'youtube';
          const isCover = !isVideo && galleryImageMatchesCover(item.image, coverUrl);
          const stableKey = galleryItemKey(item);
          const thumb = mediaThumb(item);
          return (
            <div
              key={stableKey}
              data-gallery-index={index}
              data-gallery-item-key={stableKey}
              className={`relative cursor-grab overflow-hidden rounded-xl border will-change-transform ${isCover ? 'border-primary ring-2 ring-primary/30' : 'border-gray-200'} ${draggingIndex !== null ? 'touch-none' : ''} active:cursor-grabbing`}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                if (e.target.closest('button')) return;
                if (draggingIndex !== null) return;
                const startIndex = index;
                const tile = e.currentTarget;
                const rect = tile.getBoundingClientRect();
                e.preventDefault();
                orderRef.current = orderedItems;
                dragOverRef.current = startIndex;
                draggingIndexRef.current = startIndex;
                setDragOver(startIndex);
                ghostMetaRef.current = {
                  offsetX: e.clientX - rect.left,
                  offsetY: e.clientY - rect.top,
                  width: rect.width,
                  height: rect.height,
                  thumb,
                  isVideo,
                };
                setDraggingIndex(startIndex);
                requestAnimationFrame(() => {
                  updateGhostPosition(e.clientX, e.clientY);
                });
              }}
            >
              {thumb ? (
                <img
                  src={thumb}
                  alt=""
                  className="aspect-video w-full object-cover pointer-events-none select-none"
                  draggable={false}
                />
              ) : (
                <div className="flex aspect-video w-full items-center justify-center bg-gray-100 text-gray-400">
                  <IconBrandYoutube className="h-8 w-8" />
                </div>
              )}
              <div
                className="pointer-events-none absolute left-2 top-2 z-10 flex items-center rounded-md bg-black/55 px-1 py-0.5 text-white"
                aria-hidden
              >
                <IconGripVertical className="h-4 w-4" />
              </div>
              {isVideo ? (
                <span className="absolute left-2 top-10 inline-flex items-center gap-1 rounded-md bg-red-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
                  <IconBrandYoutube className="h-3 w-3" />
                  Video
                </span>
              ) : null}
              {!isCover ? (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    const removeIndex = orderedItems.indexOf(item);
                    if (removeIndex >= 0) {
                      const next = orderedItems.filter((_, i) => i !== removeIndex);
                      commitMedia(next);
                    }
                  }}
                  className="absolute right-2 top-2 z-10 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                  aria-label="Remove media"
                >
                  <IconX className="h-4 w-4" />
                </button>
              ) : null}
              {isVideo || isCover || onSetCover ? (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-2 pb-1.5 pt-5">
                  {isVideo ? (
                    <span className="block truncate text-center text-[10px] font-medium text-white/90">
                      Available in the gallery
                    </span>
                  ) : isCover ? (
                    <div className="flex justify-center">
                      <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                        <IconStar className="h-3 w-3 shrink-0 fill-current" />
                        Cover photo
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => onSetCover(item.image)}
                      className="block w-full cursor-pointer text-center text-[11px] font-semibold text-white underline underline-offset-2 hover:text-white/90"
                    >
                      Set as cover
                    </button>
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
        <button
          type="button"
          onClick={openMediaModal}
          className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 text-sm text-gray-500 hover:border-primary hover:text-primary"
        >
          <IconPlus className="mb-1 h-5 w-5" />
          Add media
        </button>
      </div>
      {renderMediaModals()}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />
      {draggingIndex !== null && ghostMetaRef.current ? (
        <div
          ref={ghostElRef}
          className="pointer-events-none fixed left-0 top-0 z-[200] overflow-hidden rounded-xl shadow-lg ring-1 ring-black/10"
          style={{
            width: ghostMetaRef.current.width,
            height: ghostMetaRef.current.height,
            transform: 'translate3d(0, 0, 0)',
          }}
        >
          {ghostMetaRef.current.thumb ? (
            <img
              src={ghostMetaRef.current.thumb}
              alt=""
              className="h-full w-full object-cover"
              draggable={false}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gray-100 text-red-500">
              <IconBrandYoutube className="h-10 w-10" />
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function TourForm({
  form,
  onChange,
  onCancel,
  onSubmit,
  isSaving = false,
  categories = [],
  categoryListId = 'tour-category-options',
}) {
  const fromBokun = Boolean(form.fromBokun);
  const showBokunDiscountWarning = fromBokun && Boolean(form.discountType);
  const discountError = tourDiscountFieldError(form);
  const listPriceNum = Number(form.price);
  const flatDiscountMax =
    form.discountType === 'flat' && Number.isFinite(listPriceNum) && listPriceNum > 0
      ? Math.max(0, listPriceNum - 0.01)
      : undefined;
  const updateField = (key, value) => {
    onChange((prev) => ({ ...prev, [key]: value }));
  };

  const applyMediaChange = (media) => {
    flushSync(() => {
      onChange((prev) => {
        const imageRows = media
          .filter((m) => m.type === 'image')
          .map((item) => ({
            id: item.id ?? null,
            image: item.image || '',
            alt: item.alt || '',
          }));
        const ytUrls = media.map((m) => youtubeUrlFromMediaItem(m)).filter(Boolean);
        return {
          ...prev,
          media,
          gallery: imageRows,
          youtubeUrls: ytUrls.length ? ytUrls : [''],
        };
      });
    });
  };
  const adminCategories = categories
    .map((item) => (typeof item === 'string' ? item : item?.name))
    .filter(Boolean);

  const updateHighlight = (index, value) => {
    const next = [...form.highlights];
    next[index] = value;
    updateField('highlights', next);
  };

  const addHighlight = () => updateField('highlights', [...form.highlights, '']);

  const removeHighlight = (index) => {
    const next = form.highlights.filter((_, i) => i !== index);
    updateField('highlights', next.length ? next : ['']);
  };

  const updatePlan = (index, key, value) => {
    const next = [...form.tourPlan];
    next[index] = { ...next[index], [key]: value };
    updateField('tourPlan', next);
  };

  const addPlanStep = () => updateField('tourPlan', [...form.tourPlan, { title: '', details: '' }]);

  const removePlanStep = (index) => {
    const next = form.tourPlan.filter((_, i) => i !== index);
    updateField('tourPlan', next.length ? next : [{ title: '', details: '' }]);
  };

  const updateIncluded = (index, key, value) => {
    const next = [...form.includedItems];
    next[index] = { ...next[index], [key]: value };
    updateField('includedItems', next);
  };

  const addIncluded = () => updateField('includedItems', [...form.includedItems, { text: '', included: true }]);

  const removeIncluded = (index) => {
    const next = form.includedItems.filter((_, i) => i !== index);
    updateField('includedItems', next.length ? next : [{ text: '', included: true }]);
  };

  const addAvailableDate = () => {
    if (!form.newAvailableDate || form.availableDates.includes(form.newAvailableDate)) return;
    updateField('availableDates', [...form.availableDates, form.newAvailableDate].sort());
    updateField('newAvailableDate', '');
  };

  const removeAvailableDate = (date) => {
    updateField('availableDates', form.availableDates.filter((d) => d !== date));
  };

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col"
    >
      <div className="space-y-5">
        {fromBokun && (
          <div className="rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-800">
            Prices, duration, category, location, and live availability are managed in Bókun. Re-sync to update catalog fields. Publish on this site with Draft / Active below.
          </div>
        )}

        <MediaGallery
          value={form.media || []}
          onChange={applyMediaChange}
          coverUrl={form.image}
          onSetCover={(image) => updateField('image', image)}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-gray-600">Card badge (optional)</span>
              {form.promoRibbonText?.trim() ? (
                <button
                  type="button"
                  onClick={() => updateField('promoRibbonText', '')}
                  className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                >
                  Clear
                </button>
              ) : null}
            </div>
            <input
              type="text"
              value={form.promoRibbonText}
              onChange={(e) => updateField('promoRibbonText', e.target.value)}
              placeholder="e.g. Sale, -15%, New"
              maxLength={120}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
            <p className="mt-1.5 text-xs text-gray-400">
              Short label for the top-left corner on listing cards only (not the tour detail page). Example:{" "}
              <span className="font-medium text-gray-500">Sale</span> or{" "}
              <span className="font-medium text-gray-500">New</span>.
            </p>
          </div>
          <div>
            <FieldLabel>Badge color</FieldLabel>
            <div className="flex w-fit max-w-full items-center gap-2">
              <input
                type="color"
                value={form.promoRibbonColor || '#E11D48'}
                onChange={(e) => updateField('promoRibbonColor', e.target.value.toUpperCase())}
                className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-gray-200 bg-white p-0.5"
                aria-label="Badge color"
              />
              <input
                type="text"
                value={form.promoRibbonColor || '#E11D48'}
                onChange={(e) => updateField('promoRibbonColor', e.target.value)}
                placeholder="#E11D48"
                maxLength={7}
                spellCheck={false}
                pattern="^#[0-9A-Fa-f]{6}$"
                className="w-[6.75rem] shrink-0 rounded-xl border border-gray-200 px-2.5 py-2.5 text-sm font-mono uppercase text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
          </div>
        </div>

        <div>
          <FieldLabel>Tour title</FieldLabel>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => updateField('title', e.target.value)}
            placeholder="e.g. Serengeti Safari Adventure"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel>Destination{fromBokun ? ' (from Bókun)' : ''}</FieldLabel>
            <div className="relative">
              <IconMapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                required={!fromBokun}
                value={form.destination}
                onChange={(e) => updateField('destination', e.target.value)}
                placeholder="City, Country"
                disabled={fromBokun}
                className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-3.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
          </div>
          <div>
            <FieldLabel>Category{fromBokun ? ' (from Bókun)' : ''}</FieldLabel>
            <div className="relative">
              <IconTag className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              {fromBokun ? (
                <input
                  type="text"
                  value={form.category || '—'}
                  disabled
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-3.5 text-sm text-gray-500 outline-none"
                />
              ) : (
                <>
                  <input
                    type="text"
                    list={categoryListId}
                    value={form.category}
                    onChange={(e) => updateField('category', e.target.value)}
                    placeholder="e.g. City Tour"
                    className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-3.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                  <datalist id={categoryListId}>
                    {adminCategories.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <FieldLabel>From price ($){fromBokun ? ' (from Bókun)' : ''}</FieldLabel>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={form.price}
                onChange={(e) => updateField('price', e.target.value)}
                placeholder="149.00"
                disabled={fromBokun}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>
            <div>
              <FieldLabel>Discount type</FieldLabel>
              <select
                value={form.discountType || ''}
                onChange={(e) => {
                  const nextType = e.target.value;
                  onChange((prev) => ({
                    ...prev,
                    discountType: nextType,
                    discountValue: nextType ? prev.discountValue : '',
                  }));
                }}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
              >
                <option value="">No discount</option>
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat amount ($)</option>
              </select>
            </div>
            <div>
              <FieldLabel>
                {form.discountType === 'flat' ? 'Discount amount ($)' : 'Discount value'}
              </FieldLabel>
              <input
                type="number"
                min="0"
                max={
                  form.discountType === 'percentage'
                    ? TOUR_DISCOUNT_MAX_PERCENT
                    : flatDiscountMax
                }
                step={form.discountType === 'flat' ? '0.01' : '1'}
                value={form.discountValue}
                onChange={(e) => updateField('discountValue', e.target.value)}
                placeholder={form.discountType === 'flat' ? '20.00' : '10'}
                disabled={!form.discountType}
                aria-invalid={discountError ? true : undefined}
                className={`h-9 w-full rounded-lg border px-3 py-1.5 text-sm leading-tight text-gray-900 outline-none transition focus:ring-2 focus:ring-primary/10 disabled:bg-gray-50 disabled:text-gray-500 ${
                  discountError
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500/10'
                    : 'border-gray-200 focus:border-primary focus:ring-primary/10'
                }`}
              />
              {discountError ? (
                <p className="mt-1 text-[11px] font-normal leading-snug text-red-600">{discountError}</p>
              ) : null}
              {!discountError &&
              form.discountType &&
              Number(form.price) > 0 &&
              Number(form.discountValue) > 0 ? (
                <p className="mt-1.5 text-xs text-gray-500">
                  Shoppers see{' '}
                  <span className="line-through">${Number(form.price).toFixed(2)}</span>
                  {' '}
                  <span className="font-semibold text-gray-800">
                    $
                    {(
                      form.discountType === 'percentage'
                        ? Number(form.price) *
                          (1 - Math.min(TOUR_DISCOUNT_MAX_PERCENT, Number(form.discountValue)) / 100)
                        : Math.max(0, Number(form.price) - Number(form.discountValue))
                    ).toFixed(2)}
                  </span>
                  . Updates automatically when Bókun refreshes the from price.
                </p>
              ) : null}
              {form.discountType === 'percentage' && !discountError ? (
                <p className="mt-1 text-[11px] text-gray-400">1–{TOUR_DISCOUNT_MAX_PERCENT}%</p>
              ) : null}
              {form.discountType === 'flat' &&
              !discountError &&
              flatDiscountMax != null ? (
                <p className="mt-1 text-[11px] text-gray-400">
                  Must be less than ${listPriceNum.toFixed(2)} (from price).
                </p>
              ) : null}
            </div>
          </div>

          {showBokunDiscountWarning ? <BokunDiscountCheckoutAlert /> : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <FieldLabel>Duration{fromBokun ? ' (from Bókun)' : ''}</FieldLabel>
              <div className="relative">
                <IconClock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  required
                  value={form.duration}
                  onChange={(e) => updateField('duration', e.target.value)}
                  placeholder="e.g. 4 days"
                  disabled={fromBokun}
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-3.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:bg-gray-50 disabled:text-gray-500"
                />
              </div>
            </div>
            <div>
              <FieldLabel>Max guests{fromBokun ? ' (from Bókun)' : ''}</FieldLabel>
              <div className="relative">
                <IconUsers className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="number"
                  min="1"
                  required
                  value={form.maxGuests}
                  onChange={(e) => updateField('maxGuests', e.target.value)}
                  placeholder="12"
                  disabled={fromBokun}
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-3.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:bg-gray-50 disabled:text-gray-500"
                />
              </div>
            </div>
            <div>
              <FieldLabel>Cancellation (hours)</FieldLabel>
              <div className="relative">
                <IconHourglass className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="number"
                  min="0"
                  required
                  value={form.cancellationTime}
                  onChange={(e) => updateField('cancellationTime', e.target.value)}
                  placeholder="24"
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-3.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>
            </div>
          </div>
        </div>

        <p className="-mt-1 text-xs text-gray-400">
          How many hours before the tour a customer can still cancel for a full refund.
        </p>

        <div>
          <FieldLabel>Description</FieldLabel>
          <RichTextEditor
            required
            value={form.description}
            onChange={(html) => updateField('description', html)}
            placeholder="Describe the tour experience…"
            minHeight={180}
          />
        </div>

        <div>
          <FieldLabel>Highlights</FieldLabel>
          <div className="space-y-2">
            {form.highlights.map((h, i) => (
              <div key={i} className="flex items-start gap-2">
                <IconGripVertical className="mt-2.5 h-4 w-4 shrink-0 text-gray-300" />
                <RichTextEditor
                  value={h}
                  onChange={(html) => updateHighlight(i, html)}
                  placeholder="e.g. Big Five game drives"
                  minHeight={56}
                  className="flex-1"
                />
                <button
                  type="button"
                  onClick={() => removeHighlight(i)}
                  aria-label="Remove highlight"
                  className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-400 hover:bg-red-50 hover:text-red-500"
                >
                  <IconX className="h-4 w-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addHighlight}
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5"
            >
              <IconPlus className="h-3.5 w-3.5" />
              Add highlight
            </button>
          </div>
        </div>

        <div>
          <FieldLabel>Location description (shown on Location tab)</FieldLabel>
          <RichTextEditor
            value={form.locationDescription}
            onChange={(html) => updateField('locationDescription', html)}
            placeholder="Describe the meeting point, area, or travel notes…"
            minHeight={120}
          />
        </div>

        <div>
          <FieldLabel>Tour plan intro</FieldLabel>
          <textarea
            rows={3}
            value={form.tourPlanIntro}
            onChange={(e) => updateField('tourPlanIntro', e.target.value)}
            placeholder="Short itinerary introduction..."
            className="w-full resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>

        <div>
          <FieldLabel>
            Itinerary steps
          </FieldLabel>
          <div className="space-y-3">
            {form.tourPlan.map((step, index) => (
              <div key={index} className="space-y-2 rounded-xl border border-gray-200 p-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-500">
                    {index + 1}
                  </span>
                  <input
                    type="text"
                    value={step.title}
                    onChange={(e) => updatePlan(index, 'title', e.target.value)}
                    placeholder="Step title (e.g. Positano)"
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => removePlanStep(index)}
                    aria-label="Remove step"
                    className="text-red-500"
                  >
                    <IconX className="h-4 w-4" />
                  </button>
                </div>
                <RichTextEditor
                  value={step.details}
                  onChange={(html) => updatePlan(index, 'details', html)}
                  placeholder="Step details…"
                  minHeight={110}
                />
              </div>
            ))}
            <button type="button" onClick={addPlanStep} className="text-xs font-semibold text-primary">
              + Add step
            </button>
          </div>
        </div>

        <ItineraryMapEditor
          label="Itinerary map"
          place={form.destination}
          points={form.mapPoints || []}
          onChange={(points) => updateField('mapPoints', points)}
          height={420}
        />

        <div>
          <FieldLabel>What&apos;s included</FieldLabel>
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
            {form.includedItems.map((item, index) => (
              <li key={index} className="flex items-start gap-3 px-3.5 py-2.5">
                <button
                  type="button"
                  onClick={() => updateIncluded(index, 'included', !item.included)}
                  aria-label={item.included ? 'Mark as not included' : 'Mark as included'}
                  className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${item.included ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}
                >
                  {item.included ? '✓' : '✗'}
                </button>
                <RichTextEditor
                  value={item.text}
                  onChange={(html) => updateIncluded(index, 'text', html)}
                  placeholder="Included or excluded item"
                  minHeight={56}
                  className="flex-1"
                />
                <button
                  type="button"
                  onClick={() => removeIncluded(index)}
                  aria-label="Remove included item"
                  className="mt-0.5 text-gray-400 hover:text-red-500"
                >
                  <IconX className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={addIncluded} className="mt-2 text-xs font-semibold text-primary">
            + Add included item
          </button>
        </div>

        {!fromBokun && (
          <div>
            <FieldLabel>Available dates</FieldLabel>
            <div className="flex gap-2">
              <input
                type="date"
                value={form.newAvailableDate}
                onChange={(e) => updateField('newAvailableDate', e.target.value)}
                className="flex-1 rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm"
              />
              <button type="button" onClick={addAvailableDate} className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white">
                Add
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {form.availableDates.map((date) => (
                <span key={date} className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs">
                  {date}
                  <button type="button" onClick={() => removeAvailableDate(date)} className="text-red-500">
                    <IconX className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          <FieldLabel>Status on site</FieldLabel>
          <p className="mb-2 text-xs text-gray-500">
            Draft hides this tour from the public site. Active publishes it here (does not change Bókun).
          </p>
          <div className="flex gap-2">
            {['Draft', 'Active'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => updateField('status', s)}
                className={`flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${form.status === s
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 sm:min-w-[8rem]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSaving || Boolean(discountError)}
          className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-70 sm:min-w-[10rem]"
        >
          {isSaving ? 'Saving...' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
