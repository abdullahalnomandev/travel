'use client';

import { IconLink, IconPhoto, IconTrash, IconUpload, IconAlertCircle } from '@tabler/icons-react';
import { useId, useRef, useState } from 'react';
import { resolveStorageUrl } from '@/utils/storageUrl';

/**
 * PNG image picker for the admin panel: drag and drop, click to browse, or
 * paste a URL. The value is either a base64 data URL (a new upload) or the
 * URL/path of an image that is already stored.
 *
 * PNG is enforced here for immediate feedback and again on the server, which
 * checks the decoded file signature rather than the declared type.
 */

const ACCEPTED_EXTENSION = '.png';
const MAX_BYTES = 4 * 1024 * 1024;

function previewUrl(value) {
  if (!value) return null;
  if (value.startsWith('data:') || value.startsWith('http') || value.startsWith('/')) return value;
  return resolveStorageUrl(value);
}

function isPngUrl(value) {
  try {
    const path = value.startsWith('http') ? new URL(value).pathname : value.split('?')[0];
    return path.toLowerCase().endsWith(ACCEPTED_EXTENSION);
  } catch {
    return false;
  }
}

export default function ImageDropzone({
  label,
  hint,
  value,
  onChange,
  className = '',
}) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [urlDraft, setUrlDraft] = useState('');

  const preview = previewUrl(value);

  const readFile = (file) => {
    if (!file) return;

    if (file.type !== 'image/png' || !file.name.toLowerCase().endsWith(ACCEPTED_EXTENSION)) {
      setError('Only PNG images are supported. Please choose a .png file.');
      return;
    }

    if (file.size > MAX_BYTES) {
      setError('That image is larger than 4 MB. Please upload a smaller PNG.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setError('');
      onChange(reader.result);
    };
    reader.onerror = () => setError('That file could not be read. Please try again.');
    reader.readAsDataURL(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    readFile(event.dataTransfer.files?.[0]);
  };

  const applyUrl = () => {
    const url = urlDraft.trim();
    if (!url) return;

    if (!isPngUrl(url)) {
      setError('The link must point to a .png file.');
      return;
    }

    setError('');
    setUrlDraft('');
    onChange(url);
  };

  const clear = () => {
    setError('');
    setUrlDraft('');
    onChange('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      {hint && <p className="mb-2 text-xs text-gray-500">{hint}</p>}

      {preview ? (
        <div className="flex flex-col gap-3 rounded-xl border border-gray-200 p-3 sm:flex-row sm:items-center">
          <div className="flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[repeating-conic-gradient(#f3f4f6_0_25%,#fff_0_50%)] bg-[length:16px_16px] sm:w-36">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="" className="max-h-24 max-w-full object-contain" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-gray-500">
              {value.startsWith('data:') ? 'New upload — save the section to apply' : value}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-600 transition hover:border-primary hover:text-primary"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={clear}
                className="flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-red-500 transition hover:border-red-300 hover:bg-red-50"
              >
                <IconTrash className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition ${
            isDragging
              ? 'border-primary bg-primary/5'
              : error
                ? 'border-red-300 bg-red-50/40'
                : 'border-gray-200 bg-gray-50/60 hover:border-primary hover:bg-primary/5'
          }`}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
            {isDragging
              ? <IconUpload className="h-5 w-5 text-primary" aria-hidden="true" />
              : <IconPhoto className="h-5 w-5 text-gray-400" aria-hidden="true" />}
          </div>
          <p className="mt-2.5 text-sm font-semibold text-gray-700">
            {isDragging ? 'Drop the PNG here' : 'Drag and drop a PNG'}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            or <span className="font-semibold text-primary">browse</span> — PNG only, up to 4 MB
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/png"
        className="sr-only"
        onChange={(event) => readFile(event.target.files?.[0])}
      />

      <div className="mt-2 flex gap-2">
        <div className="relative flex-1">
          <IconLink className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <input
            type="url"
            value={urlDraft}
            onChange={(event) => setUrlDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                applyUrl();
              }
            }}
            placeholder="Or paste a .png image link"
            aria-label={label ? `${label} image link` : 'Image link'}
            className="w-full rounded-xl border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-primary"
          />
        </div>
        <button
          type="button"
          onClick={applyUrl}
          disabled={!urlDraft.trim()}
          className="rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-600 transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          Use link
        </button>
      </div>

      {error && (
        <p className="mt-2 flex items-start gap-1.5 text-xs font-medium text-red-600" role="alert">
          <IconAlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
