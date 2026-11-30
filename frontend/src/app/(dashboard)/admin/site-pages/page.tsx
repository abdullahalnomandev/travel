"use client";

import Link from "next/link";
import { IconEdit, IconFileText } from "@tabler/icons-react";
import GlobalLoading from "@/components/common/global-loading";
import { useGetAdminSitePagesQuery } from "@/redux/fetures/admin/sitePagesApi";

const SLUG_LABELS: Record<string, string> = {
  about: "About us",
  terms: "Terms & Conditions",
  "booking-cancellation": "Booking & Cancellation Policy",
  privacy: "Privacy Policy",
  cookies: "Cookie Policy",
  "cookie-preferences": "Cookie Preferences",
};

function formatDate(dateStr?: string) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminSitePagesPage() {
  const { data: pages, isLoading, isError, refetch } = useGetAdminSitePagesQuery();

  if (isLoading) return <GlobalLoading />;

  if (isError) {
    return (
      <div className="rounded-2xl border border-rose-100 bg-rose-50 p-8 text-center">
        <p className="text-sm text-rose-700">Could not load site pages.</p>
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

  const list = Array.isArray(pages) ? pages : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Site pages</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage footer legal pages and About us. Content appears on the public site when published.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-gray-100 bg-gray-50/80 text-xs font-semibold uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-5 py-3.5">Page</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Last updated</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {list.map((page: { slug: string; title: string; is_published: boolean; updated_at?: string }) => (
              <tr key={page.slug} className="hover:bg-gray-50/50">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <IconFileText className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-semibold text-gray-900">{page.title}</p>
                      <p className="text-xs text-gray-500">
                        {SLUG_LABELS[page.slug] ?? page.slug} · /legal/{page.slug}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      page.is_published
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {page.is_published ? "Published" : "Draft"}
                  </span>
                </td>
                <td className="px-5 py-4 text-gray-600">{formatDate(page.updated_at)}</td>
                <td className="px-5 py-4 text-right">
                  <Link
                    href={`/admin/site-pages/${page.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-primary/40 hover:text-primary"
                  >
                    <IconEdit className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
