'use client';

import { IconArrowBackUp, IconSend } from '@tabler/icons-react';

type TourStatusConfirmModalProps = {
  open: boolean;
  /** true = publish (Active), false = move to draft */
  publish: boolean;
  tourTitle?: string | null;
  bulkCount?: number;
  onCancel: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
};

export default function TourStatusConfirmModal({
  open,
  publish,
  tourTitle,
  bulkCount = 0,
  onCancel,
  onConfirm,
  isLoading = false,
}: TourStatusConfirmModalProps) {
  if (!open) return null;

  const isBulk = bulkCount > 0;
  const Icon = publish ? IconSend : IconArrowBackUp;
  const accent = publish ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-600';
  const confirmClass = publish
    ? 'bg-primary text-white hover:opacity-90'
    : 'bg-gray-900 text-white hover:bg-gray-800';

  const title = publish
    ? isBulk
      ? `Publish ${bulkCount} tour${bulkCount === 1 ? '' : 's'}?`
      : 'Publish tour?'
    : isBulk
      ? `Move ${bulkCount} tour${bulkCount === 1 ? '' : 's'} to draft?`
      : 'Move tour to draft?';

  const description = publish
    ? isBulk
      ? 'Selected tours will be visible on the public site.'
      : `"${tourTitle ?? 'This tour'}" will be visible on the public site.`
    : isBulk
      ? 'Selected tours will be hidden from the public site until published again.'
      : `"${tourTitle ?? 'This tour'}" will be hidden from the public site until you publish it again.`;

  const confirmLabel = publish
    ? isLoading
      ? 'Publishing…'
      : 'Publish'
    : isLoading
      ? 'Moving…'
      : 'Move to draft';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
      <div onClick={onCancel} className="fixed inset-0 bg-black/50 backdrop-blur-sm" aria-hidden />
      <div
        className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-status-confirm-title"
      >
        <div className={`flex h-11 w-11 items-center justify-center rounded-full ${accent}`}>
          <Icon size={20} stroke={2} />
        </div>
        <h4 id="tour-status-confirm-title" className="mt-4 text-base font-semibold text-gray-900">
          {title}
        </h4>
        <p className="mt-2 text-sm text-gray-500">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-70 ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
