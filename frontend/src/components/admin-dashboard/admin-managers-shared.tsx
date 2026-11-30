'use client';

import { createPortal } from 'react-dom';
import { toast } from 'react-toastify';
import { IconCopy, IconShieldLock, IconX } from '@tabler/icons-react';
import { AdminActionTooltip } from '@/components/admin-dashboard/admin-action-tooltip';
import { ADMIN_PAGE_GROUPS } from '@/utils/adminManagers';

export const STATUS_STYLES = {
  Active: 'bg-emerald-50 text-emerald-600',
  Inactive: 'bg-gray-100 text-gray-500',
};

export function ModalShell({ open, onClose, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative z-10 w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl`}>
        {children}
      </div>
    </div>,
    document.body
  );
}

export function FieldLabel({ children, hint }) {
  return (
    <div className="mb-1.5">
      <label className="block text-xs font-semibold text-gray-600">{children}</label>
      {hint && <p className="mt-0.5 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

export function TextInput(props) {
  return (
    <input
      {...props}
      className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
    />
  );
}

export function PageAccessPicker({ permissions, onChange, disabled = false }) {
  const togglePage = (key) => {
    if (disabled) return;
    onChange(
      permissions.includes(key)
        ? permissions.filter((p) => p !== key)
        : [...permissions, key]
    );
  };

  const toggleGroup = (groupPages) => {
    if (disabled) return;
    const keys = groupPages.map((p) => p.key);
    const allSelected = keys.every((k) => permissions.includes(k));

    if (allSelected) {
      onChange(permissions.filter((p) => !keys.includes(p)));
    } else {
      onChange([...new Set([...permissions, ...keys])]);
    }
  };

  return (
    <div className="space-y-4">
      {ADMIN_PAGE_GROUPS.map((group) => {
        const groupKeys = group.pages.map((p) => p.key);
        const allSelected = groupKeys.every((k) => permissions.includes(k));

        return (
          <div key={group.group} className="rounded-xl border border-gray-100 p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-500">{group.group}</p>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.pages)}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {allSelected ? 'Deselect all' : 'Select all'}
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {group.pages.map((page) => (
                <label
                  key={page.key}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition ${
                    permissions.includes(page.key)
                      ? 'border-primary/30 bg-primary/5 text-primary'
                      : 'border-gray-100 text-gray-700 hover:bg-gray-50'
                  } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                >
                  <input
                    type="checkbox"
                    checked={permissions.includes(page.key)}
                    disabled={disabled}
                    onChange={() => togglePage(page.key)}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  {page.label}
                </label>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export const ACTION_ICON_COLORS = {
  login: 'text-blue-600 hover:bg-blue-50',
  view: 'text-sky-600 hover:bg-sky-50',
  edit: 'text-amber-600 hover:bg-amber-50',
  key: 'text-violet-600 hover:bg-violet-50',
  delete: 'text-red-600 hover:bg-red-50',
};

export function ActionIconButton({
  title,
  onClick,
  children,
  variant = 'view',
  disabled = false,
}) {
  return (
    <AdminActionTooltip label={title} disabled={disabled}>
      <button
        type="button"
        aria-label={title}
        title={title}
        onClick={onClick}
        disabled={disabled}
        className={`flex h-9 w-9 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-50 ${
          ACTION_ICON_COLORS[variant] ?? ACTION_ICON_COLORS.view
        }`}
      >
        {children}
      </button>
    </AdminActionTooltip>
  );
}

export function StatusToggle({
  active,
  onToggle,
  disabled = false,
  busy = false,
  label = true,
  compact = false,
}) {
  if (compact) {
    const statusTip = busy ? 'Updating status…' : active ? 'Set inactive' : 'Set active';

    return (
      <AdminActionTooltip label={statusTip} disabled={disabled || busy}>
        <button
          type="button"
          role="switch"
          aria-checked={active}
          aria-label={statusTip}
          disabled={disabled || busy}
          onClick={onToggle}
          title={statusTip}
          className={`flex h-9 w-9 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-50 ${
            active ? 'text-emerald-600 hover:bg-emerald-50' : 'text-slate-400 hover:bg-slate-100'
          }`}
        >
        <span
          className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition ${
            active ? 'bg-emerald-500' : 'bg-slate-300'
          }`}
        >
          <span
            className={`inline-block h-3 w-3 rounded-full bg-white shadow transition ${
              active ? 'translate-x-3.5' : 'translate-x-0.5'
            }`}
          />
        </span>
      </button>
      </AdminActionTooltip>
    );
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      disabled={disabled || busy}
      onClick={onToggle}
      className={`inline-flex items-center gap-2.5 rounded-full border px-2 py-1 transition ${
        active
          ? 'border-emerald-200 bg-emerald-50'
          : 'border-gray-200 bg-gray-50'
      } ${disabled || busy ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:shadow-sm'}`}
    >
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
          active ? 'bg-emerald-500' : 'bg-gray-300'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
            active ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </span>
      {label && (
        <span className={`min-w-[52px] text-left text-xs font-semibold ${active ? 'text-emerald-700' : 'text-gray-500'}`}>
          {busy ? 'Updating...' : active ? 'Active' : 'Inactive'}
        </span>
      )}
    </button>
  );
}

export function OneTimePasswordModal({ open, credentials, onClose }) {
  if (!credentials) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(credentials.password);
      toast.success('Password copied.');
    } catch {
      toast.error('Could not copy password.');
    }
  };

  return (
    <ModalShell open={open} onClose={onClose}>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50">
        <IconShieldLock className="h-6 w-6 text-amber-600" />
      </div>
      <h2 className="text-lg font-bold text-gray-900">One-time password</h2>
      <p className="mt-2 text-sm text-amber-700">
        This password is shown only once. Copy it now and share it securely with{' '}
        <strong>{credentials.name}</strong>. It will not be visible again.
      </p>
      <div className="mt-4 space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-4 text-sm">
        <div>
          <p className="text-xs font-semibold uppercase text-gray-400">Email</p>
          <p className="font-medium text-gray-900">{credentials.email}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-gray-400">Password</p>
          <div className="mt-1 flex items-center gap-2">
            <code className="rounded-lg bg-white px-3 py-2 font-mono text-sm text-gray-900 ring-1 ring-gray-200">
              {credentials.password}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-full p-2 text-gray-500 hover:bg-white hover:text-primary"
            >
              <IconCopy size={16} />
            </button>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white"
      >
        I have saved the password
      </button>
    </ModalShell>
  );
}

export function ModalHeader({ title, description, onClose }) {
  return (
    <div className="mb-4 flex items-start justify-between">
      <div>
        <h2 className="text-lg font-bold text-gray-900">{title}</h2>
        {description && <p className="text-sm text-gray-500">{description}</p>}
      </div>
      <button type="button" onClick={onClose} className="rounded-full p-1 text-gray-400 hover:bg-gray-100">
        <IconX size={18} />
      </button>
    </div>
  );
}
