'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  IconArrowLeft,
  IconCalendar,
  IconCheck,
  IconClock,
  IconEdit,
  IconExternalLink,
  IconLoader2,
  IconMapPin,
  IconTag,
  IconUsers,
  IconX,
  IconPlayerPlay,
  IconHistory,
} from '@tabler/icons-react';
import { getApiErrorMessage } from '@/utils/apiError';
import { resolveStorageUrl } from '@/utils/storageUrl';
import HtmlContent from '@/components/common/html-content';
import { useGetAdminTourQuery } from '@/redux/fetures/admin/toursApi';
import {
  useGetAdminTourTimelineQuery,
  useReinstateAdminTourMutation,
} from '@/redux/fetures/admin/tourApprovalsApi';
import ApprovalDecisionModal from '@/components/tours/ApprovalDecisionModal';
import { ACTOR_LABELS, formatDateTime, timelineStyle } from '@/utils/tourApproval';
import { toast } from 'react-toastify';
import { useAdminHeaderTitle } from '@/components/admin-dashboard/admin-header-title';
import { ADMIN_TOURS_SECTION_LABEL } from '@/utils/adminToursLabel';
import { adminTourDiscountSummary } from '@/utils/tourAdmin';

function formatCurrency(value) {
  return `$${Number(value ?? 0).toFixed(2)}`;
}

