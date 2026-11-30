'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { IconArrowLeft, IconTrash } from '@tabler/icons-react';
import { toast } from 'react-toastify';
import GlobalLoading from '@/components/common/global-loading';
import {
  AdminBlogPostFields,
  buildBlogPayload,
  postToForm,
} from '@/components/admin/blog/admin-blog-post-form';
import {
  useGetAdminBlogPostQuery,
  useUpdateBlogPostMutation,
  useDeleteBlogPostMutation,
} from '@/redux/fetures/admin/blogApi';
import { getApiErrorMessage } from '@/utils/apiError';
import { useAdminHeaderTitle } from '@/components/admin-dashboard/admin-header-title';
import { validateAdminBlogPostForm } from '@/lib/admin/blog-post-schema';
import { defaultLocale } from '@/lib/dictionaries';

export default function AdminBlogPostEditPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;

  const { data: post, isLoading, isError, refetch } = useGetAdminBlogPostQuery(id, {
    skip: !id || id === 'new',
  });
  useAdminHeaderTitle(post?.title ? `Edit: ${post.title}` : 'Edit post');

  const [form, setForm] = useState(null);
  const [updatePost, { isLoading: isSaving }] = useUpdateBlogPostMutation();
  const [deletePost, { isLoading: isDeleting }] = useDeleteBlogPostMutation();

  useEffect(() => {
    setForm(null);
  }, [id]);

  useEffect(() => {
    if (post && form === null) {
      setForm(postToForm(post));
    }
  }, [post, form]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form?.id) return;

    const validation = validateAdminBlogPostForm(form);
    if (!validation.success) {
      toast.error(validation.message);
      return;
    }

    try {
      const result = await updatePost({ id: form.id, ...buildBlogPayload(form) }).unwrap();
      const updated = result?.post ?? result;
      if (updated?.id) {
        setForm(postToForm(updated));
      } else {
        refetch();
      }
      toast.success('Blog updated successfully!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save blog post.'));
    }
  };

  const handleDelete = async () => {
    if (!post?.id) return;
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;

    try {
      await deletePost(post.id).unwrap();
      toast.success('Blog post deleted.');
      router.push('/admin/blog');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete blog post.'));
    }
  };

  if (!id) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <GlobalLoading />
      </div>
    );
  }

  if (isError || (!isLoading && !post)) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-red-500">Blog post not found.</p>
        <Link href="/admin/blog" className="mt-4 inline-block text-sm font-semibold text-primary">
          Back to blog
        </Link>
      </div>
    );
  }

  if (isLoading || !post || !form) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <GlobalLoading />
      </div>
    );
  }

  const liveHref = post.slug ? `/${defaultLocale}/blog/${post.slug}` : null;

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/admin/blog"
          className="mb-3 inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-gray-500 hover:text-primary"
        >
          <IconArrowLeft className="h-4 w-4" />
          Back to posts
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Edit blog post</h1>
            {liveHref && post.status === 'Published' ? (
              <Link
                href={liveHref}
                target="_blank"
                className="mt-1 inline-block text-sm font-medium text-primary hover:underline"
              >
                View on site
              </Link>
            ) : null}
          </div>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            <IconTrash className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <AdminBlogPostFields
          form={form}
          onChange={setForm}
          layout="editor"
          actions={
            <>
              <Link
                href="/admin/blog"
                className="inline-flex cursor-pointer rounded-full bg-gray-100 px-6 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-200/80"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSaving}
                className="cursor-pointer rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? 'Saving…' : 'Save changes'}
              </button>
            </>
          }
        />
      </form>
    </div>
  );
}
