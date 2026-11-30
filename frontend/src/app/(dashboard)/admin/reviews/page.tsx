'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  IconSearch,
  IconChevronDown,
  IconStarFilled,
  IconStar,
  IconEye,
  IconEyeOff,
  IconFilter,
  IconMapPin,
  IconFlag,
  IconLoader2,
  IconPencil,
  IconPlus,
} from '@tabler/icons-react';
import { toast } from 'react-toastify';
import { PAGE_SIZE } from '@/utils/pagination';
import AdminPagination from '@/components/admin-dashboard/admin-pagination';
import { useDebouncedValue } from '@/hooks/useTourSearch';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  useGetAdminReviewStatsQuery,
  useGetAdminReviewsQuery,
  useUpdateAdminReviewMutation,
} from '@/redux/fetures/admin/reviewsApi';
import AdminReviewFormModal from '@/components/admin/AdminReviewFormModal';

const STATUS_STYLES = {
  Published: 'bg-emerald-50 text-emerald-600',
  Hidden: 'bg-zinc-100 text-zinc-600',
};

const STATUS_FILTER_OPTIONS = ['All Status', 'Published', 'Hidden'];

const RATING_FILTER_OPTIONS = ['All Ratings', '5 Stars', '4 Stars', '3 Stars', '2 Stars', '1 Star'];

function StarRating({ rating, size = 14 }) {
  return (
    <span className="flex items-center gap-0.5 text-orange-400">
      {Array.from({ length: 5 }).map((_, i) =>
        i < rating ? (
          <IconStarFilled key={i} size={size} />
        ) : (
          <IconStar key={i} size={size} className="text-gray-200" />
        )
      )}
    </span>
  );
}

function RatingSummary({ stats }) {
  const total = stats?.total ?? 0;
  const avg = stats?.average_rating ?? 0;
  const distribution = stats?.distribution ?? [];
  const hiddenCount = stats?.hidden ?? 0;
  const flaggedCount = stats?.flagged ?? 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)] sm:col-span-1">
        <p className="text-xs text-gray-500">Average rating</p>
        <div className="mt-2 flex items-end gap-2">
          <span className="text-3xl font-bold text-gray-900">{avg.toFixed(1)}</span>
          <StarRating rating={Math.round(avg)} size={16} />
        </div>
        <p className="mt-1 text-xs text-gray-400">from {total} reviews</p>

        <div className="mt-4 flex flex-col gap-1.5">
          {distribution.map(({ star, count }) => (
            <div key={star} className="flex items-center gap-2 text-xs text-gray-500">
              <span className="w-3">{star}</span>
              <IconStarFilled size={11} className="text-orange-400" />
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-orange-400"
                  style={{ width: total ? `${(count / total) * 100}%` : '0%' }}
                />
              </div>
              <span className="w-4 text-right">{count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)]">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600">
          <IconEyeOff size={20} stroke={2} />
        </div>
        <p className="mt-4 text-2xl font-bold text-gray-900">{hiddenCount}</p>
        <p className="mt-1 text-sm text-gray-500">Hidden from site</p>
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)]">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-500">
          <IconFlag size={20} stroke={2} />
        </div>
        <p className="mt-4 text-2xl font-bold text-gray-900">{flaggedCount}</p>
        <p className="mt-1 text-sm text-gray-500">Flagged for review</p>
      </div>
    </div>
  );
}

