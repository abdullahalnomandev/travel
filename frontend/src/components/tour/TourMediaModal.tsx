"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { X, Play } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  imageUrl: string;
  mode: "gallery" | "video";
  closeLabel: string;
  videoCaption?: string;
};

const CLOSE_MS = 280;

export default function TourMediaModal({
  open,
  onClose,
  title,
  imageUrl,
  mode,
  closeLabel,
  videoCaption,
}: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [present, setPresent] = useState(false);
  const [active, setActive] = useState(false);

  const finishClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const requestClose = useCallback(() => {
    setActive(false);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(finishClose, CLOSE_MS);
  }, [finishClose]);

  useEffect(() => {
    if (open) {
      setPresent(true);
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setActive(true));
      });
      return () => cancelAnimationFrame(id);
    }
    setActive(false);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setPresent(false), CLOSE_MS);
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, [open]);

  useEffect(() => {
    if (!present) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [present, requestClose]);

  if (!present) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-[100] flex items-center justify-center py-4 transition-opacity duration-300 ease-out",
        active ? "opacity-100" : "opacity-0",
      )}
      role="presentation"
      onClick={requestClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative w-full max-w-4xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl transition duration-300 ease-out",
          active
            ? "scale-100 translate-y-0 opacity-100"
            : "scale-[0.97] translate-y-2 opacity-0",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3 sm:px-5">
          <p className="truncate pr-4 text-sm font-semibold text-zinc-900">
            {title}
          </p>
          <button
            ref={closeRef}
            type="button"
            onClick={requestClose}
            className="cursor-pointer rounded-full p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
            aria-label={closeLabel}
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="relative w-full bg-zinc-900">
          {mode === "gallery" ? (
            <div className="relative aspect-[4/3] w-full max-h-[75vh]">
              <Image
                src={imageUrl}
                alt=""
                fill
                className="object-cover"
                sizes="100vw"
                priority
              />
            </div>
          ) : (
            <div className="relative aspect-[4/3] w-full max-h-[75vh]">
              <Image
                src={imageUrl}
                alt=""
                fill
                className="object-cover"
                sizes="100vw"
              />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
                <span className="inline-flex size-14 items-center justify-center rounded-full border-2 border-white bg-[var(--accent)] text-white shadow-md">
                  <Play className="size-7 fill-white pl-0.5" aria-hidden />
                </span>
                {videoCaption ? (
                  <p className="max-w-md rounded-lg bg-white/90 px-3 py-2 text-sm text-zinc-800 shadow-sm">
                    {videoCaption}
                  </p>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
