"use client";

import { useId, useRef, useState } from "react";
import { IconTrash, IconUpload, IconUserCircle, IconWorld } from "@tabler/icons-react";

type Variant = "avatar" | "logo";

type Props = {
  variant: Variant;
  label: string;
  hint: string;
  value: string | null | undefined;
  onChange: (dataUrl: string | null) => void;
};

export default function AdminReviewImageUpload({
  variant,
  label,
  hint,
  value,
  onChange,
}: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState("");

  const preview = value ? String(value) : "";
  const isAvatar = variant === "avatar";
  const EmptyIcon = isAvatar ? IconUserCircle : IconWorld;

  const readFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Image must be 2 MB or smaller.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result));
    reader.onerror = () => setError("Could not read that file.");
    reader.readAsDataURL(file);
  };

  const openPicker = () => inputRef.current?.click();

  const remove = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onChange(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="flex h-full flex-col">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      <span className="mt-0.5 block text-xs leading-relaxed text-gray-500">{hint}</span>

      <div
        className={`mt-2 flex min-h-[168px] flex-1 flex-col items-center justify-center rounded-2xl border px-4 py-5 text-center transition-colors duration-200 ${
          dragActive
            ? "border-gray-300 bg-gray-100/70"
            : "border-gray-200 bg-gray-50/40 hover:border-gray-300 hover:bg-gray-50/70"
        } ${preview ? "bg-gray-50/30" : "cursor-pointer"}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          readFile(e.dataTransfer.files?.[0]);
        }}
        onClick={() => {
          if (!preview) openPicker();
        }}
      >
        {preview ? (
          <div className="flex w-full flex-col items-center gap-3">
            {isAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview}
                alt=""
                className="size-[72px] rounded-full object-cover ring-2 ring-gray-200/80"
              />
            ) : (
              <div className="flex h-[72px] w-full max-w-[160px] items-center justify-center rounded-xl bg-gray-100/80 px-4 ring-1 ring-gray-200/80">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="" className="max-h-14 max-w-full object-contain" />
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openPicker();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-gray-100/90 px-3.5 py-1.5 text-xs font-medium text-gray-700 ring-1 ring-gray-200/80 transition hover:bg-gray-100"
              >
                <IconUpload size={14} />
                Replace
              </button>
              <button
                type="button"
                onClick={remove}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-red-600/90 transition hover:bg-red-50/80"
              >
                <IconTrash size={14} />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex size-11 items-center justify-center rounded-xl bg-gray-100/90 text-gray-500 ring-1 ring-gray-200/70">
              <EmptyIcon size={21} stroke={1.4} />
            </div>
            <p className="mt-3 text-sm font-medium text-gray-700">Drag & drop or upload</p>
            <p className="mt-1 text-xs text-gray-400">PNG, JPG · up to 2 MB</p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openPicker();
              }}
              className="mt-3 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-100/60 px-4 py-2 text-xs font-medium text-gray-700 transition hover:border-gray-300 hover:bg-gray-100"
            >
              <IconUpload size={15} />
              Choose image
            </button>
          </>
        )}
      </div>

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none fixed -left-[9999px] h-0 w-0 opacity-0"
        onChange={(e) => {
          readFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {error ? <p className="mt-2 text-xs font-medium text-red-500">{error}</p> : null}
    </div>
  );
}