function DetailCard({ title, children, action = null, className = '' }) {
  if (!children) return null;

  return (
    <section className={`overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3.5 sm:px-5">
          {title ? (
            <h2 className="text-sm font-semibold text-gray-900 sm:text-base">{title}</h2>
          ) : (
            <span />
          )}
          {action}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function MetaItem({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0 rounded-lg border border-gray-100 bg-gray-50/80 px-3.5 py-3">
      <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-gray-400">
        {Icon ? <Icon className="h-3.5 w-3.5 shrink-0" /> : null}
        {label}
      </p>
      <p className="mt-1.5 truncate text-sm font-semibold text-gray-900" title={String(value ?? '')}>
        {value || '—'}
      </p>
    </div>
  );
}

export default function AdminTourDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const tourId = params?.id ? String(params.id) : undefined;

  const { data: tour, isLoading, isError, error } = useGetAdminTourQuery(tourId, {
    skip: !tourId || !/^\d+$/.test(tourId),
  });
  useAdminHeaderTitle(tour?.title ?? null);
  const [reinstateTour, { isLoading: isReinstating }] = useReinstateAdminTourMutation();
  const [decision, setDecision] = useState(null);
  const { data: lifecycle, isFetching: isLifecycleLoading } = useGetAdminTourTimelineQuery(tourId, {
    skip: !tourId || !/^\d+$/.test(tourId),
  });

  const gallery = Array.isArray(tour?.gallery)
    ? tour.gallery
    : tour?.gallery?.data ?? [];
  const highlights = tour?.highlights?.filter(Boolean) ?? [];
  const includedItems = tour?.included_items?.filter((item) => item?.text) ?? [];
  const tourPlan = tour?.tour_plan ?? [];
  const availableDates = tour?.available_dates ?? [];
  const publicHref =
    tour?.slug?.trim()
      ? `/en/tour/${tour.slug.trim()}`
      : tour?.id
        ? `/en/tour/${tour.id}`
        : "#";
  const heroImage = resolveStorageUrl(tour?.image)
    || 'https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?q=80&w=1200&auto=format&fit=crop';
  const discount = adminTourDiscountSummary(tour);

  const handleDecision = async (message) => {
    if (!tour?.id || !decision) return;

    try {
      await reinstateTour({ id: tour.id, message }).unwrap();
      toast.success('Tour re-enabled.');
      setDecision(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update tour status.'));
    }
  };

  if (!tourId || !/^\d+$/.test(tourId)) {
    return (
      <div className="rounded-xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <p className="text-sm text-red-600">Invalid tour ID.</p>
        <Link href="/admin/tours" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
          Back to tours
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-gray-500">
        <IconLoader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (isError || !tour) {
    return (
      <div className="rounded-xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <p className="text-sm text-red-600">{getApiErrorMessage(error, 'Tour not found.')}</p>
        <Link href="/admin/tours" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
          Back to tours
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-5 flex flex-col gap-4 sm:mb-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Link
            href="/admin/tours"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition hover:text-primary"
          >
            <IconArrowLeft className="h-4 w-4" />
            Back to {ADMIN_TOURS_SECTION_LABEL}
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`rounded-md px-2.5 py-1 text-xs font-semibold ${tour.status === 'Active'
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-gray-100 text-gray-500'
                }`}
            >
              {tour.status}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              Tour #{tour.id}
            </span>
            <span className="inline-flex items-center gap-1">
              <IconMapPin className="h-3.5 w-3.5 text-primary" />
              {tour.destination || tour.location || '—'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tour.is_published && (
            <Link
              href={publicHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-primary/40 hover:text-primary"
            >
              <IconExternalLink className="h-4 w-4" />
              View on site
            </Link>
          )}
          {tour.is_suspended && (
            <button
              type="button"
              onClick={() => setDecision('reinstate')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              <IconPlayerPlay className="h-4 w-4" />
              Re-enable
            </button>
          )}
          <button
            type="button"
            onClick={() => router.push(`/admin/tours/${tour.id}/edit`)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <IconEdit className="h-4 w-4" />
            Edit
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:gap-6 xl:grid-cols-3">
        {/* Main column */}
        <div className="flex flex-col gap-5 xl:col-span-2 lg:gap-6">
          <DetailCard>
            <div className="overflow-hidden rounded-xl">
              <img
                src={heroImage}
                alt={tour.title}
                className="h-56 w-full object-cover sm:h-72 lg:h-80"
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MetaItem icon={IconTag} label="Category" value={tour.category} />
              <MetaItem icon={IconClock} label="Duration" value={tour.duration} />
              <MetaItem
                icon={IconUsers}
                label="Max guests"
                value={tour.maxGuests ?? tour.max_guests}
              />
              <MetaItem
                icon={IconTag}
                label="From price"
                value={
                  discount.onSale
                    ? `${formatCurrency(discount.salePrice)} (${formatCurrency(discount.listPrice)})`
                    : formatCurrency(tour.from_price ?? tour.price)
                }
              />
              <MetaItem
                icon={IconTag}
                label="Discount"
                value={discount.label || 'None'}
              />
            </div>
          </DetailCard>

          <DetailCard title="Overview">
            {tour.description ? (
              <HtmlContent
                html={tour.description}
                className="text-sm leading-relaxed text-gray-600"
              />
            ) : (
              <p className="text-sm text-gray-400">No description added.</p>
            )}
          </DetailCard>

          {highlights.length > 0 && (
            <DetailCard title="Highlights">
              <ul className="space-y-2.5">
                {highlights.map((item, index) => (
                  <li
                    key={`${index}-${String(item).slice(0, 24)}`}
                    className="flex items-start gap-2.5 text-sm text-gray-600"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <HtmlContent html={item} as="div" className="min-w-0" />
                  </li>
                ))}
              </ul>
            </DetailCard>
          )}

          {includedItems.length > 0 && (
            <DetailCard title="What's included">
              <ul className="space-y-2.5">
                {includedItems.map((item, index) => (
                  <li
                    key={`${index}-${String(item.text).slice(0, 24)}`}
                    className="flex items-start gap-2.5 text-sm text-gray-600"
                  >
                    <span className={`mt-0.5 shrink-0 font-semibold ${item.included ? 'text-emerald-500' : 'text-red-400'}`}>
                      {item.included ? '✓' : '✗'}
                    </span>
                    <HtmlContent html={item.text} as="div" className="min-w-0" />
                  </li>
                ))}
              </ul>
            </DetailCard>
          )}

          {(tour.tour_plan_intro || tourPlan.length > 0) && (
            <DetailCard title="Itinerary">
              {tour.tour_plan_intro ? (
                <p className="mb-4 whitespace-pre-line text-sm leading-relaxed text-gray-600">
                  {tour.tour_plan_intro}
                </p>
              ) : null}
              <div className="space-y-3">
                {tourPlan.map((step, index) => (
                  <div
                    key={`${step.title}-${index}`}
                    className="rounded-lg border border-gray-100 bg-gray-50/80 p-4"
                  >
                    <p className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-primary">
                        {index + 1}
                      </span>
                      {step.title || `Step ${index + 1}`}
                    </p>
                    {step.details ? (
                      <HtmlContent html={step.details} className="mt-2 text-sm text-gray-600" />
                    ) : null}
                  </div>
                ))}
              </div>
            </DetailCard>
          )}

          {tour.location_description ? (
            <DetailCard title="Location">
              <HtmlContent
                html={tour.location_description}
                className="text-sm leading-relaxed text-gray-600"
              />
            </DetailCard>
          ) : null}
        </div>

        {/* Side column */}
        <div className="flex flex-col gap-5 lg:gap-6">
          <DetailCard title="Quick info">
            <div className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-gray-500">
                  <IconTag className="h-4 w-4 text-primary" />
                  From price
                </span>
                <strong className="text-gray-900">
                  {discount.onSale
                    ? formatCurrency(discount.salePrice)
                    : formatCurrency(tour.from_price ?? tour.price)}
                </strong>
              </div>
              {discount.onSale ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-gray-500">List price</span>
                  <span className="text-sm text-gray-400 line-through">
                    {formatCurrency(discount.listPrice)}
                  </span>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-gray-500">
                  <IconTag className="h-4 w-4 text-primary" />
                  Discount
                </span>
                <strong className="text-gray-900">{discount.label || 'None'}</strong>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-gray-500">
                  <IconClock className="h-4 w-4 text-primary" />
                  Duration
                </span>
                <strong className="text-gray-900">{tour.duration || '—'}</strong>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-gray-500">
                  <IconUsers className="h-4 w-4 text-primary" />
                  Max guests
                </span>
                <strong className="text-gray-900">
                  {tour.maxGuests ?? tour.max_guests ?? '—'}
                </strong>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3.5">
                <span className="inline-flex items-center gap-2 text-gray-500">
                  <IconCalendar className="h-4 w-4 text-primary" />
                  Created
                </span>
                <strong className="text-right text-gray-900">{tour.created_at || '—'}</strong>
              </div>
            </div>
          </DetailCard>


          {tour.suspension_reason && (
            <DetailCard title="Suspension">
              <p className="text-sm text-gray-700">{tour.suspension_reason}</p>
            </DetailCard>
          )}

          <DetailCard title="Activity timeline">
            {isLifecycleLoading ? (
              <div className="flex items-center justify-center py-8 text-gray-400">
                <IconLoader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : lifecycle?.timeline?.length ? (
              <ol className="space-y-4 border-l border-gray-200 pl-5">
                {lifecycle.timeline.map((event) => {
                  const style = timelineStyle(event.event_type);

                  return (
                    <li key={event.id} className="relative">
                      <span
                        className={`absolute -left-[1.6875rem] top-1 h-2.5 w-2.5 rounded-full ring-4 ${style.dot} ${style.ring}`}
                      />
                      <p className="text-sm font-semibold text-gray-900">{event.title}</p>
                      <p className="mt-0.5 text-xs text-gray-400">
                        {ACTOR_LABELS[event.actor_type] ?? event.actor_type}
                        {event.actor_name ? ` · ${event.actor_name}` : ''} ·{' '}
                        {formatDateTime(event.created_at)}
                      </p>
                      {event.message && <p className="mt-1 text-sm text-gray-600">{event.message}</p>}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-gray-400">No activity recorded yet.</p>
            )}
          </DetailCard>

          {gallery.length > 0 && (
            <DetailCard title={`Gallery (${gallery.length})`}>
              <div className="grid grid-cols-2 gap-2.5">
                {gallery.map((item, index) => (
                  <img
                    key={item.id || index}
                    src={resolveStorageUrl(item.image || item)}
                    alt={item.alt || tour.title}
                    className="h-28 w-full rounded-lg object-cover sm:h-24"
                  />
                ))}
              </div>
            </DetailCard>
          )}

          {availableDates.length > 0 && (
            <DetailCard title={`Available dates (${availableDates.length})`}>
              <div className="flex flex-wrap gap-2">
                {availableDates.map((date) => (
                  <span
                    key={date}
                    className="rounded-md bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary"
                  >
                    {date}
                  </span>
                ))}
              </div>
            </DetailCard>
          )}
        </div>
      </div>

      <ApprovalDecisionModal
        open={Boolean(decision)}
        variant={decision ?? 'approve'}
        subtitle={tour.title}
        description="The tour can appear on the site again when it is active."
        onCancel={() => setDecision(null)}
        onConfirm={handleDecision}
        isSaving={isReinstating}
      />
    </div>
  );
}
