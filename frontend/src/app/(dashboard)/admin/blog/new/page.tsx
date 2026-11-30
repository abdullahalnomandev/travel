'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconArrowLeft } from '@tabler/icons-react';
import { toast } from 'react-toastify';
import {
  AdminBlogPostFields,
  EMPTY_FORM,
  buildBlogPayload,
} from '@/components/admin/blog/admin-blog-post-form';
import { useCreateBlogPostMutation } from '@/redux/fetures/admin/blogApi';
import { emptyBlogTranslations } from '@/utils/blogLocales';
import { useAdminHeaderTitle } from '@/components/admin-dashboard/admin-header-title';
import { validateAdminBlogPostForm } from '@/lib/admin/blog-post-schema';
import { getApiErrorMessage } from '@/utils/apiError';

export default function AdminBlogCreatePage() {
  useAdminHeaderTitle('New blog post');
  const router = useRouter();

  const [form, setForm] = useState({
    ...EMPTY_FORM,
    date: new Date().toISOString().slice(0, 10),
    translations: emptyBlogTranslations(),
  });

  const [createPost, { isLoading: isSaving }] = useCreateBlogPostMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validation = validateAdminBlogPostForm(form);
    if (!validation.success) {
      toast.error(validation.message);
      return;
    }

    try {
      const result = await createPost(buildBlogPayload(form)).unwrap();
      toast.success('Blog created successfully!');
      const created = result?.post ?? result?.data ?? result;
      if (created?.id) {
        router.push(`/admin/blog/${created.id}`);
      } else {
        router.push('/admin/blog');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save blog post.'));
    }
  };

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/admin/blog"
          className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-gray-500 hover:text-primary"
        >
          <IconArrowLeft className="h-4 w-4" />
          Back to posts
        </Link>
        <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">New blog post</h1>
        <p className="mt-1 text-sm text-gray-500">
          Add content, SEO, and translations. You can publish from the post page after saving.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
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
                {isSaving ? 'Creating…' : 'Create post'}
              </button>
            </>
          }
        />
      </form>
    </div>
  );
}
