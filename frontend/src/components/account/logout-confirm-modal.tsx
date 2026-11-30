'use client';

import { createPortal } from 'react-dom';
import { IconLogout, IconX, IconAlertTriangle } from '@tabler/icons-react';

export default function LogoutConfirmModal({
  open,
  onClose,
  onConfirm,
  loading = false,
  title = 'Log out?',
  description = "You'll need to sign in again to access your account.",
}) {
  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={loading ? undefined : onClose}
      />
      <div className="relative z-10 w-full max-w-sm rounded-xl border border-black/10 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500/10">
            <IconAlertTriangle size={22} stroke={2} className="text-red-500" />
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full text-black/40 transition-colors hover:bg-black/5 hover:text-black disabled:opacity-40"
          >
            <IconX size={16} stroke={2} />
          </button>
        </div>

        <h2 className="text-base font-semibold text-black">{title}</h2>
        <p className="mt-1.5 text-sm text-black/50">{description}</p>

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 rounded-full border border-black/10 py-2.5 text-sm font-medium text-black/70 transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-red-500 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <IconLogout size={16} stroke={2} />
            {loading ? 'Logging out...' : 'Log out'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
