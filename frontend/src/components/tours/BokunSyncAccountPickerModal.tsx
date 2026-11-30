'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconCheck, IconCloudDownload, IconLoader2, IconX } from '@tabler/icons-react';
import { cn } from '@/lib/utils';

type BokunAccountOption = {
  id: number;
  name: string;
  is_active?: boolean;
  has_secret_key?: boolean;
  currency?: string;
};

type Props = {
  open: boolean;
  accounts: BokunAccountOption[];
  isLoading?: boolean;
  isStarting?: boolean;
  onClose: () => void;
  onConfirm: (accountIds: number[]) => void;
};

function SelectionMark({
  checked,
  indeterminate = false,
}: {
  checked: boolean;
  indeterminate?: boolean;
}) {
  return (
    <span
      className={cn(
        'flex h-[1.125rem] w-[1.125rem] shrink-0 items-center justify-center rounded-[5px] border transition-colors',
        checked || indeterminate
          ? 'border-primary bg-primary text-white'
          : 'border-gray-300 bg-white',
      )}
      aria-hidden
    >
      {checked && !indeterminate ? <IconCheck size={12} stroke={3} /> : null}
      {indeterminate ? <span className="block h-0.5 w-2 rounded-full bg-white" /> : null}
    </span>
  );
}

function accountInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'B';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function BokunSyncAccountPickerModal({
  open,
  accounts,
  isLoading = false,
  isStarting = false,
  onClose,
  onConfirm,
}: Props) {
  const selectable = useMemo(
    () =>
      accounts.filter(
        (account) => account.is_active !== false && account.has_secret_key !== false,
      ),
    [accounts],
  );

  const [selected, setSelected] = useState<number[]>([]);

  useEffect(() => {
    if (!open) return;
    setSelected(selectable.map((account) => Number(account.id)));
  }, [open, selectable]);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const toggle = (id: number) => {
    const key = Number(id);
    setSelected((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  };

  const allSelected = selectable.length > 0 && selected.length === selectable.length;
  const someSelected = selected.length > 0 && !allSelected;

  const toggleAll = () => {
    setSelected(allSelected ? [] : selectable.map((account) => Number(account.id)));
  };

  const canStart = selected.length > 0 && !isStarting;

  const rowBase =
    'flex w-full cursor-pointer items-center gap-3 px-3.5 py-3 text-left transition-colors';

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[10vh] sm:pt-[12vh]"
      aria-hidden={false}
    >
      <button
        type="button"
        className="absolute inset-0 cursor-pointer bg-black/50 backdrop-blur-[2px]"
        aria-label="Close dialog"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bokun-sync-picker-title"
        className="admin-dashboard relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[color:var(--admin-border)] bg-white shadow-2xl"
      >
        <div className="flex items-start gap-3 border-b border-[color:var(--admin-border)] px-4 py-3.5">
          <IconCloudDownload
            size={22}
            stroke={1.75}
            className="mt-0.5 shrink-0 text-[color:var(--admin-ink-muted)]"
          />
          <div className="min-w-0 flex-1">
            <h2
              id="bokun-sync-picker-title"
              className="text-base font-semibold text-[color:var(--admin-ink)]"
            >
              Sync from Bókun
            </h2>
            <p className="mt-0.5 text-sm leading-snug text-[color:var(--admin-ink-muted)]">
              Pick accounts to include. They run in order in a single sync job.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-[color:var(--admin-ink-muted)] transition hover:bg-[var(--admin-bg-hover)] hover:text-[color:var(--admin-ink)]"
            aria-label="Close"
          >
            <IconX className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-4">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-[color:var(--admin-ink-muted)]">
              <IconLoader2 className="h-4 w-4 animate-spin" />
              Loading accounts…
            </div>
          ) : selectable.length === 0 ? (
            <p className="rounded-xl border border-amber-200/80 bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
              No active Bókun accounts with saved credentials. Add or activate an account under
              Bókun settings first.
            </p>
          ) : (
            <>
              <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[color:var(--admin-ink-muted)]">
                  Bókun accounts
                </p>
                <p className="text-xs font-medium text-[color:var(--admin-ink-muted)]">
                  {selected.length} selected
                </p>
              </div>

              <div
                className="max-h-[min(46vh,300px)] overflow-hidden overflow-y-auto rounded-xl border border-[color:var(--admin-border)] bg-[var(--admin-bg-hover)]/20"
                role="listbox"
                aria-multiselectable="true"
                aria-label="Bókun accounts"
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={allSelected}
                  onClick={toggleAll}
                  className={cn(
                    rowBase,
                    'border-b border-[color:var(--admin-border)] font-medium',
                    allSelected || someSelected
                      ? 'bg-[var(--admin-active-bg)]'
                      : 'bg-white hover:bg-[var(--admin-bg-hover)]/60',
                  )}
                >
                  <SelectionMark checked={allSelected} indeterminate={someSelected} />
                  <span className="flex-1 text-sm text-[color:var(--admin-ink)]">
                    {allSelected ? 'Deselect all' : 'Select all accounts'}
                  </span>
                </button>

                <ul className="divide-y divide-[color:var(--admin-border)]">
                  {selectable.map((account) => {
                    const checked = selected.includes(Number(account.id));
                    const label = account.name || `Account #${account.id}`;
                    return (
                      <li key={account.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={checked}
                          onClick={() => toggle(account.id)}
                          className={cn(
                            rowBase,
                            checked
                              ? 'bg-[var(--admin-active-bg)]'
                              : 'bg-white/80 hover:bg-white',
                          )}
                        >
                          <SelectionMark checked={checked} />
                          <span
                            className={cn(
                              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold',
                              checked
                                ? 'bg-primary text-white'
                                : 'bg-[var(--admin-bg-hover)] text-[color:var(--admin-ink-muted)]',
                            )}
                          >
                            {accountInitials(label)}
                          </span>
                          <span className="min-w-0 flex-1 text-left">
                            <span className="block truncate text-sm font-semibold text-[color:var(--admin-ink)]">
                              {label}
                            </span>

                          </span>
                          <span
                            className="shrink-0 rounded-md border border-[color:var(--admin-border)] bg-[var(--admin-bg-hover)]/80 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[color:var(--admin-ink-muted)]"
                          >
                            {(account.currency || 'USD').toUpperCase()}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-[color:var(--admin-border)] bg-[var(--admin-bg-hover)]/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={isStarting}
            className="cursor-pointer rounded-md border border-[color:var(--admin-border)] bg-white px-3 py-2 text-sm font-medium text-[color:var(--admin-ink-muted)] hover:text-[color:var(--admin-ink)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canStart || selectable.length === 0}
            onClick={() => onConfirm(selected)}
            className="inline-flex min-w-[8.5rem] cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isStarting ? (
              <>
                <IconLoader2 className="h-4 w-4 animate-spin" />
                Starting…
              </>
            ) : (
              <>
                <IconCloudDownload className="h-4 w-4" />
                Start sync
                {selected.length > 0 ? ` (${selected.length})` : ''}
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
