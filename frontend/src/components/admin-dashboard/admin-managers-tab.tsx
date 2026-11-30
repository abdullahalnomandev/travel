'use client';

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
  IconPlus,
  IconPencil,
  IconTrash,
  IconEye,
  IconKey,
  IconLogin2,
  IconShieldLock,
} from '@tabler/icons-react';
import { getPageLabel } from '@/utils/adminManagers';
import { getApiErrorMessage } from '@/utils/apiError';
import { getStoredToken, getStoredUser, startImpersonation } from '@/utils/auth';
import {
  useGetManagersQuery,
  useCreateManagerMutation,
  useUpdateManagerMutation,
  useDeleteManagerMutation,
  useToggleManagerStatusMutation,
  useChangeManagerPasswordMutation,
  useImpersonateManagerMutation,
} from '@/redux/fetures/admin/managersApi';
import { useGetAdminRolesQuery } from '@/redux/fetures/admin/rolesApi';
import { useAdminAccess } from '@/hooks/useAdminAccess';
import {
  ModalShell,
  FieldLabel,
  TextInput,
  STATUS_STYLES,
  ModalHeader,
  OneTimePasswordModal,
  StatusToggle,
  ActionIconButton,
} from '@/components/admin-dashboard/admin-managers-shared';
import { ApiActivityPreloader, MANAGER_SYSTEM_ENDPOINTS } from '@/components/common/api-activity-preloader';
import { PAGE_SIZE } from '@/utils/pagination';
import AdminPagination from '@/components/admin-dashboard/admin-pagination';

const ICON_SIZE = 18;

