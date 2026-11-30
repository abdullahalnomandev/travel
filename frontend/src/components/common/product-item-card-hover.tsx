'use client';

import { useState } from 'react';
import {
  IconStarFilled,
  IconClock,
  IconHeart,
  IconPhoto,
  IconVideo,
  IconArrowRight,
  IconX,
} from '@tabler/icons-react';
import Link from 'next/link';
import { formatMoney } from '@/utils/tourPublic';

function StarRating({ rating }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <IconStarFilled
          key={i}
          size={13}
          className={i < rating ? 'text-amber-400' : 'text-gray-200'}
        />
      ))}
    </div>
  );
}

export default function ProductItemCardHover({ tour }) {
  const {
    title,
    location,
    image,
    rating,
    reviews,
    duration,
    price,
    featured,
    video, // optional: add video url in your tour data
  } = tour;

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('image'); // 'image' | 'video'

  const openModal = (type) => {
    setModalType(type);
    setModalOpen(true);
  };

  const closeModal = () => setModalOpen(false);

  return (
    <>
      <div
        className="group flex-shrink-0 snap-start overflow-hidden rounded-3xl bg-white duration-300 md:w-[400px] w-[350px]"
      // style={{ width: '400px' }}
      >
        {/* Image */}
        <div className="relative block z-0 h-[350px] w-full overflow-hidden">
          <Link href={'/tour/new-york-city-tour'} >
            <img
              src={image}
              alt={title}
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          </Link>

          {featured && (
            <span className="absolute left-3 top-3 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white">
              Featured
            </span>
          )}

          {/* Icons */}
          <div className="absolute right-3 top-3 flex flex-col gap-2 md:opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <button
              type="button"
              aria-label="Save"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/40"
            >
              <IconHeart size={16} />
            </button>

            <button
              type="button"
              aria-label="View photos"
              onClick={(e) => {
                e.stopPropagation();
                openModal('image');
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/40"
            >
              <IconPhoto size={16} />
            </button>

            <button
              type="button"
              aria-label="View video"
              onClick={(e) => {
                e.stopPropagation();
                openModal('video');
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/40"
            >
              <IconVideo size={16} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="relative z-10 -mt-20 rounded-t-3xl bg-white pt-4">
          <div className="mx-5 flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-1.5">
              <StarRating rating={rating} />
              <span className="text-xs text-gray-400">({reviews})</span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <IconClock size={14} />
              {duration}
            </div>
          </div>

          <div className="px-5 pb-5">
            <p className="mt-3 text-xs text-gray-500">{location}</p>

            <h3 className="mt-1 line-clamp-2 min-h-[52px] text-lg font-bold text-gray-900">
              {title}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              {price > 0 ? (
                <>
                  Start from{' '}
                  <span className="text-lg font-bold text-primary">
                    {formatMoney(price, tour.currency)}
                  </span>
                </>
              ) : (
                'See availability'
              )}
            </p>

            {/* Expand button on hover */}
            <div className="grid grid-rows-[0fr] transition-all duration-300 ease-in-out group-hover:mt-4 group-hover:grid-rows-[1fr]">
              <div className="overflow-hidden">
                <Link href={'/tour/new-test-item'}
                  className="flex w-full items-center justify-center gap-2 rounded-full  py-3 text-sm font-semibold button-gradient"
                >
                  <IconArrowRight size={16} />
                  More Information
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===================== MODAL ===================== */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/70 p-4"
          onClick={closeModal}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              type="button"
              onClick={closeModal}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/70"
              aria-label="Close"
            >
              <IconX size={18} />
            </button>

            {/* Content */}
            <div className="bg-black">
              {modalType === 'video' && video ? (
                <video
                  src={video}
                  controls
                  autoPlay
                  className="aspect-video w-full object-contain"
                >
                  Your browser does not support the video tag.
                </video>
              ) : (
                <img
                  src={image}
                  alt={title}
                  className="max-h-[80vh] w-full object-contain"
                />
              )}
            </div>

          </div>
        </div>
      )}
    </>
  );
}