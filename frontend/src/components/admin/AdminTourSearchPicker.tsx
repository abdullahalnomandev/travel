"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { IconChevronDown, IconLoader2, IconSearch, IconX } from "@tabler/icons-react";
import { useDebouncedValue } from "@/hooks/useTourSearch";
import { useGetAdminToursQuery } from "@/redux/fetures/admin/toursApi";
import { resolveStorageUrl } from "@/utils/storageUrl";

const PLACEHOLDER = "/images/placeholder-tour.jpg";

export type AdminTourPick = {
  id: number | string;
  title: string;
  image?: string | null;
};

type Props = {
  value: number | string | null | undefined;
  initialLabel?: string | null;
  initialImage?: string | null;
  onChange: (tour: AdminTourPick | null) => void;
  disabled?: boolean;
};

export default function AdminTourSearchPicker({
  value,
  initialLabel,
  initialImage,
  onChange,
  disabled,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 280);
  const [selected, setSelected] = useState<AdminTourPick | null>(null);

  const { data, isFetching } = useGetAdminToursQuery(
    { search: debouncedQuery.trim() || undefined, per_page: 20, page: 1 },
    { skip: disabled },
  );

  const tours = data?.data ?? [];

  useEffect(() => {
    if (!value) {
      setSelected(null);
      return;
    }

    const fromList = tours.find((t) => String(t.id) === String(value));
    if (fromList) {
      setSelected({
        id: fromList.id,
        title: fromList.title,
        image: fromList.image,
      });
      return;
    }

    if (initialLabel) {
      setSelected({
        id: value,
        title: initialLabel,
        image: initialImage ?? null,
      });
    }
  }, [value, initialLabel, initialImage, tours]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const displayQuery = open ? query : selected?.title ?? query;

  const pick = (tour: AdminTourPick) => {
    setSelected(tour);
    setQuery("");
    setOpen(false);
    onChange(tour);
  };

  const clear = () => {
    setSelected(null);
    setQuery("");
    onChange(null);
    setOpen(true);
  };

  const list = useMemo(() => {
    if (!tours.length) return [];
    return tours.map((t) => ({
      id: t.id,
      title: t.title,
      image: t.image as string | null | undefined,
    }));
  }, [tours]);

  return (
    <div ref={rootRef} className="relative mt-1.5">
      <div
        className={`flex items-center gap-2 rounded-full border bg-white py-1.5 pl-1.5 pr-3 transition ${
          open ? "border-primary ring-4 ring-primary/10" : "border-gray-200"
        } ${disabled ? "opacity-60" : ""}`}
      >
        {selected && !open ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolveStorageUrl(selected.image) || PLACEHOLDER}
            alt=""
            className="size-9 shrink-0 rounded-full object-cover ring-1 ring-gray-100"
          />
        ) : (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gray-50 text-gray-400">
            <IconSearch size={16} />
          </span>
        )}

        <input
          type="text"
          disabled={disabled}
          value={displayQuery}
          onChange={(e) => {
            setQuery(e.target.value);
            if (selected) {
              setSelected(null);
              onChange(null);
            }
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search tour by name…"
          className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-gray-900 outline-none placeholder:text-gray-400"
        />

        {selected && !open ? (
          <button
            type="button"
            onClick={clear}
            className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            aria-label="Clear tour"
          >
            <IconX size={16} />
          </button>
        ) : (
          <IconChevronDown
            size={16}
            className={`shrink-0 text-gray-400 transition ${open ? "rotate-180" : ""}`}
          />
        )}
      </div>

      {open && !disabled ? (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-64 overflow-y-auto rounded-2xl border border-gray-100 bg-white p-1.5 shadow-2xl">
          {isFetching ? (
            <p className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-gray-500">
              <IconLoader2 className="size-4 animate-spin" />
              Searching…
            </p>
          ) : list.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-gray-400">
              {debouncedQuery.trim() ? "No tours match your search." : "Type to search tours."}
            </p>
          ) : (
            list.map((tour) => {
              const active = selected && String(selected.id) === String(tour.id);
              return (
                <button
                  key={tour.id}
                  type="button"
                  onClick={() => pick(tour)}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${
                    active ? "bg-primary/5" : "hover:bg-gray-50"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveStorageUrl(tour.image) || PLACEHOLDER}
                    alt=""
                    className="size-11 shrink-0 rounded-lg object-cover ring-1 ring-gray-100"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-medium text-gray-900">{tour.title}</span>
                    <span className="text-xs text-gray-400">ID {tour.id}</span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}
