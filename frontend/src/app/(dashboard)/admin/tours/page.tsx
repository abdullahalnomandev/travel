'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import {
  IconSearch,
  IconEdit,
  IconTrash,
  IconMapPin,
  IconRefresh,
  IconDots,
  IconLoader2,
  IconSend,
  IconHistory,
  IconInfoCircle,
  IconArrowBackUp,
} from '@tabler/icons-react';
import { toast } from 'react-toastify';
import FilterDropdown from '@/components/common/filter-dropdown';
import BokunResyncModal from '@/components/tours/BokunResyncModal';
import TourTimelineModal from '@/components/tours/TourTimelineModal';
import NewlySyncedModal from '@/components/tours/NewlySyncedModal';
import BokunSyncModal from '@/components/tours/BokunSyncModal';
import BokunSyncAccountPickerModal from '@/components/tours/BokunSyncAccountPickerModal';
import { getApiErrorMessage } from '@/utils/apiError';
import { resolveStorageUrl } from '@/utils/storageUrl';
import {
  useGetAdminToursQuery,
  useDeleteTourMutation,
  useToggleTourStatusMutation,
  useBulkUpdateTourStatusMutation,
  usePreviewAdminBokunTourMutation,
  useApplyAdminBokunTourMutation,
  useGetAdminTourTimelineQuery,
  useLazyGetNewlySyncedToursQuery,
  useDismissNewlySyncedToursMutation,
} from '@/redux/fetures/admin/toursApi';
import {
  useGetAdminBokunSettingsQuery,
  useSyncAdminBokunToursMutation,
  useGetAdminBokunSyncStatusQuery,
  useStopAdminBokunSyncMutation,
} from '@/redux/fetures/admin/bokunApi';
import TablePagination from '@/components/common/table-pagination';
import { AdminActionTooltip } from '@/components/admin-dashboard/admin-action-tooltip';
import TourStatusConfirmModal from '@/components/admin/TourStatusConfirmModal';
import { PAGE_SIZE } from '@/utils/pagination';
import { adminTourDiscountSummary } from '@/utils/tourAdmin';
import {
  ADMIN_TOUR_KIND_ALL,
  ADMIN_TOUR_KIND_OPTIONS,
} from '@/utils/adminTourKind';

const STATUS_FILTER_OPTIONS = ['All Status', 'Active', 'Draft'];

function formatCurrency(v) {
  return `$${Number(v).toFixed(2)}`;
}

function TourPriceCell({ tour }) {
  const discount = adminTourDiscountSummary(tour);

  if (!discount.onSale) {
    return (
      <span className="font-semibold text-gray-900">{formatCurrency(discount.listPrice)}</span>
    );
  }

  return (
    <div className="flex flex-col items-start gap-0.5">
      <span className="text-xs font-medium text-gray-400 line-through">
        {formatCurrency(discount.listPrice)}
      </span>
      <span className="font-semibold text-gray-900">{formatCurrency(discount.salePrice)}</span>
    </div>
  );
}

function TourDiscountBadge({ tour, empty = null }) {
  const discount = adminTourDiscountSummary(tour);
  if (!discount.label) {
    return empty ? <span className="text-xs text-gray-400">{empty}</span> : null;
  }

  return (
    <span
      className="inline-flex max-w-full items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold leading-snug text-emerald-700"
      title={discount.type === 'flat' ? 'Flat amount discount' : 'Percentage discount'}
    >
      {discount.label}
    </span>
  );
}


function TourStatusBadge({ status }) {
  const isActive = status === 'Active';
  const className = `inline-flex cursor-default items-center gap-2 rounded-md px-2.5 py-1 text-xs font-semibold ${isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'}`;

  return (
    <span className={className} title="Use Actions menu to publish or move to draft">
      <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-gray-400'}`} />
      {status}
    </span>
  );
}

function SuspendedBadge({ tour }) {
  if (!tour.is_suspended) return null;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md bg-orange-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-orange-600"
      title={tour.suspension_reason || 'Suspended'}
    >
      Suspended
      {tour.suspension_reason ? <IconInfoCircle className="h-3 w-3" /> : null}
    </span>
  );
}

