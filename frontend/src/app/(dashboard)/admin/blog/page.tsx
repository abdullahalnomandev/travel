'use client';
import { PAGE_SIZE } from '@/utils/pagination';
import TablePagination from '@/components/common/table-pagination';
import { AdminTableActionButton } from '@/components/admin-dashboard/admin-table-action-button';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  IconSearch,
  IconChevronDown,
  IconPlus,
  IconEdit,
  IconTrash,
  IconFilter,
  IconMessageCircle,
} from '@tabler/icons-react';
import { toast } from 'react-toastify';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  useGetAdminBlogPostsQuery,
  useDeleteBlogPostMutation,
  useToggleBlogPostStatusMutation,
} from '@/redux/fetures/admin/blogApi';
import { extractPaginatedData } from '@/utils/blogPublic';
import GlobalLoading from '@/components/common/global-loading';
import { CATEGORIES } from '@/components/admin/blog/admin-blog-post-form';
import { resolveStorageUrl } from '@/utils/storageUrl';

const CATEGORY_FILTER_OPTIONS = ['All Categories', ...CATEGORIES];
const STATUS_FILTER_OPTIONS = ['All Status', 'Published', 'Draft'];

const STATUS_STYLES = {
  Published: 'bg-emerald-50 text-emerald-600',
  Draft: 'bg-gray-100 text-gray-500',
};

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function Dropdown({ value, options, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:border-primary/40"
      >
        <IconFilter className="h-4 w-4 text-gray-400" />
        {value}
        <IconChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-20 mt-2 w-48 max-h-64 overflow-y-auto rounded-2xl border border-gray-100 bg-white p-1.5 shadow-2xl">
            {options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm transition ${value === opt ? 'bg-primary/5 font-semibold text-primary' : 'text-gray-700 hover:bg-gray-50'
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

function StatusToggle({ status, onToggle }) {
  const isPublished = status === 'Published';
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={`flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold transition ${STATUS_STYLES[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${isPublished ? 'bg-emerald-500' : 'bg-gray-400'}`} />
      {status}
    </button>
  );
}

function BlogToolbar({ search, onSearchChange, category, onCategoryChange, status, onStatusChange }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
        <div className="relative flex-1 sm:max-w-xs">
          <IconSearch className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search posts or authors..."
            className="w-full rounded-full border border-gray-200 py-2.5 pl-11 pr-4 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>
        <Dropdown value={category} options={CATEGORY_FILTER_OPTIONS} onChange={onCategoryChange} />
        <Dropdown value={status} options={STATUS_FILTER_OPTIONS} onChange={onStatusChange} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/admin/blog/comments"
          className="flex items-center justify-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-primary/40 hover:text-primary"
        >
          <IconMessageCircle className="h-4 w-4" />
          Comments
        </Link>
        <Link
          href="/admin/blog/new"
          className="flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        >
          <IconPlus className="h-4 w-4" />
          New Post
        </Link>
      </div>
    </div>
  );
}

function BlogTable({ posts, onOpen, onDelete, onToggleStatus }) {
  const router = useRouter();

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead>
          <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
            <th className="pb-3 font-medium">Post</th>
            <th className="pb-3 font-medium">Category</th>
            <th className="pb-3 font-medium">Author</th>
            <th className="pb-3 font-medium">Date</th>
            <th className="pb-3 font-medium">Status</th>
            <th className="pb-3 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {posts.map((post) => (
            <tr
              key={post.id}
              onClick={() => router.push(`/admin/blog/${post.id}`)}
              className="cursor-pointer text-gray-700 hover:bg-gray-50"
            >
              <td className="py-3.5">
                <div className="flex items-center gap-3">
                  <img
                    src={resolveStorageUrl(post.image || post.cover_image)}
                    alt={post.title}
                    className="h-12 w-16 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="max-w-[260px] truncate font-medium text-gray-900">{post.title}</p>
                    <p className="max-w-[260px] truncate text-xs text-gray-400">{post.excerpt}</p>
                  </div>
                </div>
              </td>
              <td className="whitespace-nowrap py-3.5">
                <span className="rounded-full bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary">
                  {post.category}
                </span>
              </td>
              <td className="whitespace-nowrap py-3.5 text-gray-600">{post.author}</td>
              <td className="whitespace-nowrap py-3.5 text-gray-500">{formatDate(post.date)}</td>
              <td className="whitespace-nowrap py-3.5">
                <StatusToggle status={post.status} onToggle={() => onToggleStatus(post.id)} />
              </td>
              <td className="whitespace-nowrap py-3.5 text-right">
                <div className="flex items-center justify-end gap-1">
                  <AdminTableActionButton
                    tooltip="Edit post"
                    variant="primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(post.id);
                    }}
                  >
                    <IconEdit className="h-4 w-4" />
                  </AdminTableActionButton>
                  <AdminTableActionButton
                    tooltip="Delete post"
                    variant="danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(post);
                    }}
                  >
                    <IconTrash className="h-4 w-4" />
                  </AdminTableActionButton>
                </div>
              </td>
            </tr>
          ))}

          {posts.length === 0 && (
            <tr>
              <td colSpan={6} className="py-14 text-center text-sm text-gray-400">
                No posts match your search or filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function DeleteConfirmModal({ post, onCancel, onConfirm, isDeleting = false }) {
  if (!post) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
      <div onClick={onCancel} className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
      <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500/10">
          <IconTrash size={20} stroke={2} className="text-red-500" />
        </div>
        <h4 className="mt-4 text-base font-semibold text-gray-900">Delete post?</h4>
        <p className="mt-2 text-sm text-gray-500">
          &quot;{post.title}&quot; will be permanently removed from your blog.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="rounded-full bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-70"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All Categories');
  const [status, setStatus] = useState('All Status');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const { data: postsResponse, isLoading, isError, refetch } = useGetAdminBlogPostsQuery({
    search: search.trim() || undefined,
    category: category !== 'All Categories' ? category : undefined,
    status: status !== 'All Status' ? status : undefined,
    page: currentPage,
    per_page: pageSize,
  });

  const [deletePost, { isLoading: isDeleting }] = useDeleteBlogPostMutation();
  const [toggleStatusMutation] = useToggleBlogPostStatusMutation();

  const { items: posts, meta } = extractPaginatedData(postsResponse);
  const totalPages = meta.last_page || 1;
  const totalItems = meta.total || posts.length;

  const [deleteTarget, setDeleteTarget] = useState(null);

  const updateFilter = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  const toggleStatus = async (id) => {
    try {
      await toggleStatusMutation(id).unwrap();
      toast.success('Status updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update status.'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deletePost(deleteTarget.id).unwrap();
      toast.success('Blog post deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete blog post.'));
    }
  };

  return (
    <div className="">
      <div className="rounded-2xl bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)] sm:p-6">
        {isLoading && (
          <div className="flex items-center justify-center">
            <GlobalLoading />
          </div>
        )}

        {isError && (
          <p className="py-10 text-center text-sm text-red-500">
            Failed to load posts.
            <button type="button" onClick={refetch} className="ml-2 font-semibold underline">
              Retry
            </button>
          </p>
        )}

        {!isLoading && !isError && (
          <>
            <BlogToolbar
              search={search}
              onSearchChange={updateFilter(setSearch)}
              category={category}
              onCategoryChange={updateFilter(setCategory)}
              status={status}
              onStatusChange={updateFilter(setStatus)}
            />

            <BlogTable
              posts={posts}
              onOpen={(id) => router.push(`/admin/blog/${id}`)}
              onDelete={setDeleteTarget}
              onToggleStatus={toggleStatus}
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
          </>
        )}
      </div>

      <DeleteConfirmModal
        post={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
}

// 
