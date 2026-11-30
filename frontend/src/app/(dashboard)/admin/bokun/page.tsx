'use client';

import {
  useArchiveAdminBokunAccountMutation,
  useCreateAdminBokunAccountMutation,
  useGetAdminBokunSettingsQuery,
  useRestoreAdminBokunAccountMutation,
  useTestAdminBokunConnectionMutation,
  useUpdateAdminBokunAccountMutation,
} from '@/redux/fetures/admin/bokunApi';
import { AdminActionTooltip } from '@/components/admin-dashboard/admin-action-tooltip';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  IconEye,
  IconEyeOff,
  IconKey,
  IconLoader2,
  IconPencil,
  IconPlugConnected,
  IconArchive,
  IconPlus,
  IconRotate,
} from '@tabler/icons-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-toastify';

export type BokunAccountRow = {
  id?: number;
  name: string;
  access_key: string;
  secret_key: string;
  has_secret_key: boolean;
  is_primary?: boolean;
  is_active?: boolean;
};

const emptyForm = (): BokunAccountRow => ({
  name: '',
  access_key: '',
  secret_key: '',
  has_secret_key: false,
});

function maskKey(key: string) {
  if (!key) return '—';
  if (key.length <= 8) return '••••••••';
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}

function mapAccounts(data: { accounts?: unknown[] } | undefined): BokunAccountRow[] {
  const list = data?.accounts;
  if (!Array.isArray(list)) return [];

  return list.map((item: Record<string, unknown>) => ({
    id: typeof item.id === 'number' ? item.id : undefined,
    name: String(item.name || ''),
    access_key: String(item.access_key || ''),
    secret_key: '',
    has_secret_key: Boolean(item.has_secret_key),
    is_primary: Boolean(item.is_primary),
    is_active: item.is_active !== false,
  }));
}

const fieldInputClass =
  'w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-primary focus:ring-4 focus:ring-primary/10';