function ToursToolbar({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  categoryOptions,
  productKind,
  onProductKindChange,
  status,
  onStatusChange,
  onSync,
  syncing,
  canSync,
  syncLabel,
  syncStatusLabel,
  syncProgress,
}) {
  return (
    <div className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:p-6">
      <div className="relative w-full lg:max-w-xs">
        <IconSearch className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search title, location, or Bókun ID"
          className="w-full rounded-lg border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
        />
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <FilterDropdown
          value={productKind}
          options={ADMIN_TOUR_KIND_OPTIONS}
          onChange={onProductKindChange}
        />
        <FilterDropdown value={category} options={categoryOptions} onChange={onCategoryChange} />
        <FilterDropdown value={status} options={STATUS_FILTER_OPTIONS} onChange={onStatusChange} />
        <button
          type="button"
          onClick={onSync}
          disabled={!canSync && !syncing}
          title={syncStatusLabel ? `Bókun sync: ${syncStatusLabel}` : undefined}
          className={`flex items-center justify-center gap-2 rounded-lg border bg-white px-3.5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${syncing
            ? 'border-primary/40 text-primary'
            : 'border-gray-200 text-gray-700 hover:border-primary hover:text-primary'
            }`}
        >
          <IconRefresh className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncLabel}
          {syncing && syncProgress !== null ? (
            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[11px] font-bold text-primary">
              {syncProgress}%
            </span>
          ) : null}
        </button>
      </div>
    </div>
  );
}

