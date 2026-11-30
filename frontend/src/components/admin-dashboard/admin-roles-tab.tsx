'use client';

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
  IconPlus,
  IconPencil,
  IconTrash,
  IconEye,
} from '@tabler/icons-react';
import { getPageLabel } from '@/utils/adminManagers';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  useGetAdminRolesQuery,
  useCreateAdminRoleMutation,
  useUpdateAdminRoleMutation,
  useDeleteAdminRoleMutation,
  useToggleAdminRoleStatusMutation,
} from '@/redux/fetures/admin/rolesApi';
import {
  ModalShell,
  FieldLabel,
  TextInput,
  PageAccessPicker,
  STATUS_STYLES,
  ModalHeader,
  StatusToggle,
  ActionIconButton,
} from '@/components/admin-dashboard/admin-managers-shared';
import { ApiActivityPreloader, MANAGER_SYSTEM_ENDPOINTS } from '@/components/common/api-activity-preloader';
import { PAGE_SIZE } from '@/utils/pagination';
import AdminPagination from '@/components/admin-dashboard/admin-pagination';

const ICON_SIZE = 18;

function RoleFormModal({ open, onClose, role, onSave, isSaving }) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    status: 'Active',
    permissions: ['dashboard'],
  });

  useEffect(() => {
    if (!open) return;

    if (role) {
      setForm({
        name: role.name,
        description: role.description || '',
        status: role.status,
        permissions: [...(role.permissions || ['dashboard'])],
      });
    } else {
      setForm({
        name: '',
        description: '',
        status: 'Active',
        permissions: ['dashboard'],
      });
    }
  }, [role, open]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.error('Role name is required.');
      return;
    }

    if (form.permissions.length === 0) {
      toast.error('Select at least one permission.');
      return;
    }

    onSave(form);
  };

  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-2xl">
      <ModalHeader
        title={role ? 'Edit Role' : 'Create Role'}
        description={role ? 'Update role details and page permissions.' : 'Define a permission set for managers.'}
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel>Role name</FieldLabel>
            <TextInput
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Operations Manager"
            />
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
        </div>

        <div>
          <FieldLabel>Description</FieldLabel>
          <TextInput
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Optional description"
          />
        </div>

        <div>
          <FieldLabel hint="Pages managers with this role can access">Permissions</FieldLabel>
          <PageAccessPicker
            permissions={form.permissions}
            onChange={(permissions) => setForm((p) => ({ ...p, permissions }))}
          />
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-full border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600">
            Cancel
          </button>
          <button type="submit" disabled={isSaving} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-70">
            {isSaving ? 'Saving...' : role ? 'Save Role' : 'Create Role'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function RoleDetailsModal({ open, onClose, role }) {
  if (!role) return null;

  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-lg">
      <ModalHeader title="Role details" onClose={onClose} />
      <div className="space-y-4 text-sm">
        <div>
          <p className="text-xs font-semibold uppercase text-gray-400">Name</p>
          <p className="font-medium text-gray-900">{role.name}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-gray-400">Description</p>
          <p className="text-gray-700">{role.description || '—'}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-gray-400">Status</p>
          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[role.status]}`}>
            {role.status}
          </span>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase text-gray-400">Permissions</p>
          <div className="flex flex-wrap gap-1.5">
            {(role.permissions || []).map((key) => (
              <span key={key} className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                {getPageLabel(key)}
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-gray-400">Managers assigned</p>
          <p className="font-medium text-gray-900">{role.managers_count ?? 0}</p>
        </div>
      </div>
    </ModalShell>
  );
}

export default function AdminRolesTab() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const { data, isLoading, isError, error, refetch } = useGetAdminRolesQuery({
    page: currentPage,
    per_page: pageSize,
  });
  const roles = data?.data ?? [];
  const rolesMeta = data?.meta ?? {};
  const [createRole, { isLoading: isCreating }] = useCreateAdminRoleMutation();
  const [updateRole, { isLoading: isUpdating }] = useUpdateAdminRoleMutation();
  const [deleteRole, { isLoading: isDeleting }] = useDeleteAdminRoleMutation();
  const [toggleStatus] = useToggleAdminRoleStatusMutation();

  const [formModal, setFormModal] = useState({ open: false, role: null });
  const [detailsRole, setDetailsRole] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [togglingRoleId, setTogglingRoleId] = useState(null);

  const handleSave = async (form) => {
    try {
      if (formModal.role) {
        await updateRole({ id: formModal.role.id, ...form }).unwrap();
        toast.success('Role updated successfully.');
      } else {
        await createRole(form).unwrap();
        toast.success('Role created successfully.');
      }
      setFormModal({ open: false, role: null });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save role.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteRole(deleteTarget.id).unwrap();
      toast.success('Role deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete role.'));
    }
  };

  const handleToggleStatus = async (role) => {
    setTogglingRoleId(role.id);

    try {
      await toggleStatus(role.id).unwrap();
      toast.success(`Role is now ${role.status === 'Active' ? 'inactive' : 'active'}.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update status.'));
    } finally {
      setTogglingRoleId(null);
    }
  };

  return (
    <ApiActivityPreloader endpointNames={MANAGER_SYSTEM_ENDPOINTS}>
      <div className="space-y-6">
      <div className="rounded-2xl bg-white p-5 shadow-[0_0px_30px_rgba(0,0,0,0.06)] sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-gray-900">Roles & Permissions ({rolesMeta.total ?? roles.length})</h3>
            <p className="mt-1 text-sm text-gray-500">
              Create permission sets and assign them to managers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormModal({ open: true, role: null })}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
          >
            <IconPlus size={16} />
            Add Role
          </button>
        </div>

        {isLoading && <p className="py-8 text-center text-sm text-gray-500">Loading roles...</p>}

        {isError && (
          <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-4 text-sm text-red-700">
            {getApiErrorMessage(error, 'Failed to load roles.')}
            <button type="button" onClick={refetch} className="ml-2 font-semibold underline">Retry</button>
          </div>
        )}

        {!isLoading && !isError && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
                  <th className="pb-3 font-medium">Role</th>
                  <th className="pb-3 font-medium">Permissions</th>
                  <th className="pb-3 font-medium">Managers</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {roles.map((role) => (
                  <tr key={role.id} className="hover:bg-gray-50">
                    <td className="py-3.5">
                      <p className="font-medium text-gray-900">{role.name}</p>
                      {role.description && <p className="text-xs text-gray-400">{role.description}</p>}
                    </td>
                    <td className="py-3.5">
                      <div className="flex max-w-md flex-wrap gap-1.5">
                        {(role.permissions || []).slice(0, 4).map((key) => (
                          <span key={key} className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                            {getPageLabel(key)}
                          </span>
                        ))}
                        {(role.permissions || []).length > 4 && (
                          <span className="text-xs text-gray-400">+{role.permissions.length - 4} more</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 text-gray-700">{role.managers_count ?? 0}</td>
                    <td className="py-3.5">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[role.status]}`}>
                        {role.status}
                      </span>
                    </td>
                    <td className="py-3.5">
                      <div className="flex items-center justify-end gap-0.5">
                        <ActionIconButton title="View details" variant="view" onClick={() => setDetailsRole(role)}>
                          <IconEye size={ICON_SIZE} stroke={1.75} />
                        </ActionIconButton>
                        <ActionIconButton title="Edit role" variant="edit" onClick={() => setFormModal({ open: true, role })}>
                          <IconPencil size={ICON_SIZE} stroke={1.75} />
                        </ActionIconButton>
                        <StatusToggle
                          compact
                          active={role.status === 'Active'}
                          onToggle={() => handleToggleStatus(role)}
                          busy={togglingRoleId === role.id}
                        />
                        <ActionIconButton title="Delete role" variant="delete" onClick={() => setDeleteTarget(role)}>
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
          currentPage={rolesMeta.current_page ?? currentPage}
          totalPages={rolesMeta.last_page ?? 1}
          onPageChange={setCurrentPage}
          totalItems={rolesMeta.total ?? roles.length}
          pageSize={pageSize}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          itemLabel="roles"
        />
      </div>

      <RoleFormModal
        open={formModal.open}
        role={formModal.role}
        onClose={() => setFormModal({ open: false, role: null })}
        onSave={handleSave}
        isSaving={isCreating || isUpdating}
      />

      <RoleDetailsModal
        open={!!detailsRole}
        role={detailsRole}
        onClose={() => setDetailsRole(null)}
      />

      <ModalShell open={!!deleteTarget} onClose={() => setDeleteTarget(null)}>
        <h2 className="text-lg font-bold text-gray-900">Delete role?</h2>
        <p className="mt-2 text-sm text-gray-500">
          {deleteTarget?.name} will be removed. Roles assigned to managers cannot be deleted.
        </p>
        <div className="mt-5 flex gap-3">
          <button type="button" onClick={() => setDeleteTarget(null)} className="flex-1 rounded-full border border-gray-200 py-2.5 text-sm font-semibold text-gray-600">
            Cancel
          </button>
          <button type="button" onClick={handleDelete} disabled={isDeleting} className="flex-1 rounded-full bg-red-500 py-2.5 text-sm font-semibold text-white disabled:opacity-70">
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </ModalShell>
      </div>
    </ApiActivityPreloader>
  );
}