function Dropdown({ value, options, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:border-primary/40"
      >
        <IconFilter className="h-4 w-4 text-gray-400" />
        {value}
        <IconChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-20 mt-2 w-44 rounded-2xl border border-gray-100 bg-white p-1.5 shadow-2xl">
            {options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition ${value === opt ? 'bg-primary/5 font-semibold text-primary' : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ReviewCard({ review, onToggleVisibility, onEdit, isUpdating }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = review.comment.length > 180;
  const displayText = expanded || !isLong ? review.comment : `${review.comment.slice(0, 180)}...`;
  const isVisible = review.is_visible ?? review.status === 'Published';
  const avatar = review.customer_avatar;

  return (
    <div className="rounded-2xl border border-gray-100 p-5 hover:bg-gray-50">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-bold text-primary">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} alt="" className="h-full w-full object-cover" />
            ) : (
              review.customer
                .split(' ')
                .map((n) => n[0])
                .join('')
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">{review.customer}</p>
            <p className="text-xs text-gray-400">{review.email || '—'}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {review.is_admin_managed && (
            <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-600">
              Admin
            </span>
          )}
          {review.flagged && (
            <span className="flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-500">
              <IconFlag size={11} />
              Flagged
            </span>
          )}
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[review.status] ?? STATUS_STYLES.Hidden}`}>
            {review.status}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <StarRating rating={review.rating} />
        <span className="flex items-center gap-1 text-xs text-gray-400">
          <IconMapPin className="h-3 w-3" />
          {review.tour}
        </span>
        <span className="text-xs text-gray-300">•</span>
        <span className="text-xs text-gray-400">
          {new Date(review.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </span>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-gray-600">
        {displayText}
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            className="ml-1.5 font-semibold text-primary hover:underline"
          >
            {expanded ? 'Show less' : 'Read more'}
          </button>
        )}
      </p>

      {review.source_name ? (
        <p className="mt-2 text-xs text-gray-400">
          {review.source_url ? (
            <a
              href={review.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary hover:underline"
            >
              {review.source_name}
            </a>
          ) : (
            review.source_name
          )}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-dashed border-gray-100 pt-4">
        <button
          type="button"
          onClick={() => onEdit(review)}
          className="flex items-center gap-1.5 rounded-full bg-gray-100 px-3.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-200"
        >
          <IconPencil className="h-3.5 w-3.5" />
          Edit
        </button>
        <button
          type="button"
          disabled={isUpdating}
          onClick={() => onToggleVisibility(review)}
          className={`ml-auto flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${isVisible
              ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
            }`}
        >
          {isVisible ? (
            <>
              <IconEyeOff className="h-3.5 w-3.5" />
              Hide from site
            </>
          ) : (
            <>
              <IconEye className="h-3.5 w-3.5" />
              Show on site
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default function Page() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [ratingFilter, setRatingFilter] = useState('All Ratings');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [updatingId, setUpdatingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editReview, setEditReview] = useState(null);

  const queryParams = useMemo(() => ({
    page: currentPage,
    per_page: pageSize,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(statusFilter !== 'All Status' ? { status: statusFilter } : {}),
    ...(ratingFilter !== 'All Ratings' ? { rating: ratingFilter } : {}),
  }), [currentPage, debouncedSearch, statusFilter, ratingFilter, pageSize]);

  const { data: stats } = useGetAdminReviewStatsQuery();
  const { data, isLoading, isError, isFetching } = useGetAdminReviewsQuery(queryParams);
  const [updateReview] = useUpdateAdminReviewMutation();

  const reviews = data?.data ?? [];
  const meta = data?.meta ?? {};
  const totalPages = meta.last_page ?? 1;
  const totalItems = meta.total ?? 0;

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, statusFilter, ratingFilter]);

  const updateFilter = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  const handleToggleVisibility = async (review) => {
    const isVisible = review.is_visible ?? review.status === 'Published';
    const nextStatus = isVisible ? 'hidden' : 'published';

    setUpdatingId(review.id);
    try {
      await updateReview({ id: review.id, status: nextStatus }).unwrap();
      toast.success(isVisible ? 'Review hidden from the site.' : 'Review is visible on the site again.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update review visibility.'));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="">
      <div className="mb-6">
        <RatingSummary stats={stats} />
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)] sm:p-6">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <IconSearch className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => updateFilter(setSearch)(e.target.value)}
              placeholder="Search by customer, tour, or review text..."
              className="w-full rounded-full border border-gray-200 py-2.5 pl-11 pr-4 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
          <Dropdown value={statusFilter} options={STATUS_FILTER_OPTIONS} onChange={updateFilter(setStatusFilter)} />
          <Dropdown value={ratingFilter} options={RATING_FILTER_OPTIONS} onChange={updateFilter(setRatingFilter)} />
          <button
            type="button"
            onClick={() => {
              setEditReview(null);
              setFormOpen(true);
            }}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90"
          >
            <IconPlus size={16} />
            Add review
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
            <IconLoader2 className="h-5 w-5 animate-spin" />
            Loading reviews...
          </div>
        ) : isError ? (
          <div className="py-14 text-center text-sm text-red-500">Failed to load reviews.</div>
        ) : (
          <>
            <div className="flex flex-col gap-4">
              {reviews.map((review) => (
                <ReviewCard
                  key={review.id}
                  review={review}
                  isUpdating={updatingId === review.id}
                  onToggleVisibility={handleToggleVisibility}
                  onEdit={(r) => {
                    setEditReview({
                      ...r,
                      customer_name: r.customer_name ?? r.customer,
                      customer_email: r.customer_email ?? r.email,
                    });
                    setFormOpen(true);
                  }}
                />
              ))}

              {reviews.length === 0 && (
                <div className="py-14 text-center text-sm text-gray-400">
                  No reviews match your search or filters.
                </div>
              )}
            </div>

            <AdminPagination
              currentPage={meta.current_page ?? currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
              itemLabel="reviews"
            />
          </>
        )}

        {isFetching && !isLoading && (
          <p className="pt-2 text-center text-xs text-gray-400">Refreshing...</p>
        )}
      </div>

      <AdminReviewFormModal
        open={formOpen}
        initial={editReview}
        onClose={() => {
          setFormOpen(false);
          setEditReview(null);
        }}
      />
    </div>
  );
}