function TourActionsMenu({
  tour,
  onEdit,
  onDelete,
  onResync,
  resyncingId,
  onTimeline,
  onRequestStatusChange,
}) {
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);
  const isActive = tour.status === 'Active';

  const items = [
    { label: 'View timeline', icon: IconHistory, onClick: () => onTimeline(tour) },
    ...(tour.from_bokun
      ? [{
        label: resyncingId === tour.id ? 'Syncing…' : 'Resync from Bókun',
        icon: IconRefresh,
        onClick: () => onResync(tour),
        disabled: resyncingId === tour.id,
      }]
      : []),
    {
      label: isActive ? 'Move to draft' : 'Publish (Active)',
      icon: isActive ? IconArrowBackUp : IconSend,
      onClick: () => onRequestStatusChange(tour),
    },
    { label: 'Edit', icon: IconEdit, onClick: () => onEdit(tour) },
    { label: 'Delete tour', icon: IconTrash, onClick: () => onDelete(tour), danger: true },
  ];

  useEffect(() => {
    if (!open || !buttonRef.current) return undefined;

    const updatePosition = () => {
      const rect = buttonRef.current.getBoundingClientRect();
      const menuWidth = 192;
      const menuHeight = Math.min(items.length * 44 + 12, 280);
      const padding = 8;

      let top = rect.bottom + padding;
      let left = rect.right - menuWidth;

      if (left < padding) left = padding;
      if (left + menuWidth > window.innerWidth - padding) {
        left = window.innerWidth - menuWidth - padding;
      }
      if (top + menuHeight > window.innerHeight - padding) {
        top = Math.max(padding, rect.top - menuHeight - padding);
      }

      setMenuPosition({ top, left });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);

    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open, items.length]);

  return (
    <>
      <AdminActionTooltip label="More actions">
        <button
          ref={buttonRef}
          type="button"
          aria-label="More actions"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
        >
          <IconDots className="h-4 w-4" />
        </button>
      </AdminActionTooltip>

      {open && createPortal(
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
          <div
            className="fixed z-[70] max-h-[280px] w-48 overflow-y-auto rounded-xl border border-gray-100 bg-white p-1.5 shadow-xl"
            style={{ top: menuPosition.top, left: menuPosition.left }}
          >
            {items.map(({ label, icon: Icon, onClick, danger, disabled }) => (
              <button
                key={label}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (disabled) return;
                  onClick();
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition disabled:opacity-50 ${danger
                  ? 'text-red-500 hover:bg-red-50'
                  : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${label.includes('Syncing') ? 'animate-spin' : ''}`} />
                {label}
              </button>
            ))}
          </div>
        </>,
        document.body
      )}
    </>
  );
}

function TourRowCheckbox({ checked, onChange, ariaLabel }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={ariaLabel}
      className="h-4 w-4 shrink-0 cursor-pointer rounded border-gray-300 accent-[color:var(--admin-ink)] text-[color:var(--admin-ink)] focus:ring-[color:var(--admin-ink)]/25"
    />
  );
}

function ToursBulkActions({ selectedCount, onPublish, onDraft, onClear, isLoading }) {
  if (selectedCount === 0) return null;

  return (
    <div className="flex flex-col gap-3 border-b border-gray-100 bg-gray-50/90 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <p className="text-sm text-gray-600">
        <span className="font-semibold text-gray-900">{selectedCount}</span>
        {' '}
        tour{selectedCount === 1 ? '' : 's'} selected
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={isLoading}
          onClick={onPublish}
          className="rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          Publish
        </button>
        <button
          type="button"
          disabled={isLoading}
          onClick={onDraft}
          className="rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
        >
          Move to draft
        </button>
        <button
          type="button"
          disabled={isLoading}
          onClick={onClear}
          className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-500 transition hover:text-gray-900 cursor-pointer"
        >
          Clear selection
        </button>
      </div>
    </div>
  );
}

function ToursTable({
  tours,
  isLoading,
  selectedIds,
  onToggleSelect,
  onToggleSelectAllOnPage,
  allOnPageSelected,
  onEdit,
  onDelete,
  onRequestStatusChange,
  onResync,
  resyncingId,
  onTimeline,
}) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-gray-500">
        <IconLoader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (tours.length === 0) {
    return (
      <div className="px-4 py-16 text-center text-sm text-gray-400 sm:px-6">
        No tours match your search or filters.
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3 p-4 lg:hidden">
        {tours.map((tour) => (
          <article key={tour.id} className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
            <div className="flex gap-3">
              <TourRowCheckbox
                checked={selectedIds.has(tour.id)}
                onChange={() => onToggleSelect(tour.id)}
                ariaLabel={`Select ${tour.title}`}
              />
              <img
                src={resolveStorageUrl(tour.image) || '/images/placeholder-tour.jpg'}
                alt={tour.title}
                className="h-16 w-16 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/tours/${tour.id}`}
                  className="line-clamp-2 font-semibold text-gray-900 hover:text-primary hover:underline"
                >
                  {tour.title}
                </Link>
                <p className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                  <IconMapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{tour.destination}</span>
                  {tour.from_bokun && (
                    <span className="ml-1 rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
                      Bókun{tour.bokun_id ? ` #${tour.bokun_id}` : ''}
                    </span>
                  )}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary">
                    {tour.category || 'General'}
                  </span>
                  {tour.from_bokun && tour.bokun_account_name ? (
                    <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                      {tour.bokun_account_name}
                    </span>
                  ) : null}
                  <TourPriceCell tour={tour} />
                  <TourDiscountBadge tour={tour} />
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
              <div className="flex flex-col items-start gap-1.5">
                <TourStatusBadge status={tour.status} />
                <SuspendedBadge tour={tour} />
              </div>
              <TourActionsMenu
                tour={tour}
                onEdit={onEdit}
                onDelete={onDelete}
                onResync={onResync}
                resyncingId={resyncingId}
                onTimeline={onTimeline}
                onRequestStatusChange={onRequestStatusChange}
              />
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto overscroll-x-contain lg:block">
        <table className="w-full min-w-[1180px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-y border-gray-100 bg-gray-50/80 text-[0.8125rem] uppercase tracking-[0.2px] text-gray-500">
              <th className="w-12 whitespace-nowrap px-3 py-3.5 font-medium">
                <TourRowCheckbox
                  checked={allOnPageSelected}
                  onChange={onToggleSelectAllOnPage}
                  ariaLabel="Select all tours on this page"
                />
              </th>
              <th className="min-w-[280px] px-4 py-3.5 font-medium">Tour</th>
              <th className="min-w-[148px] whitespace-nowrap px-4 py-3.5 font-medium">Bókun</th>
              <th className="min-w-[150px] px-4 py-3.5 font-medium">Category</th>
              <th className="min-w-[128px] px-4 py-3.5 font-medium">Duration</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-medium">Guests</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-medium">Price</th>
              <th className="min-w-[110px] whitespace-nowrap px-4 py-3.5 font-medium">Discount</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-medium">Status</th>
              <th className="min-w-[120px] px-4 py-3.5 font-medium">Flags</th>
              <th className="sticky right-0 z-[1] min-w-[72px] whitespace-nowrap bg-gray-50/95 px-4 py-3.5 text-center font-medium backdrop-blur-sm">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {tours.map((tour) => (
              <tr
                key={tour.id}
                className="group border-b border-gray-100 text-gray-700 transition-colors last:border-b-0 hover:bg-gray-50/70"
              >
                <td className="px-4 py-4">
                  <TourRowCheckbox
                    checked={selectedIds.has(tour.id)}
                    onChange={() => onToggleSelect(tour.id)}
                    ariaLabel={`Select ${tour.title}`}
                  />
                </td>
                <td className="min-w-[280px] px-4 py-4">
                  <div className="flex items-start gap-3">
                    <img
                      src={resolveStorageUrl(tour.image) || '/images/placeholder-tour.jpg'}
                      alt={tour.title}
                      className="h-11 w-11 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/admin/tours/${tour.id}`}
                        className="line-clamp-2 font-medium leading-snug text-gray-900 hover:text-primary hover:underline"
                        title={tour.title}
                      >
                        {tour.title}
                      </Link>
                      <p className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                        <IconMapPin className="h-3 w-3 shrink-0" />
                        <span className="line-clamp-1">{tour.destination}</span>
                      </p>
                    </div>
                  </div>
                </td>
                <td className="min-w-[148px] px-4 py-4 align-top text-gray-700">
                  {tour.from_bokun ? (
                    <div className="min-w-0">
                      <p
                        className="line-clamp-2 text-sm font-medium leading-snug text-gray-900"
                        title={tour.bokun_account_name || undefined}
                      >
                        {tour.bokun_account_name || '—'}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-gray-500">
                        {tour.bokun_id ? `#${tour.bokun_id}` : '—'}
                      </p>
                    </div>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="min-w-[150px] px-4 py-4 align-top">
                  <span className="inline-block max-w-[150px] rounded-md bg-primary/5 px-2.5 py-1 text-xs font-semibold leading-snug text-primary">
                    {tour.category}
                  </span>
                </td>
                <td className="min-w-[128px] max-w-[160px] px-4 py-4 align-top text-xs leading-snug text-gray-600">
                  {tour.duration}
                </td>
                <td className="whitespace-nowrap px-4 py-4">{tour.max_guests ?? tour.maxGuests ?? '—'}</td>
                <td className="whitespace-nowrap px-4 py-4">
                  <TourPriceCell tour={tour} />
                </td>
                <td className="min-w-[110px] px-4 py-4 align-top">
                  <TourDiscountBadge tour={tour} empty="—" />
                </td>
                <td className="whitespace-nowrap px-4 py-4">
                  <TourStatusBadge status={tour.status} />
                </td>
                <td className="min-w-[120px] px-4 py-4 align-top">
                  <div className="flex flex-col items-start gap-1">
                    <SuspendedBadge tour={tour} />
                    {!tour.is_published && (
                      <span className="text-[11px] leading-snug text-gray-400">Not in store</span>
                    )}
                    {tour.is_suspended && tour.suspension_reason && (
                      <span className="line-clamp-2 text-[11px] leading-snug text-orange-600" title={tour.suspension_reason}>
                        {tour.suspension_reason}
                      </span>
                    )}
                  </div>
                </td>
                <td className="sticky right-0 z-[1] whitespace-nowrap bg-white px-4 py-4 text-center group-hover:bg-gray-50/70">
                  <TourActionsMenu
                    tour={tour}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onResync={onResync}
                    resyncingId={resyncingId}
                    onTimeline={onTimeline}
                    onRequestStatusChange={onRequestStatusChange}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}



function DeleteConfirmModal({ tour, onCancel, onConfirm, isDeleting = false }) {
  if (!tour) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
      <div onClick={onCancel} className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
      <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500/10">
          <IconTrash size={20} stroke={2} className="text-red-500" />
        </div>
        <h4 className="mt-4 text-base font-semibold text-gray-900">Delete tour?</h4>
        <p className="mt-2 text-sm text-gray-500">
          "{tour.title}" will be permanently removed and unpublished from the site.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-70"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All Categories');
  const [productKind, setProductKind] = useState(ADMIN_TOUR_KIND_ALL);
  const [status, setStatus] = useState('All Status');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [timelineTour, setTimelineTour] = useState(null);
  const [newlySyncedOpen, setNewlySyncedOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncPickerOpen, setSyncPickerOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState(() => new Set());

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [statusConfirm, setStatusConfirm] = useState(null);
  const [resyncTour, setResyncTour] = useState(null);
  const [resyncChanges, setResyncChanges] = useState([]);
  const [resyncSelected, setResyncSelected] = useState([]);
  const [resyncError, setResyncError] = useState('');

  const queryParams = useMemo(() => ({
    page: currentPage,
    per_page: pageSize,
    search: search.trim() || undefined,
    category: category !== 'All Categories' ? category : undefined,
    kind: productKind !== ADMIN_TOUR_KIND_ALL ? productKind : undefined,
    status: status !== 'All Status' ? status : undefined,
  }), [currentPage, search, category, productKind, status, pageSize]);

  const { data, isLoading, isError, error, refetch } = useGetAdminToursQuery(queryParams);
  const [deleteTour, { isLoading: isDeleting }] = useDeleteTourMutation();
  const [toggleTourStatus, { isLoading: isTogglingStatus }] = useToggleTourStatusMutation();
  const [bulkUpdateTourStatus, { isLoading: isBulkUpdatingStatus }] = useBulkUpdateTourStatusMutation();
  const [previewBokun, { isLoading: isPreviewingResync }] = usePreviewAdminBokunTourMutation();
  const [applyBokun, { isLoading: isApplyingResync }] = useApplyAdminBokunTourMutation();
  const [fetchNewlySynced, { data: newlySynced, isFetching: isNewlySyncedLoading }] = useLazyGetNewlySyncedToursQuery();
  const [dismissNewlySynced, { isLoading: isDismissingNewlySynced }] = useDismissNewlySyncedToursMutation();
  const {
    data: timelineData,
    isFetching: isTimelineLoading,
    error: timelineError,
  } = useGetAdminTourTimelineQuery(timelineTour?.id, { skip: !timelineTour?.id });
  const prevRunStatus = useRef(null);
  const { data: bokunSettings } = useGetAdminBokunSettingsQuery();
  const [syncBokun, { isLoading: isStartingSync }] = useSyncAdminBokunToursMutation();
  const [stopSync, { isLoading: isStoppingSync }] = useStopAdminBokunSyncMutation();

  // The backend owns the sync state: poll it so a refresh, another tab, or a
  // reconnect always shows the real progress. Polls fast while a sync is live.
  const { data: syncStatus, isLoading: isSyncStatusLoading } = useGetAdminBokunSyncStatusQuery(undefined, {
    pollingInterval: syncModalOpen ? 1500 : 8000,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  const syncRun = syncStatus?.run ?? null;
  const isSyncActive = Boolean(syncStatus?.hasActiveSync);

  const tours = useMemo(() => data?.data ?? [], [data?.data]);
  const meta = data?.meta ?? {};
  const categoryNames = (data?.categories ?? []).map((item) => (
    typeof item === 'string' ? item : item?.name
  )).filter(Boolean);
  const categoryFilterOptions = ['All Categories', ...categoryNames];
  const totalPages = meta.last_page ?? 1;
  const totalItems = meta.total ?? tours.length;
  const paginatedTours = tours;

  useEffect(() => {
    setSelectedIds(new Set());
  }, [search, category, productKind, status, pageSize]);

  const allOnPageSelected =
    paginatedTours.length > 0 && paginatedTours.every((tour) => selectedIds.has(tour.id));

  const toggleSelectTour = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllOnPage = (checked) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      paginatedTours.forEach((tour) => {
        if (checked) next.add(tour.id);
        else next.delete(tour.id);
      });
      return next;
    });
  };

  const requestBulkStatusChange = (publish) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setStatusConfirm({ type: 'bulk', ids, count: ids.length, publish });
  };

  const requestStatusChange = (tour) => {
    const publish = tour.status !== 'Active';
    setStatusConfirm({
      type: 'single',
      tourId: tour.id,
      title: tour.title,
      publish,
    });
  };

  const confirmStatusChange = async () => {
    if (!statusConfirm) return;

    try {
      if (statusConfirm.type === 'single') {
        await toggleTourStatus(statusConfirm.tourId).unwrap();
        toast.success(
          statusConfirm.publish ? 'Tour published on site.' : 'Tour moved to draft.',
        );
      } else {
        const result = await bulkUpdateTourStatus({
          ids: statusConfirm.ids,
          is_active: statusConfirm.publish,
        }).unwrap();
        toast.success(
          result.message
            || (statusConfirm.publish ? 'Tours published.' : 'Tours moved to draft.'),
        );
        setSelectedIds(new Set());
      }
      setStatusConfirm(null);
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update tour status.'));
    }
  };

  // React to a run finishing: refresh the list and offer the new items.
  useEffect(() => {
    const status = syncRun?.status ?? null;
    const previous = prevRunStatus.current;
    prevRunStatus.current = status;

    if (!previous || previous === status) return;

    const wasActive = ['queued', 'running', 'stopping'].includes(previous);

    if (!wasActive) return;

    if (status === 'completed' || status === 'stopped') {
      refetch();

      toast.success(
        status === 'completed'
          ? `Bókun sync finished. Created ${syncRun?.items_created ?? 0} and updated ${syncRun?.items_updated ?? 0} tours.`
          : `Sync stopped. ${syncRun?.items_processed ?? 0} item(s) were synced and kept.`,
      );

      if ((syncRun?.items_created ?? 0) > 0) {
        fetchNewlySynced();
        setNewlySyncedOpen(true);
      }
    }

    if (status === 'failed') {
      refetch();
      toast.error(syncRun?.error_message || 'Bókun sync failed.');
    }
  }, [syncRun, refetch, fetchNewlySynced]);

  const closeNewlySynced = async () => {
    setNewlySyncedOpen(false);

    try {
      await dismissNewlySynced().unwrap();
    } catch {
      // Dismissing is a convenience; a failure here should not block the UI.
    }
  };

  const submitNewlySynced = async (ids) => {
    if (!ids?.length) return;

    try {
      await Promise.all(ids.map((id) => toggleTourStatus(id).unwrap()));
      toast.success(ids.length === 1 ? 'Tour activated on site.' : `${ids.length} tours activated on site.`);
      await closeNewlySynced();
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to activate tours.'));
    }
  };

  const updateFilter = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };



  const goToEdit = (tour) => {
    router.push(`/admin/tours/${tour.id}/edit`);
  };

  const handleResync = async (tour) => {
    setResyncTour(tour);
    setResyncChanges([]);
    setResyncSelected([]);
    setResyncError('');

    try {
      const result = await previewBokun(tour.id).unwrap();
      const changes = result.changes ?? [];
      setResyncChanges(changes);
      setResyncSelected(changes.map((item) => item.key));
    } catch (err) {
      setResyncError(getApiErrorMessage(err, 'Failed to load Bókun changes.'));
    }
  };

  const closeResync = () => {
    setResyncTour(null);
    setResyncChanges([]);
    setResyncSelected([]);
    setResyncError('');
  };

  const toggleResyncField = (key) => {
    setResyncSelected((current) => (
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
    ));
  };

  const applyResync = async () => {
    if (!resyncTour || resyncSelected.length === 0) return;

    try {
      await applyBokun({ id: resyncTour.id, fields: resyncSelected }).unwrap();
      toast.success('Selected Bókun changes were applied.');
      closeResync();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to apply Bókun changes.'));
    }
  };

  const startSync = async (accountIds: number[]) => {
    if (!accountIds?.length) {
      toast.error('Select at least one Bókun account.');
      return;
    }

    try {
      const result = await syncBokun({ account_ids: accountIds }).unwrap();
      setSyncPickerOpen(false);
      setSyncModalOpen(true);
      toast.success(result.message || 'Bókun sync started.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to start the Bókun sync.'));
    }
  };

  /**
   * One button, three behaviours: open the live progress while a sync is running,
   * otherwise start a new one.
   */
  const handleSync = () => {
    if (isSyncActive) {
      setSyncModalOpen(true);
      return;
    }

    setSyncPickerOpen(true);
  };

  const handleStopSync = async () => {
    try {
      await stopSync().unwrap();
      toast.info('Stopping the sync. Everything already synced is kept.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to stop the sync.'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteTour(deleteTarget.id).unwrap();
      toast.success('Tour deleted successfully.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete tour.'));
    }
  };

  return (
    <div>
      <div className="rounded-xl border border-gray-100 bg-white shadow-sm">
        <ToursToolbar
          search={search}
          onSearchChange={updateFilter(setSearch)}
          category={category}
          onCategoryChange={updateFilter(setCategory)}
          categoryOptions={categoryFilterOptions}
          productKind={productKind}
          onProductKindChange={updateFilter(setProductKind)}
          status={status}
          onStatusChange={updateFilter(setStatus)}
          onSync={handleSync}
          syncing={isSyncActive}
          canSync={Boolean(bokunSettings?.is_configured)}
          syncLabel={
            isStartingSync
              ? 'Starting…'
              : syncRun?.status === 'stopping'
                ? 'Stopping…'
                : isSyncActive
                  ? 'Sync running'
                  : 'Sync from Bókun'
          }
          syncStatusLabel={syncRun?.status_label}
          syncProgress={syncRun?.progress_percent ?? null}
        />


        <ToursBulkActions
          selectedCount={selectedIds.size}
          onPublish={() => requestBulkStatusChange(true)}
          onDraft={() => requestBulkStatusChange(false)}
          onClear={() => setSelectedIds(new Set())}
          isLoading={isBulkUpdatingStatus}
        />

        <div className="border-t border-gray-100">
          {isError ? (
            <div className="px-4 py-8 sm:px-6">
              <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-4 text-sm text-red-700">
                {getApiErrorMessage(error, 'Failed to load tours.')}
                <button type="button" onClick={refetch} className="ml-2 font-semibold underline">
                  Retry
                </button>
              </div>
            </div>
          ) : (
            <ToursTable
              tours={paginatedTours}
              isLoading={isLoading}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelectTour}
              onToggleSelectAllOnPage={toggleSelectAllOnPage}
              allOnPageSelected={allOnPageSelected}
              onEdit={goToEdit}
              onDelete={setDeleteTarget}
              onRequestStatusChange={requestStatusChange}
              onResync={handleResync}
              resyncingId={isPreviewingResync ? resyncTour?.id : null}
              onTimeline={setTimelineTour}
            />
          )}
        </div>

        {!isLoading && !isError && (
          <TablePagination
            currentPage={meta.current_page ?? currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        )}
      </div>

      <BokunResyncModal
        tour={resyncTour}
        changes={resyncChanges}
        selected={resyncSelected}
        onToggle={toggleResyncField}
        onToggleAll={(checked) => setResyncSelected(checked ? resyncChanges.map((item) => item.key) : [])}
        onCancel={closeResync}
        onConfirm={applyResync}
        isLoading={isPreviewingResync}
        isApplying={isApplyingResync}
        error={resyncError}
      />

      <BokunSyncAccountPickerModal
        open={syncPickerOpen}
        accounts={bokunSettings?.accounts ?? []}
        isStarting={isStartingSync}
        onClose={() => setSyncPickerOpen(false)}
        onConfirm={startSync}
      />

      <BokunSyncModal
        open={syncModalOpen}
        run={syncRun}
        events={syncRun?.events ?? []}
        isLoading={isSyncStatusLoading}
        isStopping={isStoppingSync}
        isStarting={isStartingSync}
        onStop={handleStopSync}
        onStartNew={() => setSyncPickerOpen(true)}
        onClose={() => setSyncModalOpen(false)}
      />

      <NewlySyncedModal
        open={newlySyncedOpen}
        tours={newlySynced?.data ?? []}
        meta={newlySynced?.meta}
        isLoading={isNewlySyncedLoading}
        isSubmitting={false}
        isDismissing={isDismissingNewlySynced}
        onSubmit={submitNewlySynced}
        onDismiss={closeNewlySynced}
      />

      <TourTimelineModal
        open={Boolean(timelineTour)}
        tour={timelineTour}
        data={timelineData}
        isLoading={isTimelineLoading}
        error={timelineError ? getApiErrorMessage(timelineError, 'Failed to load the timeline.') : null}
        onClose={() => setTimelineTour(null)}
      />

      <DeleteConfirmModal
        tour={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        isDeleting={isDeleting}
      />

      <TourStatusConfirmModal
        open={Boolean(statusConfirm)}
        publish={statusConfirm?.publish ?? false}
        tourTitle={statusConfirm?.type === 'single' ? statusConfirm.title : null}
        bulkCount={statusConfirm?.type === 'bulk' ? statusConfirm.count : 0}
        onCancel={() => setStatusConfirm(null)}
        onConfirm={confirmStatusChange}
        isLoading={isBulkUpdatingStatus || isTogglingStatus}
      />
    </div>
  );
}
