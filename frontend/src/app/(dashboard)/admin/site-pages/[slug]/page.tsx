"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { IconArrowLeft } from "@tabler/icons-react";
import { toast } from "react-toastify";
import RichTextEditor from "@/components/common/rich-text-editor";
import GlobalLoading from "@/components/common/global-loading";
import { isSitePageSlug } from "@/lib/site-pages";
import {
  useGetAdminSitePageQuery,
  useUpdateAdminSitePageMutation,
} from "@/redux/fetures/admin/sitePagesApi";
import { getApiErrorMessage } from "@/utils/apiError";

export default function AdminSitePageEditPage() {
  const params = useParams();
  const slug = String(params?.slug ?? "");

  const skip = !isSitePageSlug(slug);
  const { data: page, isLoading, isError, refetch } = useGetAdminSitePageQuery(slug, { skip });
  const [updatePage, { isLoading: saving }] = useUpdateAdminSitePageMutation();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [isPublished, setIsPublished] = useState(true);

  useEffect(() => {
    if (!page) return;
    setTitle(page.title ?? "");
    setBody(page.body ?? "");
    setMetaTitle(page.meta_title ?? "");
    setMetaDescription(page.meta_description ?? "");
    setIsPublished(Boolean(page.is_published));
  }, [page]);

  if (skip) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-600">
        Unknown page.{" "}
        <Link href="/admin/site-pages" className="font-semibold text-primary">
          Back to list
        </Link>
      </div>
    );
  }

  if (isLoading) return <GlobalLoading />;

  if (isError || !page) {
    return (
      <div className="rounded-2xl border border-rose-100 bg-rose-50 p-8 text-center">
        <p className="text-sm text-rose-700">Could not load this page.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      toast.error("Title is required.");
      return;
    }

    try {
      await updatePage({
        slug,
        title: title.trim(),
        body,
        meta_title: metaTitle.trim() || null,
        meta_description: metaDescription.trim() || null,
        is_published: isPublished,
      }).unwrap();
      toast.success("Page saved.");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not save page."));
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/admin/site-pages"
          className="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-primary"
        >
          <IconArrowLeft className="h-4 w-4" />
          Site pages
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-semibold text-gray-900">{page.title}</span>
      </div>

      <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-gray-500">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">SEO title</label>
            <input
              type="text"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">Status</label>
            <select
              value={isPublished ? "published" : "draft"}
              onChange={(e) => setIsPublished(e.target.value === "published")}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
            >
              <option value="published">Published</option>
              <option value="draft">Draft (hidden on site)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-gray-500">SEO description</label>
            <textarea
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              className="w-full resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-gray-500">Content</label>
          <RichTextEditor variant="extended" minHeight={280} value={body} onChange={setBody} />
        </div>

        <p className="text-xs text-gray-500">
          Public URL:{" "}
          <span className="font-mono text-gray-700">/en/legal/{slug}</span> (locale prefix varies)
        </p>

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <Link
            href="/admin/site-pages"
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:brightness-105 disabled:opacity-60 cursor-pointer"
          >
            {saving ? "Saving…" : "Save page"}
          </button>
        </div>
      </form>
    </div>
  );
}