function AccountFormModal({
  open,
  mode,
  initial,
  onClose,
  onSubmit,
  submitting,
}: {
  open: boolean;
  mode: 'create' | 'edit';
  initial: BokunAccountRow | null;
  onClose: () => void;
  onSubmit: (row: BokunAccountRow) => void | Promise<void>;
  submitting: boolean;
}) {
  const [form, setForm] = useState<BokunAccountRow>(emptyForm());
  const [showSecret, setShowSecret] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setShowSecret(false);
    setForm(initial ? { ...initial, secret_key: '' } : emptyForm());
  }, [open, initial]);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const id = window.requestAnimationFrame(() => {
      nameInputRef.current?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(id);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.access_key.trim()) {
      toast.error('Name and access key are required.');
      return;
    }
    if (mode === 'create' && !form.secret_key.trim()) {
      toast.error('Secret key is required for new accounts.');
      return;
    }
    await onSubmit(form);
  };

  if (!open) return null;

  const title = mode === 'edit' ? 'Edit Bókun account' : 'Add Bókun account';
  const badge = mode === 'edit' ? 'Update' : 'New account';

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh] sm:pt-[14vh]"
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
        aria-labelledby="bokun-account-modal-title"
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[color:var(--admin-border)] bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-[color:var(--admin-border)] px-4 py-3">
          <IconKey size={22} stroke={1.75} className="shrink-0 text-[color:var(--admin-ink-muted)]" />
          <div className="min-w-0 flex-1">
            <h3
              id="bokun-account-modal-title"
              className="truncate text-base font-semibold text-[color:var(--admin-ink)]"
            >
              {title}
            </h3>
            <p className="truncate text-sm text-[color:var(--admin-ink-muted)]">API Credentials</p>
          </div>
          <span
            className="hidden shrink-0 rounded-md border border-[color:var(--admin-border)] bg-[var(--admin-bg-hover)] px-2 py-0.5 text-xs font-medium text-[color:var(--admin-ink-muted)] sm:inline"
          >
            {badge}
          </span>
          <kbd
            className="shrink-0 rounded-md border border-[color:var(--admin-border)] bg-[var(--admin-bg-hover)] px-2 py-0.5 text-[11px] font-medium text-[color:var(--admin-ink-muted)]"
          >
            Esc
          </kbd>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="max-h-[min(52vh,420px)] space-y-4 overflow-y-auto px-4 py-4">
            <label className="block space-y-1.5" htmlFor="bokun-acc-name">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Account name</span>
              <input
                ref={nameInputRef}
                id="bokun-acc-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={fieldInputClass}
                placeholder="e.g. Main supplier"
                autoComplete="off"
              />
            </label>

            <label className="block space-y-1.5" htmlFor="bokun-acc-access">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Access key</span>
              <input
                id="bokun-acc-access"
                value={form.access_key}
                onChange={(e) => setForm({ ...form, access_key: e.target.value })}
                className={`${fieldInputClass} font-mono`}
                autoComplete="off"
                spellCheck={false}
              />
            </label>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500" htmlFor="bokun-acc-secret">
                Secret key
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="bokun-acc-secret"
                  type={showSecret ? 'text' : 'password'}
                  value={form.secret_key}
                  onChange={(e) => setForm({ ...form, secret_key: e.target.value })}
                  placeholder={form.has_secret_key ? 'Leave blank to keep current' : 'Required'}
                  className={`${fieldInputClass} min-w-0 flex-1 font-mono`}
                  autoComplete="new-password"
                  spellCheck={false}
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((v) => !v)}
                  className="shrink-0 cursor-pointer rounded-lg border border-gray-200 bg-white p-2.5 text-gray-500 hover:border-gray-300 hover:text-gray-800"
                  aria-label={showSecret ? 'Hide secret' : 'Show secret'}
                >
                  {showSecret ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[color:var(--admin-border)] bg-[var(--admin-bg-hover)]/40 px-4 py-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="cursor-pointer rounded-md border border-[color:var(--admin-border)] bg-white px-3 py-2 text-sm font-medium text-[color:var(--admin-ink-muted)] hover:text-[color:var(--admin-ink)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-w-[7.5rem] cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <IconLoader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? 'Saving…' : mode === 'edit' ? 'Save changes' : 'Create account'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

export default function AdminBokunPage() {
  const { data, isLoading, isFetching, refetch } = useGetAdminBokunSettingsQuery();
  const [createAccount, { isLoading: creating }] = useCreateAdminBokunAccountMutation();
  const [updateAccount, { isLoading: updating }] = useUpdateAdminBokunAccountMutation();
  const [archiveAccount, { isLoading: archiving }] = useArchiveAdminBokunAccountMutation();
  const [restoreAccount, { isLoading: restoring }] = useRestoreAdminBokunAccountMutation();
  const [testConnection, { isLoading: testing }] = useTestAdminBokunConnectionMutation();

  const rows = useMemo(() => mapAccounts(data), [data]);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editing, setEditing] = useState<BokunAccountRow | null>(null);
  const [testingId, setTestingId] = useState<number | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const activeCount = useMemo(() => rows.filter((r) => r.is_active).length, [rows]);

  const modalSubmitting = creating || updating;
  const tableBusy = modalSubmitting || archiving || restoring || testing || isFetching;

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditing(null);
  }, []);

  const openCreate = () => {
    setModalMode('create');
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (row: BokunAccountRow) => {
    setModalMode('edit');
    setEditing(row);
    setModalOpen(true);
  };

  const handleModalSubmit = async (form: BokunAccountRow) => {
    try {
      if (modalMode === 'create') {
        await createAccount({
          name: form.name.trim(),
          access_key: form.access_key.trim(),
          secret_key: form.secret_key.trim(),
        }).unwrap();
        toast.success('Bókun account created.');
      } else if (editing?.id) {
        await updateAccount({
          id: editing.id,
          name: form.name.trim(),
          access_key: form.access_key.trim(),
          ...(form.secret_key.trim() ? { secret_key: form.secret_key.trim() } : {}),
        }).unwrap();
        toast.success('Bókun account updated.');
      }
      closeModal();
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save Bókun account.'));
    }
  };

  const handleArchive = async (row: BokunAccountRow) => {
    if (!row.id || !row.is_active) return;
    if (activeCount <= 1) {
      toast.error('At least one active Bókun account is required.');
      return;
    }
    const ok = window.confirm(
      `Archive "${row.name || 'this account'}"? It will no longer be used for sync. You can restore it later.`,
    );
    if (!ok) return;

    setTogglingId(row.id);
    try {
      await archiveAccount(row.id).unwrap();
      toast.success('Account archived.');
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to archive account.'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleRestore = async (row: BokunAccountRow) => {
    if (!row.id || row.is_active) return;

    setTogglingId(row.id);
    try {
      await restoreAccount(row.id).unwrap();
      toast.success('Account restored.');
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to restore account.'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleTest = async (row: BokunAccountRow) => {
    setTestingId(row.id ?? -1);
    try {
      const result = await testConnection({
        account_id: row.id,
        access_key: row.access_key,
      }).unwrap();
      toast.success(result.message || 'Connected to Bókun.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Connection test failed.'));
    } finally {
      setTestingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-500">
        <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading Bókun accounts…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Bókun accounts</h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage API credentials. Tour sync uses the primary account (lowest id, USD).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={tableBusy}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <IconPlus className="h-4 w-4" />
          Add account
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100 text-sm">
            <thead className="bg-gray-50/80">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Access key
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Secret
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-14 text-center">
                    <p className="text-gray-500">No Bókun accounts yet.</p>
                    <button
                      type="button"
                      onClick={openCreate}
                      className="mt-3 cursor-pointer text-sm font-semibold text-primary hover:underline"
                    >
                      Create your first account
                    </button>
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className={row.is_active ? 'hover:bg-gray-50/50' : 'bg-gray-50/80 opacity-75 hover:bg-gray-50'}
                  >
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {row.name || '—'}
                      {!row.is_active ? (
                        <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold uppercase text-gray-600">
                          Archived
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">{maskKey(row.access_key)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          row.has_secret_key
                            ? 'text-emerald-700'
                            : 'font-medium text-amber-700'
                        }
                      >
                        {row.has_secret_key ? 'Configured' : 'Missing'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <AdminActionTooltip
                          label={
                            !row.is_active
                              ? 'Restore account to test'
                              : !row.has_secret_key
                                ? 'Add a secret key first'
                                : 'Test connection'
                          }
                          disabled={tableBusy || !row.is_active || !row.has_secret_key}
                        >
                          <button
                            type="button"
                            onClick={() => handleTest(row)}
                            disabled={tableBusy || !row.is_active || !row.has_secret_key}
                            aria-label="Test connection"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {testingId === row.id ? (
                              <IconLoader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <IconPlugConnected className="h-3.5 w-3.5" />
                            )}
                            Test
                          </button>
                        </AdminActionTooltip>
                        <AdminActionTooltip label="Edit account" disabled={tableBusy}>
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            disabled={tableBusy}
                            className="cursor-pointer rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                            aria-label="Edit account"
                          >
                            <IconPencil className="h-4 w-4" />
                          </button>
                        </AdminActionTooltip>
                        {row.is_active ? (
                          <AdminActionTooltip
                            label="Archive account"
                            disabled={tableBusy || activeCount <= 1}
                          >
                            <button
                              type="button"
                              onClick={() => handleArchive(row)}
                              disabled={tableBusy || activeCount <= 1}
                              className="cursor-pointer rounded-lg border border-gray-200 p-1.5 text-gray-500 hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-40"
                              aria-label="Archive account"
                            >
                              {togglingId === row.id ? (
                                <IconLoader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <IconArchive className="h-4 w-4" />
                              )}
                            </button>
                          </AdminActionTooltip>
                        ) : (
                          <AdminActionTooltip label="Restore account" disabled={tableBusy}>
                            <button
                              type="button"
                              onClick={() => handleRestore(row)}
                              disabled={tableBusy}
                              className="cursor-pointer rounded-lg border border-gray-200 p-1.5 text-gray-500 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                              aria-label="Restore account"
                            >
                              {togglingId === row.id ? (
                                <IconLoader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <IconRotate className="h-4 w-4" />
                              )}
                            </button>
                          </AdminActionTooltip>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {data?.last_synced_at ? (
        <p className="text-xs text-gray-500">
          Last tour sync: {new Date(data.last_synced_at).toLocaleString()}
          {data.last_sync_status ? ` · ${data.last_sync_status}` : ''}
        </p>
      ) : null}

      <AccountFormModal
        open={modalOpen}
        mode={modalMode}
        initial={editing}
        onClose={closeModal}
        onSubmit={handleModalSubmit}
        submitting={modalSubmitting}
      />
    </div>
  );
}
