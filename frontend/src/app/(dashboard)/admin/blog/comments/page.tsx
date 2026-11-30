'use client';

import { PAGE_SIZE } from '@/utils/pagination';
import TablePagination from '@/components/common/table-pagination';
import GlobalLoading from '@/components/common/global-loading';
import { AdminTableActionButton } from '@/components/admin-dashboard/admin-table-action-button';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { IconArrowLeft, IconSearch, IconTrash, IconSend } from '@tabler/icons-react';
import { toast } from 'react-toastify';
import { getApiErrorMessage } from '@/utils/apiError';
import { extractPaginatedData } from '@/utils/blogPublic';
import {
  useGetAdminBlogCommentsQuery,
  useReplyToBlogCommentMutation,
  useDeleteBlogCommentMutation,
} from '@/redux/fetures/admin/blogApi';

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function ReplyBox({ commentId, existingReplies, onReplied }) {
  const [text, setText] = useState('');
  const [reply, { isLoading }] = useReplyToBlogCommentMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;

    try {
      await reply({ id: commentId, body }).unwrap();
      toast.success('Reply posted.');
      setText('');
      onReplied?.();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to post reply.'));
    }
  };

  return (
    <div className="mt-3 space-y-3">
      {existingReplies?.length > 0 && (
        <div className="space-y-2 border-l-2 border-primary/20 pl-4">
          {existingReplies.map((r) => (
            <div key={r.id} className="rounded-xl bg-primary/5 px-3 py-2">
              <p className="text-xs font-semibold text-primary">
                {r.is_admin_reply ? 'Team reply' : r.name} · {formatDate(r.date)}
              </p>
              <p className="mt-1 text-sm text-gray-700">{r.body}</p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write an admin reply…"
          className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
        />
        <button
          type="submit"
          disabled={isLoading || !text.trim()}
          className="flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          <IconSend className="h-4 w-4" />
          Reply
        </button>
      </form>
    </div>
  );
}

export default function AdminBlogCommentsPage() {
  const searchParams = useSearchParams();
  const blogPostId = searchParams.get('blog_post_id');

  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const { data, isLoading, isError, refetch } = useGetAdminBlogCommentsQuery({
    search: search.trim() || undefined,
    blog_post_id: blogPostId || undefined,
    page: currentPage,
    per_page: pageSize,
  });

  const [deleteComment, { isLoading: isDeleting }] = useDeleteBlogCommentMutation();
  const { items: comments, meta } = extractPaginatedData(data);
  const totalPages = meta.last_page || 1;
  const totalItems = meta.total || comments.length;

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this comment and any replies?')) return;

    try {
      await deleteComment(id).unwrap();
      toast.success('Comment deleted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete comment.'));
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin/blog"
            className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-gray-500 hover:text-primary"
          >
            <IconArrowLeft className="h-4 w-4" />
            Back to posts
          </Link>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)] sm:p-6">
        <div className="relative mb-5 max-w-md">
          <IconSearch className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search comments or authors…"
            className="w-full rounded-full border border-gray-200 py-2.5 pl-11 pr-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </div>

        {isLoading && (
          <div className="flex justify-center py-12">
            <GlobalLoading />
          </div>
        )}

        {isError && (
          <p className="py-10 text-center text-sm text-red-500">
            Failed to load comments.
            <button type="button" onClick={refetch} className="ml-2 font-semibold underline">
              Retry
            </button>
          </p>
        )}

        {!isLoading && !isError && (
          <>
            <div className="space-y-6">
              {comments.length === 0 && (
                <p className="py-12 text-center text-sm text-gray-400">No comments yet.</p>
              )}

              {comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-2xl border border-gray-100 p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-900">{comment.name}</p>
                      <p className="text-xs text-gray-400">{comment.email}</p>
                      {comment.post && (
                        <Link
                          href={`/blog/${comment.post.slug}`}
                          target="_blank"
                          className="mt-1 inline-block text-xs font-medium text-primary hover:underline"
                        >
                          {comment.post.title}
                        </Link>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">{formatDate(comment.date)}</span>
                      <AdminTableActionButton
                        tooltip="Delete comment"
                        variant="danger"
                        disabled={isDeleting}
                        onClick={() => handleDelete(comment.id)}
                      >
                        <IconTrash className="h-4 w-4" />
                      </AdminTableActionButton>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-gray-700">{comment.body}</p>
                  <ReplyBox
                    commentId={comment.id}
                    existingReplies={comment.replies}
                    onReplied={refetch}
                  />
                </div>
              ))}
            </div>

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
    </div>
  );
}
