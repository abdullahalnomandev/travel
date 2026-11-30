'use client';

import { IconSend, IconAlertTriangle } from '@tabler/icons-react';
import { approvalMeta } from '@/utils/tourApproval';

export default function SubmitApprovalModal({
  open,
  eligible = [],
  blocked = [],
  onCancel,
  onConfirm,
  isSubmitting = false,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-6">
      <div onClick={onCancel} className="fixed inset-0 bg-black/50 backdrop-blur-sm" />

      <div className="relative flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="px-6 pt-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10">
            <IconSend size={20} stroke={2} className="text-primary" />
          </div>
          <h4 className="mt-4 text-base font-semibold text-gray-900">Submit for approval</h4>
          <p className="mt-2 text-sm text-gray-500">
            {eligible.length === 1
              ? 'This item will be sent to the admin team for review.'
              : `${eligible.length} items will be sent to the admin team for review.`}{' '}
            You can keep editing them, but the admin reviews the version you submit now.
          </p>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto px-6">
          <ul className="space-y-2">
            {eligible.map((tour) => {
              const meta = approvalMeta(tour.approval_status);

              return (
                <li
                  key={tour.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 px-3.5 py-2.5"
                >
                  <span className="min-w-0 truncate text-sm font-medium text-gray-800" title={tour.title}>
                    {tour.title}
                  </span>
                  <span className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.badge}`}>
                    {meta.label}
                  </span>
                </li>
              );
            })}
          </ul>

          {blocked.length > 0 && (
            <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50 px-3.5 py-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                <IconAlertTriangle className="h-4 w-4" />
                {blocked.length} selected item{blocked.length === 1 ? '' : 's'} cannot be submitted
              </p>
              <ul className="mt-2 space-y-1.5">
                {blocked.map((tour) => (
                  <li key={tour.id} className="text-xs text-amber-800">
                    <span className="font-medium">{tour.title}</span> — {tour.submission_blocked_reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting || eligible.length === 0}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Submitting…' : `Submit ${eligible.length} item${eligible.length === 1 ? '' : 's'}`}
          </button>
        </div>
      </div>
    </div>
  );
}
