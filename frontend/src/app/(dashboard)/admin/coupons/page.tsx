'use client';
import TablePagination from '@/components/common/table-pagination';
import { AdminActionTooltip } from '@/components/admin-dashboard/admin-action-tooltip';
import { PAGE_SIZE, resolvePageSize } from '@/utils/pagination';

import { useDebouncedValue } from '@/hooks/useTourSearch';
import {
  useCreateAdminCouponMutation,
  useDeleteAdminCouponMutation,
  useGetAdminCouponsQuery,
  useUpdateAdminCouponMutation,
} from '@/redux/fetures/admin/couponsApi';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  IconAlertTriangle,
  IconCheck,
  IconChevronDown,
  IconCopy,
  IconDots,
  IconFilter,
  IconLoader2,
  IconPencil,
  IconPlus,
  IconSearch,
  IconTicket,
  IconTrash,
  IconX,
} from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-toastify';

const STATUS_STYLES = {
  Active: 'bg-emerald-50 text-emerald-600',
  Scheduled: 'bg-blue-50 text-blue-600',
  Reached: 'bg-amber-50 text-amber-700',
  Expired: 'bg-gray-100 text-gray-500',
  Disabled: 'bg-red-50 text-red-500',
};

const STATUS_OPTIONS = ['All Statuses', 'Active', 'Scheduled', 'Reached', 'Expired', 'Disabled'];
const TYPE_OPTIONS = ['All Types', 'Percentage', 'Fixed Amount'];
const EDITABLE_STATUSES = ['Active', 'Scheduled', 'Disabled'];

function writableCouponStatus(status) {
  if (EDITABLE_STATUSES.includes(status)) return status;
  return 'Active';
}


function formatCurrency(v) {
  return `$${Number(v).toFixed(2)}`;
}

function formatDate(dateStr) {
  if (dateStr == null || dateStr === '') return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/** Expiry date, or creation date when the coupon has no expiry set. */
function couponExpiryLabel(coupon) {
  const raw = coupon.expiry || coupon.created_at;
  return formatDate(raw);
}

function formatValue(coupon) {
  return coupon.type === 'Percentage' ? `${coupon.value}%` : formatCurrency(coupon.value);
}

/* ---------------- Modal shell ---------------- */

function ModalShell({ open, onClose, children, maxWidth = 'max-w-md' }) {
  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gray-900/40" onClick={onClose} />
      <div className={`relative z-10 w-full ${maxWidth} rounded-2xl bg-white p-6 shadow-2xl`}>
        {children}
      </div>
    </div>,
    document.body
  );
}

/* ---------------- Row actions dropdown ---------------- */

