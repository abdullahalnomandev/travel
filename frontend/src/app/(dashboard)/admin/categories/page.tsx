'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-toastify';
import {
  IconAlertTriangle,
  IconChevronDown,
  IconFilter,
  IconPencil,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from '@tabler/icons-react';
import { AdminTableActionButton } from '@/components/admin-dashboard/admin-table-action-button';
import {
  useCreateAdminCategoryMutation,
  useDeleteAdminCategoryMutation,
  useGetAdminCategoriesQuery,
  useUpdateAdminCategoryMutation,
} from '@/redux/fetures/admin/categoriesApi';
import { getApiErrorMessage } from '@/utils/apiError';
import { useDebouncedValue } from '@/hooks/useTourSearch';
import TablePagination from '@/components/common/table-pagination';
import { PAGE_SIZE } from '@/utils/pagination';

const STATUS_OPTIONS = ['All Statuses', 'Active', 'Draft'];
const EMPTY_FORM = { name: '', status: 'Active' };

function ModalShell({ open, onClose, children }) {
  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        {children}
      </div>
    </div>,
    document.body
  );
}

function CategoryFormModal({ open, mode, category, onClose, onSave, isSaving }) {
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (!open) return;
    setForm(mode === 'edit' && category
      ? { name: category.name || '', status: category.status || 'Active' }
      : EMPTY_FORM);
  }, [open, mode, category]);

  if (!open) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    onSave({ name: form.name.trim(), status: form.status });
  };

  return (
    <ModalShell open={open} onClose={onClose}>
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            {mode === 'edit' ? 'Edit category' : 'Add category'}
          </h2>
          <p className="text-sm text-gray-500">
            {mode === 'edit' ? 'Rename this category for your tours.' : 'Create a category for your catalog.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
        >
          <IconX className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Name</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. Arts & Culture"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Status</label>
          <select
            value={form.status}
            onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          >
            <option value="Active">Active</option>
            <option value="Draft">Draft</option>
          </select>
        </div>
        {category?.from_bokun && (
          <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-800">
            This category was created from Bókun. Renaming it will not be overwritten on the next sync.
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-70"
          >
            {isSaving ? 'Saving...' : mode === 'edit' ? 'Save changes' : 'Create category'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function DeleteConfirmModal({ category, onClose, onConfirm, isDeleting }) {
  if (!category) return null;

  return (
    <ModalShell open onClose={onClose}>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
        <IconAlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-bold text-gray-900">Delete category?</h2>
      <p className="mt-2 text-sm text-gray-500">
        {category.tours_count > 0
          ? `"${category.name}" is used by ${category.tours_count} tour${category.tours_count === 1 ? '' : 's'}. Reassign those tours first.`
          : `This will permanently delete "${category.name}".`}
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onConfirm(category)}
          disabled={isDeleting || category.tours_count > 0}
          className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-70"
        >
          {isDeleting ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </ModalShell>
  );
}


export default function Page() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All Statuses');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('add');
  const [activeCategory, setActiveCategory] = useState(null);
  const [deletingCategory, setDeletingCategory] = useState(null);

  const debouncedSearch = useDebouncedValue(search, 300);
  const { data, isLoading, isFetching, isError, error, refetch } = useGetAdminCategoriesQuery({
    search: debouncedSearch || undefined,
    status: status === 'All Statuses' ? undefined : status,
    page: currentPage,
    per_page: pageSize,
  });
  const [createCategory, { isLoading: isCreating }] = useCreateAdminCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] = useUpdateAdminCategoryMutation();
  const [deleteCategory, { isLoading: isDeleting }] = useDeleteAdminCategoryMutation();

  const categories = data?.data ?? [];
  const totalItems = data?.meta?.total ?? 0;
  const totalPages = data?.meta?.last_page ?? 1;

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, status]);

  const handleSave = async (payload) => {
    try {
      if (formMode === 'edit' && activeCategory?.id) {
        await updateCategory({ id: activeCategory.id, ...payload }).unwrap();
        toast.success('Category updated.');
      } else {
        await createCategory(payload).unwrap();
        toast.success('Category created.');
      }
      setFormOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to save category.'));
    }
  };

  const handleConfirmDelete = async (category) => {
    try {
      await deleteCategory(category.id).unwrap();
      toast.success('Category deleted.');
      setDeletingCategory(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to delete category.'));
    }
  };

  return (
    <div>
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:p-6">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative w-full lg:max-w-xs">
              <IconSearch className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search categories..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
            <div className="relative">
              <IconFilter className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="appearance-none rounded-lg border border-gray-200 bg-white py-2.5 pl-10 pr-8 text-sm font-medium text-gray-700 outline-none transition hover:border-primary/40"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <IconChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setFormMode('add');
              setActiveCategory(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 cursor-pointer"
          >
            <IconPlus className="h-4 w-4" />
            Add category
          </button>
        </div>

        <div className="border-t border-gray-100">
          {isLoading && (
            <p className="py-16 text-center text-sm text-gray-500">Loading categories...</p>
          )}

          {isError && (
            <div className="px-4 py-8 sm:px-6">
              <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-4 text-sm text-red-700">
                {getApiErrorMessage(error, 'Failed to load categories.')}
                <button type="button" onClick={refetch} className="ml-2 font-semibold underline">
                  Retry
                </button>
              </div>
            </div>
          )}

          {!isLoading && !isError && categories.length === 0 && (
            <div className="px-4 py-16 text-center text-sm text-gray-400 sm:px-6">
              {isFetching ? 'Loading categories...' : 'No categories yet. Create one or sync from Bókun.'}
            </div>
          )}

          {!isLoading && !isError && categories.length > 0 && (
            <>
              <div className="space-y-3 p-4 lg:hidden">
                {categories.map((category) => (
                  <article
                    key={category.id}
                    className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900">{category.name}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {category.from_bokun ? (
                            <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
                              Bókun
                            </span>
                          ) : (
                            <span className="text-xs text-gray-500">Manual</span>
                          )}
                          <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${category.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'}`}>
                            {category.status}
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <AdminTableActionButton
                          tooltip="Edit category"
                          rounded="lg"
                          onClick={() => {
                            setFormMode('edit');
                            setActiveCategory(category);
                            setFormOpen(true);
                          }}
                        >
                          <IconPencil className="h-4 w-4" />
                        </AdminTableActionButton>
                        <AdminTableActionButton
                          tooltip="Delete category"
                          variant="danger"
                          rounded="lg"
                          onClick={() => setDeletingCategory(category)}
                        >
                          <IconTrash className="h-4 w-4" />
                        </AdminTableActionButton>
                      </div>
                    </div>
                    <p className="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-500">
                      {category.tours_count ?? 0} tours
                    </p>
                  </article>
                ))}
              </div>

              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-y border-gray-100 bg-gray-50/80 text-[0.8125rem] uppercase tracking-[0.2px] text-gray-500">
                      <th className="whitespace-nowrap px-6 py-3.5 font-medium">Name</th>
                      <th className="whitespace-nowrap px-4 py-3.5 font-medium">Source</th>
                      <th className="whitespace-nowrap px-4 py-3.5 font-medium">Tours</th>
                      <th className="whitespace-nowrap px-4 py-3.5 font-medium">Status</th>
                      <th className="whitespace-nowrap px-6 py-3.5 text-center font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((category) => (
                      <tr
                        key={category.id}
                        className="border-b border-gray-100 text-gray-700 transition-colors last:border-b-0 hover:bg-gray-50/70"
                      >
                        <td className="px-6 py-4 font-medium text-gray-900">{category.name}</td>
                        <td className="whitespace-nowrap px-4 py-4">
                          {category.from_bokun ? (
                            <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
                              Bókun
                            </span>
                          ) : (
                            <span className="text-gray-500">Manual</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-gray-600">{category.tours_count ?? 0}</td>
                        <td className="whitespace-nowrap px-4 py-4">
                          <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${category.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'}`}>
                            {category.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center justify-center gap-1">
                            <AdminTableActionButton
                              tooltip="Edit category"
                              rounded="lg"
                              onClick={() => {
                                setFormMode('edit');
                                setActiveCategory(category);
                                setFormOpen(true);
                              }}
                            >
                              <IconPencil className="h-4 w-4" />
                            </AdminTableActionButton>
                            <AdminTableActionButton
                              tooltip="Delete category"
                              variant="danger"
                              rounded="lg"
                              onClick={() => setDeletingCategory(category)}
                            >
                              <IconTrash className="h-4 w-4" />
                            </AdminTableActionButton>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {!isLoading && !isError && (
          <TablePagination
            currentPage={data?.meta?.current_page ?? currentPage}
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

      <CategoryFormModal
        open={formOpen}
        mode={formMode}
        category={activeCategory}
        onClose={() => setFormOpen(false)}
        onSave={handleSave}
        isSaving={isCreating || isUpdating}
      />
      <DeleteConfirmModal
        category={deletingCategory}
        onClose={() => setDeletingCategory(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
}