function ManagerFormModal({ open, onClose, manager, roles, onSave, isSaving }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    status: 'Active',
    admin_role_id: '',
  });

  const activeRoles = roles.filter((role) => role.status === 'Active');

  useEffect(() => {
    if (!open) return;

    if (manager) {
      setForm({
        name: manager.name,
        email: manager.email,
        status: manager.status,
        admin_role_id: String(manager.admin_role_id || ''),
      });
    } else {
      setForm({
        name: '',
        email: '',
        status: 'Active',
        admin_role_id: activeRoles[0] ? String(activeRoles[0].id) : '',
      });
    }
  }, [manager, open, roles]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!form.name.trim() || !form.email.trim()) {
      toast.error('Name and email are required.');
      return;
    }

    if (!form.admin_role_id) {
      toast.error('Select a role for this manager.');
      return;
    }

    onSave({
      ...form,
      admin_role_id: Number(form.admin_role_id),
    });
  };

  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-lg">
      <ModalHeader
        title={manager ? 'Edit Manager' : 'Add Manager'}
        description={
          manager
            ? 'Update manager details and assigned role.'
            : 'A secure password will be generated and shown once after creation.'
        }
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <FieldLabel>Full name</FieldLabel>
          <TextInput
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="Manager name"
          />
        </div>
        <div>
          <FieldLabel>Email</FieldLabel>
          <TextInput
            type="email"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            placeholder="manager@company.com"
          />
        </div>
        <div>
          <FieldLabel>Role</FieldLabel>
          <select
            value={form.admin_role_id}
            onChange={(e) => setForm((p) => ({ ...p, admin_role_id: e.target.value }))}
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          >
            <option value="">Select role</option>
            {activeRoles.map((role) => (
              <option key={role.id} value={role.id}>{role.name}</option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel>Status</FieldLabel>
          <select
            value={form.status}
            onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-full border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600">
            Cancel
          </button>
          <button type="submit" disabled={isSaving} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-70">
            {isSaving ? 'Saving...' : manager ? 'Save Manager' : 'Add Manager'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function ManagerDetailsModal({ open, onClose, manager }) {
  if (!manager) return null;

  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-lg">
      <ModalHeader title="Manager details" onClose={onClose} />
      <div className="space-y-4 text-sm">
        <div>
          <p className="text-xs font-semibold uppercase text-gray-400">Name</p>
          <p className="font-medium text-gray-900">{manager.name}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-gray-400">Email</p>
          <p className="font-medium text-gray-900">{manager.email}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-gray-400">Role</p>
          <p className="font-medium text-gray-900">{manager.role_name || manager.role?.name || '—'}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-gray-400">Status</p>
          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[manager.status]}`}>
            {manager.status}
          </span>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase text-gray-400">Page access</p>
          <div className="flex flex-wrap gap-1.5">
            {(manager.permissions || []).map((key) => (
              <span key={key} className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                {getPageLabel(key)}
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-gray-400">Created</p>
          <p className="text-gray-700">{manager.created_at || '—'}</p>
        </div>
      </div>
    </ModalShell>
  );
}

function ChangePasswordModal({ open, onClose, manager, onSubmit, isSaving }) {
  const [form, setForm] = useState({ password: '', password_confirmation: '' });

  useEffect(() => {
    if (open) {
      setForm({ password: '', password_confirmation: '' });
    }
  }, [open, manager]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }

    if (form.password !== form.password_confirmation) {
      toast.error('Password confirmation does not match.');
      return;
    }

    onSubmit(form);
  };

  if (!manager) return null;

  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-md">
      <ModalHeader
        title="Change password"
        description={`Set a new password for ${manager.name}.`}
        onClose={onClose}
      />
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <FieldLabel>New password</FieldLabel>
          <TextInput
            type="password"
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            placeholder="Minimum 8 characters"
          />
        </div>
        <div>
          <FieldLabel>Confirm password</FieldLabel>
          <TextInput
            type="password"
            value={form.password_confirmation}
            onChange={(e) => setForm((p) => ({ ...p, password_confirmation: e.target.value }))}
            placeholder="Repeat password"
          />
        </div>
        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-full border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600">
            Cancel
          </button>
          <button type="submit" disabled={isSaving} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-70">
            {isSaving ? 'Saving...' : 'Update Password'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export default function AdminManagersTab() {
  const { user } = useAdminAccess();
  const isAdmin = user?.role === 'admin';

  const [createManager, { isLoading: isCreating }] = useCreateManagerMutation();
  const [updateManager, { isLoading: isUpdating }] = useUpdateManagerMutation();
  const [deleteManager, { isLoading: isDeleting }] = useDeleteManagerMutation();
  const [toggleStatus, { isLoading: isTogglingStatus }] = useToggleManagerStatusMutation();
  const [changePassword, { isLoading: isChangingPassword }] = useChangeManagerPasswordMutation();
  const [impersonateManager, { isLoading: isImpersonating }] = useImpersonateManagerMutation();

  const [formModal, setFormModal] = useState({ open: false, manager: null });
  const [detailsManager, setDetailsManager] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [oneTimePassword, setOneTimePassword] = useState(null);
  const [togglingManagerId, setTogglingManagerId] = useState(null);
  const [loggingInManagerId, setLoggingInManagerId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const { data: managersData, isLoading, isError, error, refetch } = useGetManagersQuery({
    page: currentPage,
    per_page: pageSize,
  });
  const { data: rolesData } = useGetAdminRolesQuery({ per_page: 100 });

  const managers = managersData?.data ?? [];
  const roles = rolesData?.data ?? [];
  const managersMeta = managersData?.meta ?? {};

  const showOneTimePassword = (manager, password) => {
    setOneTimePassword({
      name: manager.name,
      email: manager.email,
      password,
    });
  };

  const handleSaveManager = async (form) => {
    try {
      if (formModal.manager) {
        await updateManager({
          id: formModal.manager.id,
          name: form.name,
          email: form.email,
          status: form.status,
          admin_role_id: form.admin_role_id,
        }).unwrap();
        toast.success('Manager updated successfully.');
      } else {
        const result = await createManager(form).unwrap();
        showOneTimePassword(result.manager || form, result.password);
        toast.success('Manager created successfully.');
      }
      setFormModal({ open: false, manager: null });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save manager.'));
    }
  };

  const handleDeleteManager = async () => {
    if (!deleteTarget) return;

    try {
      await deleteManager(deleteTarget.id).unwrap();
      toast.success('Manager removed.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to remove manager.'));
    }
  };

  const handleToggleStatus = async (manager) => {
    setTogglingManagerId(manager.id);

    try {
      await toggleStatus(manager.id).unwrap();
      toast.success(`Manager is now ${manager.status === 'Active' ? 'inactive' : 'active'}.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update status.'));
    } finally {
      setTogglingManagerId(null);
    }
  };

  const handleLoginAsManager = async (manager) => {
    if (manager.status !== 'Active') {
      toast.error('Cannot log in as an inactive manager.');
      return;
    }

    setLoggingInManagerId(manager.id);

    try {
      const adminToken = getStoredToken();
      const adminUser = getStoredUser();
      const result = await impersonateManager(manager.id).unwrap();

      startImpersonation({
        adminToken,
        adminUser,
        managerToken: result.token,
        managerUser: result.user,
      });

      window.location.assign('/admin');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to log in as manager.'));
    } finally {
      setLoggingInManagerId(null);
    }
  };

  const handleChangePassword = async (form) => {
    if (!passwordTarget) return;

    try {
      const result = await changePassword({
        id: passwordTarget.id,
        password: form.password,
        password_confirmation: form.password_confirmation,
      }).unwrap();
      showOneTimePassword(passwordTarget, result.password);
      setPasswordTarget(null);
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to change password.'));
    }
  };

  return (
    <ApiActivityPreloader endpointNames={MANAGER_SYSTEM_ENDPOINTS}>
      <div className="space-y-6">
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
            <IconShieldLock size={20} />
          </div>
          <div>
            <p className="text-sm font-semibold text-amber-900">Manager accounts</p>
            <p className="mt-0.5 text-sm text-amber-700">
              Assign a role to each manager. Passwords are hashed in the database and only shown once when created or reset.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)] sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-gray-900">Managers ({managersMeta.total ?? managers.length})</h3>
              <p className="mt-1 text-sm text-gray-500">
                Create manager accounts and assign roles with predefined permissions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormModal({ open: true, manager: null })}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
              disabled={roles.length === 0}
            >
              <IconPlus size={16} />
              Add Manager
            </button>
          </div>

          {roles.length === 0 && (
            <p className="mb-4 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Create at least one role in the Role & Permission tab before adding managers.
            </p>
          )}

          {isLoading && <p className="py-8 text-center text-sm text-gray-500">Loading managers...</p>}

          {isError && (
            <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-4 text-sm text-red-700">
              {getApiErrorMessage(error, 'Failed to load managers.')}
              <button type="button" onClick={refetch} className="ml-2 font-semibold underline">Retry</button>
            </div>
          )}

          {!isLoading && !isError && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
                    <th className="pb-3 font-medium">Manager</th>
                    <th className="pb-3 font-medium">Role</th>
                    <th className="pb-3 font-medium">Page access</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {managers.map((manager) => (
                    <tr key={manager.id} className="hover:bg-gray-50">
                      <td className="py-3.5">
                        <p className="font-medium text-gray-900">{manager.name}</p>
                        <p className="text-xs text-gray-400">{manager.email}</p>
                      </td>
                      <td className="py-3.5 text-gray-700">{manager.role_name || manager.role?.name || '—'}</td>
                      <td className="py-3.5">
                        <div className="flex max-w-md flex-wrap gap-1.5">
                          {(manager.permissions || []).slice(0, 3).map((key) => (
                            <span key={key} className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                              {getPageLabel(key)}
                            </span>
                          ))}
                          {(manager.permissions || []).length > 3 && (
                            <span className="text-xs text-gray-400">+{manager.permissions.length - 3} more</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[manager.status]}`}>
                          {manager.status}
                        </span>
                      </td>
                      <td className="py-3.5">
                        <div className="flex items-center justify-end gap-0.5">
                          {isAdmin && (
                            <ActionIconButton
                              title="Login as manager"
                              variant="login"
                              onClick={() => handleLoginAsManager(manager)}
                              disabled={loggingInManagerId === manager.id || isImpersonating}
                            >
                              <IconLogin2 size={ICON_SIZE} stroke={1.75} />
                            </ActionIconButton>
                          )}
                          <ActionIconButton title="View details" variant="view" onClick={() => setDetailsManager(manager)}>
                            <IconEye size={ICON_SIZE} stroke={1.75} />
                          </ActionIconButton>
                          <ActionIconButton title="Edit manager" variant="edit" onClick={() => setFormModal({ open: true, manager })}>
                            <IconPencil size={ICON_SIZE} stroke={1.75} />
                          </ActionIconButton>
                          <ActionIconButton title="Change password" variant="key" onClick={() => setPasswordTarget(manager)}>
                            <IconKey size={ICON_SIZE} stroke={1.75} />
                          </ActionIconButton>
                          <StatusToggle
                            compact
                            active={manager.status === 'Active'}
                            onToggle={() => handleToggleStatus(manager)}
                            busy={togglingManagerId === manager.id || isTogglingStatus}
                          />
                          <ActionIconButton title="Delete manager" variant="delete" onClick={() => setDeleteTarget(manager)}>
                            <IconTrash size={ICON_SIZE} stroke={1.75} />
                          </ActionIconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <AdminPagination
            currentPage={managersMeta.current_page ?? currentPage}
            totalPages={managersMeta.last_page ?? 1}
            onPageChange={setCurrentPage}
            totalItems={managersMeta.total ?? managers.length}
            pageSize={pageSize}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
            itemLabel="managers"
          />
        </div>

        <ManagerFormModal
          open={formModal.open}
          manager={formModal.manager}
          roles={roles}
          onClose={() => setFormModal({ open: false, manager: null })}
          onSave={handleSaveManager}
          isSaving={isCreating || isUpdating}
        />

        <ManagerDetailsModal
          open={!!detailsManager}
          manager={detailsManager}
          onClose={() => setDetailsManager(null)}
        />

        <ChangePasswordModal
          open={!!passwordTarget}
          manager={passwordTarget}
          onClose={() => setPasswordTarget(null)}
          onSubmit={handleChangePassword}
          isSaving={isChangingPassword}
        />

        <OneTimePasswordModal
          open={!!oneTimePassword}
          credentials={oneTimePassword}
          onClose={() => setOneTimePassword(null)}
        />

        <ModalShell open={!!deleteTarget} onClose={() => setDeleteTarget(null)}>
          <h2 className="text-lg font-bold text-gray-900">Remove manager?</h2>
          <p className="mt-2 text-sm text-gray-500">
            {deleteTarget?.name} will lose access to the admin dashboard.
          </p>
          <div className="mt-5 flex gap-3">
            <button type="button" onClick={() => setDeleteTarget(null)} className="flex-1 rounded-full border border-gray-200 py-2.5 text-sm font-semibold text-gray-600">
              Cancel
            </button>
            <button type="button" onClick={handleDeleteManager} disabled={isDeleting} className="flex-1 rounded-full bg-red-500 py-2.5 text-sm font-semibold text-white disabled:opacity-70">
              {isDeleting ? 'Removing...' : 'Remove'}
            </button>
          </div>
        </ModalShell>
      </div>
    </ApiActivityPreloader>
  );
}