function RowActionsMenu({ coupon, onEdit, onDelete }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(coupon.code);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
    setOpen(false);
  };

  const items = [
    { label: copied ? 'Copied!' : 'Copy code', icon: copied ? IconCheck : IconCopy, onClick: handleCopy },
    { label: 'Edit coupon', icon: IconPencil, onClick: () => onEdit(coupon) },
    { label: 'Delete coupon', icon: IconTrash, onClick: () => onDelete(coupon), danger: true },
  ];

  useEffect(() => {
    if (!open || !buttonRef.current) return;

    const updatePosition = () => {
      const rect = buttonRef.current.getBoundingClientRect();
      const menuWidth = 176;
      const menuHeight = items.length * 44 + 12;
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
  }, [open, items.length, copied]);

  return (
    <>
      <AdminActionTooltip label="More actions">
        <button
          ref={buttonRef}
          type="button"
          aria-label="More actions"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
        >
          <IconDots className="h-4 w-4" />
        </button>
      </AdminActionTooltip>

      {open && createPortal(
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
          <div
            className="fixed z-[70] w-44 rounded-2xl border border-gray-100 bg-white p-1.5 shadow-2xl"
            style={{ top: menuPosition.top, left: menuPosition.left }}
          >
            {items.map(({ label, icon: Icon, onClick, danger }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  onClick();
                  setOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition ${danger ? 'text-red-500 hover:bg-red-50' : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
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

/* ---------------- Add / Edit coupon modal ---------------- */

function formatDateInputValue(dateStr) {
  if (dateStr == null || dateStr === '') return '';
  const raw = String(dateStr);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function defaultExpiryDateInput() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function couponToForm(coupon) {
  const savedExpiry = formatDateInputValue(coupon?.expiry ?? coupon?.expires_at);

  return {
    code: coupon?.code ?? '',
    type: coupon?.type ?? 'Percentage',
    value: coupon?.value != null && coupon?.value !== '' ? String(coupon.value) : '',
    minPurchase:
      coupon?.minPurchase != null && coupon?.minPurchase !== ''
        ? String(coupon.minPurchase)
        : '',
    usageLimit:
      coupon?.usageLimit != null && Number(coupon.usageLimit) >= 1
        ? String(coupon.usageLimit)
        : '1',
    expiry: savedExpiry || defaultExpiryDateInput(),
    status: writableCouponStatus(coupon?.status),
  };
}

function createEmptyCouponForm() {
  return couponToForm({
    code: '',
    type: 'Percentage',
    value: '',
    minPurchase: '',
    usageLimit: '1',
    status: 'Active',
  });
}

function CouponFormModal({ open, mode, coupon, onClose, onSave, isSaving }) {
  const [form, setForm] = useState(createEmptyCouponForm);

  useEffect(() => {
    if (!open) return;
    setForm(mode === 'edit' && coupon ? couponToForm(coupon) : createEmptyCouponForm());
  }, [open, mode, coupon]);

  if (!open) return null;

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    if (!form.code.trim()) return;

    if (form.usageLimit === '') {
      toast.error('Enter a usage limit (minimum 1).');
      return;
    }

    const usageParsed = Number(form.usageLimit);
    if (!Number.isFinite(usageParsed) || usageParsed < 1) {
      toast.error('Usage limit must be at least 1.');
      return;
    }

    const usageLimit = Math.floor(usageParsed);

    onSave({
      code: form.code.trim().toUpperCase(),
      type: form.type,
      value: Number(form.value) || 0,
      minPurchase: Number(form.minPurchase) || 0,
      usageLimit,
      expiry: form.expiry || null,
      status: EDITABLE_STATUSES.includes(form.status) ? form.status : 'Active',
    });
  };

  return (
    <ModalShell open={open} onClose={onClose}>
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            {mode === 'edit' ? 'Edit Coupon' : 'Add new Coupon'}
          </h2>
          <p className="text-sm text-gray-500">
            {mode === 'edit' ? 'Update the coupon details' : 'Create a new coupon'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
        >
          <IconX className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-5 max-h-[60vh] space-y-3.5 overflow-y-auto px-2 py-1">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Coupon code</label>
          <input
            type="text"
            value={form.code}
            onChange={handleChange('code')}
            placeholder="e.g. SUMMER25"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-semibold uppercase tracking-wide text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Discount type</label>
            <select
              value={form.type}
              onChange={handleChange('type')}
              className="w-full cursor-pointer rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            >
              <option value="Percentage">Percentage</option>
              <option value="Fixed Amount">Fixed Amount</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">
              Value {form.type === 'Percentage' ? '(%)' : '($)'}
            </label>
            <input
              type="number"
              min={0}
              value={form.value}
              onChange={handleChange('value')}
              placeholder={form.type === 'Percentage' ? '25' : '50'}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Min. purchase ($)</label>
            <input
              type="number"
              min={0}
              value={form.minPurchase}
              onChange={handleChange('minPurchase')}
              placeholder="0"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Usage limit</label>
            <input
              type="number"
              min={1}
              step={1}
              value={form.usageLimit}
              onChange={handleChange('usageLimit')}
              placeholder="e.g. 100"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Expiry date</label>
            <input
              type="date"
              value={form.expiry ?? ''}
              onChange={handleChange('expiry')}
              className="w-full cursor-pointer rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Status</label>
            <select
              value={form.status}
              onChange={handleChange('status')}
              className="w-full cursor-pointer rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            >
              {EDITABLE_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 cursor-pointer rounded-full border border-gray-200 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!form.code.trim() || isSaving}
          className="flex-1 cursor-pointer rounded-full bg-primary py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSaving ? 'Saving...' : mode === 'edit' ? 'Save changes' : 'Create coupon'}
        </button>
      </div>
    </ModalShell>
  );
}

/* ---------------- Delete confirm modal ---------------- */

function DeleteConfirmModal({ coupon, onClose, onConfirm }) {
  if (!coupon) return null;

  return (
    <ModalShell open={!!coupon} onClose={onClose}>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
        <IconAlertTriangle className="h-6 w-6 text-red-500" />
      </div>

      <h2 className="mb-1.5 text-lg font-bold text-gray-900">Delete this coupon?</h2>
      <p className="mb-5 text-sm text-gray-500">
        This will permanently remove <span className="font-semibold text-gray-700">{coupon.code}</span>.
        Customers will no longer be able to redeem it. This action cannot be undone.
      </p>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 cursor-pointer rounded-full border border-gray-200 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onConfirm(coupon)}
          className="flex-1 cursor-pointer rounded-full bg-red-500 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600"
        >
          Delete coupon
        </button>
      </div>
    </ModalShell>
  );
}

/* ---------------- Filter dropdown (reusable) ---------------- */

function FilterDropdown({ value, options, onChange, icon: Icon = IconFilter }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex cursor-pointer items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:border-primary/40"
      >
        <Icon className="h-4 w-4 text-gray-400" />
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
                onClick={() => { onChange(opt); setOpen(false); }}
                className={`block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm transition ${value === opt ? 'bg-primary/5 font-semibold text-primary' : 'text-gray-700 hover:bg-gray-50'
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

/* ---------------- Toolbar ---------------- */

function CouponsToolbar({ search, onSearchChange, status, onStatusChange, type, onTypeChange, onReset, onAdd }) {
  const hasActiveFilters = search || status !== 'All Statuses' || type !== 'All Types';

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative">
          <IconSearch className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by coupon code..."
            className="w-full min-w-[240px] rounded-full border border-gray-200 py-2.5 pl-11 pr-4 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <FilterDropdown value={status} options={STATUS_OPTIONS} onChange={onStatusChange} />
        <FilterDropdown value={type} options={TYPE_OPTIONS} onChange={onTypeChange} icon={IconTicket} />

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
          >
            <IconX className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}

        <button
          type="button"
          onClick={onAdd}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 sm:w-auto"
        >
          <IconPlus className="h-4 w-4" />
          Add coupon
        </button>
      </div>
    </div>
  );
}

/* ---------------- Table ---------------- */

function CouponsTable({ coupons, onEdit, onDelete, isLoading, pageOffset = 0 }) {
  return (
    <div className="overflow-x-auto">
      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <IconLoader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
              <th className="pb-3 font-medium">SL</th>
              <th className="pb-3 font-medium">Code</th>
              <th className="pb-3 font-medium">Type</th>
              <th className="pb-3 font-medium">Value</th>
              <th className="pb-3 font-medium">Min. Purchase</th>
              <th className="pb-3 font-medium">Usage</th>
              <th className="pb-3 font-medium">Expiry</th>
              <th className="pb-3 font-medium">Status</th>
              <th className="pb-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {coupons.map((c, index) => {
              const usagePct = c.usageLimit ? Math.min((c.used / c.usageLimit) * 100, 100) : 0;
              return (
                <tr key={c.id} className="text-gray-700 hover:bg-gray-50">
                  <td className="whitespace-nowrap py-3.5 font-semibold">{pageOffset + index + 1}</td>
                  <td className="whitespace-nowrap py-3.5">
                    <span className="inline-flex items-center gap-2 rounded-lg bg-primary/5 px-2.5 py-1.5 font-mono text-xs font-bold tracking-wide text-primary">
                      <IconTicket className="h-3.5 w-3.5" />
                      {c.code}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-3.5 text-gray-500">{c.type}</td>
                  <td className="whitespace-nowrap py-3.5 font-semibold text-gray-900">{formatValue(c)}</td>
                  <td className="whitespace-nowrap py-3.5 text-gray-500">
                    {c.minPurchase ? formatCurrency(c.minPurchase) : '—'}
                  </td>
                  <td className="whitespace-nowrap py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${usagePct}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-500">
                        {c.used}/{c.usageLimit != null && c.usageLimit >= 1 ? c.usageLimit : '—'}
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap py-3.5 text-gray-500">{couponExpiryLabel(c)}</td>
                  <td className="whitespace-nowrap py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[c.status] ?? 'bg-gray-100 text-gray-600'}`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <RowActionsMenu coupon={c} onEdit={onEdit} onDelete={onDelete} />
                    </div>
                  </td>
                </tr>
              );
            })}

            {coupons.length === 0 && (
              <tr>
                <td colSpan={8} className="py-14 text-center text-sm text-gray-400">
                  No coupons match your search or filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}

/* ---------------- Pagination ---------------- */


/* ---------------- Page ---------------- */

export default function Page() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All Statuses');
  const [type, setType] = useState('All Types');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('add');
  const [activeCoupon, setActiveCoupon] = useState(null);
  const [deletingCoupon, setDeletingCoupon] = useState(null);

  const debouncedSearch = useDebouncedValue(search, 300);

  const { data, isLoading, isFetching } = useGetAdminCouponsQuery({
    search: debouncedSearch,
    status: status === 'All Statuses' ? '' : status,
    type: type === 'All Types' ? '' : type,
    page: currentPage,
    per_page: pageSize,
  });

  const [createCoupon, { isLoading: isCreating }] = useCreateAdminCouponMutation();
  const [updateCoupon, { isLoading: isUpdating }] = useUpdateAdminCouponMutation();
  const [deleteCoupon, { isLoading: isDeleting }] = useDeleteAdminCouponMutation();

  const coupons = data?.data ?? [];
  const totalItems = data?.meta?.total ?? 0;
  const totalPages = data?.meta?.last_page ?? 1;
  const pageOffset = ((currentPage - 1) * resolvePageSize(pageSize, totalItems));

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, status, type]);

  const updateFilter = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setSearch('');
    setStatus('All Statuses');
    setType('All Types');
    setCurrentPage(1);
  };

  const handleAdd = () => {
    setFormMode('add');
    setActiveCoupon(null);
    setFormOpen(true);
  };

  const handleEdit = (coupon) => {
    setFormMode('edit');
    setActiveCoupon(coupon);
    setFormOpen(true);
  };

  const handleSave = async (coupon) => {
    try {
      if (formMode === 'edit' && activeCoupon?.id) {
        await updateCoupon({ id: activeCoupon.id, ...coupon }).unwrap();
        toast.success('Coupon updated.');
      } else {
        await createCoupon(coupon).unwrap();
        toast.success('Coupon created.');
      }
      setFormOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to save coupon.'));
    }
  };

  const handleConfirmDelete = async (coupon) => {
    try {
      await deleteCoupon(coupon.id).unwrap();
      toast.success('Coupon deleted.');
      setDeletingCoupon(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to delete coupon.'));
    }
  };

  return (
    <div className="">
      <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)] sm:p-6">
        <CouponsToolbar
          search={search}
          onSearchChange={updateFilter(setSearch)}
          status={status}
          onStatusChange={updateFilter(setStatus)}
          type={type}
          onTypeChange={updateFilter(setType)}
          onReset={handleReset}
          onAdd={handleAdd}
        />

        <CouponsTable
          coupons={coupons}
          onEdit={handleEdit}
          onDelete={setDeletingCoupon}
          isLoading={isLoading || isFetching}
          pageOffset={pageOffset}
        />

        <TablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </div>

      <CouponFormModal
        open={formOpen}
        mode={formMode}
        coupon={activeCoupon}
        onClose={() => setFormOpen(false)}
        onSave={handleSave}
        isSaving={isCreating || isUpdating}
      />
      <DeleteConfirmModal
        coupon={deletingCoupon}
        onClose={() => setDeletingCoupon(null)}
        onConfirm={handleConfirmDelete}
      />
      {isDeleting && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-white/50">
          <IconLoader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}
    </div>
  );
}