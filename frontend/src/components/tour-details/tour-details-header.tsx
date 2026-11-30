'use client';

import {
  IconChevronRight,
  IconShare,
  IconHeart,
  IconBrandFacebookFilled,
  IconBrandTwitterFilled,
  IconTicket,
  IconCalendarEvent,
  IconCompass,
  IconStarFilled,
  IconStarHalfFilled,
} from '@tabler/icons-react';
import Link from 'next/link';
import { useTourFavorite } from '@/hooks/useTourFavorite';
import ListedPrice from '@/components/common/listed-price';
import { listingPrice, originalListingPrice } from '@/utils/tourPublic';

function Breadcrumb({ title }) {
  return (
    <nav className="flex flex-wrap items-center gap-1.5 text-sm text-gray-400">
      <Link href="/" className="hover:text-gray-600">
        Home
      </Link>
      <IconChevronRight className="h-3.5 w-3.5 shrink-0" />
      <Link href="/tours" className="hover:text-gray-600">
        Tours
      </Link>
      <IconChevronRight className="h-3.5 w-3.5 shrink-0" />
      <span className="line-clamp-1 text-gray-400">{title}</span>
    </nav>
  );
}

function ShareButton() {
  return (
    <div className="group relative">
      <button
        type="button"
        className="flex items-center gap-1.5 hover:text-gray-900"
      >
        <IconShare className="h-4 w-4" />
        <span className="hidden sm:inline">Share</span>
      </button>

      {/* Social icons: hidden by default, shown on hover */}
      <div
        className="invisible absolute right-0 top-full z-10 mt-2 flex flex-col gap-2 opacity-0
                   transition-all duration-150 ease-out
                   group-hover:visible group-hover:opacity-100"
      >
        <Link
          href="#"
          aria-label="Share on Facebook"
          className="flex h-9 w-9 items-center justify-center  bg-blue-600 text-white shadow-md transition hover:bg-blue-700"
        >
          <IconBrandFacebookFilled className="h-4 w-4" />
        </Link>
        <Link
          href="#"
          aria-label="Share on Twitter"
          className="flex h-9 w-9 items-center justify-center  bg-sky-400 text-white shadow-md transition hover:bg-sky-500"
        >
          <IconBrandTwitterFilled className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

function HeaderActions({ tourId }) {
  const { isFavorited, toggleFavorite, isUpdating } = useTourFavorite(tourId);

  return (
    <div className="flex items-center gap-4 text-sm text-gray-600 sm:gap-5">
      <ShareButton />
      <button
        type="button"
        onClick={toggleFavorite}
        disabled={isUpdating}
        className={`flex items-center gap-1.5 hover:text-gray-900 ${isFavorited ? 'text-red-500' : ''}`}
      >
        <IconHeart className={`h-4 w-4 ${isFavorited ? 'fill-current' : ''}`} />
        <span className="hidden sm:inline">
          {isFavorited ? 'Saved to wishlist' : 'Add to wishlist'}
        </span>
      </button>
    </div>
  );
}

function StatItem({ icon: Icon, label, value, valueClassName = 'text-gray-900' }) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gray-200 text-[#4d40ca] sm:h-14 sm:w-14">
        <Icon className="h-5 w-5 sm:h-6 sm:w-6" stroke={2} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className={`truncate text-sm font-semibold ${valueClassName}`}>{value}</p>
      </div>
    </div>
  );
}

function ReviewsStat({ rating, reviews }) {
  if (!reviews || reviews <= 0) {
    return (
      <div>
        <p className="text-xs text-gray-500">Reviews</p>
        <p className="mt-0.5 text-sm font-semibold text-gray-500">No reviews yet</p>
      </div>
    );
  }

  const fullStars = Math.floor(rating);
  const hasHalf = rating - fullStars >= 0.25 && rating - fullStars < 0.75;
  const displayRating = Number(rating).toFixed(2);

  return (
    <div>
      <p className="text-xs text-gray-500">Reviews</p>
      <div className="mt-0.5 flex items-center gap-1">
        <span className="flex text-orange-400">
          {Array.from({ length: 5 }).map((_, i) => {
            if (i < fullStars) return <IconStarFilled key={i} className="h-4 w-4" />;
            if (i === fullStars && hasHalf) return <IconStarHalfFilled key={i} className="h-4 w-4" />;
            return <IconStarFilled key={i} className="h-4 w-4 text-gray-200" />;
          })}
        </span>
        <span className="text-sm font-semibold text-gray-900">
          {displayRating} /5 ({reviews})
        </span>
      </div>
    </div>
  );
}

export default function TourDetailsHeader({ tour }) {
  const stats = [
    {
      icon: IconTicket,
      label: 'from',
      value: listingPrice(tour) > 0 ? (
        <ListedPrice
          price={listingPrice(tour)}
          originalPrice={originalListingPrice(tour)}
          currency="$"
          className="text-orange-500"
          showPercent={false}
        />
      ) : 'See availability',
      valueClassName: 'text-orange-500',
    },
    {
      icon: IconCalendarEvent,
      label: 'Duration',
      value: tour?.duration || '—',
    },
    {
      icon: IconCompass,
      label: 'Category',
      value: tour?.category || '—',
    },
  ];

  return (
    <div className="container mx-auto px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb title={tour?.title || 'Tour'} />
        <HeaderActions tourId={tour?.id} />
      </div>

      <div className="my-5">
        <h1 className="text-2xl font-extrabold leading-tight text-gray-900 sm:text-3xl md:text-5xl">
          {tour?.title}
        </h1>
        {tour?.location && (
          <p className="mt-2 text-sm text-gray-500">{tour.location}</p>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-x-10 sm:gap-y-6">
        {stats.map((stat) => (
          <StatItem key={stat.label} {...stat} />
        ))}
        <div className="col-span-2 sm:col-span-1">
          <ReviewsStat
            rating={tour?.avg_rating ?? tour?.rating ?? 0}
            reviews={tour?.reviews_count ?? tour?.reviews ?? 0}
          />
        </div>
      </div>
    </div>
  );
}