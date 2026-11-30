'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { IconSearch, IconX, IconMapPin, IconClock } from '@tabler/icons-react';
import { useGetPublicToursQuery } from '@/redux/fetures/tours/publicToursApi';
import { useDebouncedValue } from '@/hooks/useTourSearch';
import { formatStartingPrice, mapTourToCard } from '@/utils/tourPublic';
import { tourPathSegment } from '@/lib/tours/tour-public-path';

function SearchModalContent({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 300);
  const inputRef = useRef(null);

  const { data: response, isFetching } = useGetPublicToursQuery(
    {
      search: debouncedQuery.trim(),
      per_page: 8,
      sort: 'relevance',
      dir: 'desc',
    },
    { skip: !isOpen || debouncedQuery.trim().length < 2 }
  );

  const results = (response?.data ?? []).map(mapTourToCard);

  useEffect(() => {
    if (!isOpen) return undefined;

    document.body.style.overflow = 'hidden';
    const timer = setTimeout(() => inputRef.current?.focus(), 50);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-24 sm:pt-32">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300"
      />

      <div className="relative w-full max-w-2xl rounded-2xl border border-white/10 bg-black/60 backdrop-blur-xl shadow-2xl transition-all duration-300">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <IconSearch className="shrink-0 text-white/50" size={22} stroke={2} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tours, destinations..."
            className="w-full bg-transparent text-base text-white placeholder-white/40 outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="shrink-0 rounded-full p-1 text-white/50 transition-colors hover:bg-white/10 hover:text-white"
          >
            <IconX size={20} stroke={2} />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {query.trim().length < 2 && (
            <p className="px-4 py-8 text-center text-sm text-white/40">
              Type at least 2 characters to search tours
            </p>
          )}

          {query.trim().length >= 2 && isFetching && (
            <p className="px-4 py-8 text-center text-sm text-white/40">Searching...</p>
          )}

          {query.trim().length >= 2 && !isFetching && results.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-white/40">
              <p>No results for &ldquo;{query}&rdquo;</p>
              <Link
                href={`/tours?search=${encodeURIComponent(query.trim())}`}
                onClick={onClose}
                className="mt-3 inline-block text-primary hover:underline"
              >
                View all tour results
              </Link>
            </div>
          )}

          {results.length > 0 && (
            <>
              <ul className="space-y-1">
                {results.map((tour) => (
                  <li key={tour.id}>
                    <Link
                      href={`/tour/${tourPathSegment({ id: String(tour.id), slug: tour.slug })}`}
                      onClick={onClose}
                      className="group flex items-center justify-between gap-4 rounded-xl px-4 py-3 transition-colors hover:bg-white/5"
                    >
                      <div>
                        <p className="text-sm font-medium text-white transition-colors group-hover:text-primary">
                          {tour.title}
                        </p>
                        <div className="mt-1 flex items-center gap-3 text-xs text-white/40">
                          <span className="flex items-center gap-1">
                            <IconMapPin size={14} stroke={2} />
                            {tour.location}
                          </span>
                          {tour.duration && (
                            <span className="flex items-center gap-1">
                              <IconClock size={14} stroke={2} />
                              {tour.duration}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-primary">
                        {tour.originalPrice > tour.price ? (
                          <span className="inline-flex items-baseline gap-1.5">
                            <span className="text-xs font-medium text-white/40 line-through">
                              {formatStartingPrice(tour.originalPrice, tour.currency).replace(/^Start from\s/, '')}
                            </span>
                            <span>{formatStartingPrice(tour.price, tour.currency)}</span>
                          </span>
                        ) : (
                          formatStartingPrice(tour.price, tour.currency)
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="border-t border-white/10 p-3">
                <Link
                  href={`/tours?search=${encodeURIComponent(query.trim())}`}
                  onClick={onClose}
                  className="block rounded-xl px-4 py-3 text-center text-sm font-semibold text-primary hover:bg-white/5"
                >
                  View all results for &ldquo;{query}&rdquo;
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function SearchModal({ isOpen, onClose }) {
  return (
    <Suspense fallback={null}>
      <SearchModalContent isOpen={isOpen} onClose={onClose} />
    </Suspense>
  );
}
