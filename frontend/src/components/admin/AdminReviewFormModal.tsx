"use client";

import { useEffect, useState } from "react";
import { IconLoader2, IconX } from "@tabler/icons-react";
import { toast } from "react-toastify";
import { getApiErrorMessage } from "@/utils/apiError";
import {
  useCreateAdminReviewMutation,
  useUpdateAdminReviewMutation,
} from "@/redux/fetures/admin/reviewsApi";
import AdminTourSearchPicker from "@/components/admin/AdminTourSearchPicker";
import AdminReviewImageUpload from "@/components/admin/AdminReviewImageUpload";

export type AdminReviewFormValues = {
  id?: number;
  tour_id?: number | string;
  tour?: string;
  customer_name?: string;
  customer_email?: string;
  rating?: number;
  comment?: string;
  reviewed_at?: string | null;
  customer_avatar?: string | null;
  source_name?: string | null;
  source_url?: string | null;
  source_logo?: string | null;
  status?: string;
  is_visible?: boolean;
};

type Props = {
  open: boolean;
  initial: AdminReviewFormValues | null;
  onClose: () => void;
};

const emptyForm = (): AdminReviewFormValues => ({
  tour_id: "",
  customer_name: "",
  customer_email: "",
  rating: 5,
  comment: "",
  reviewed_at: "",
  customer_avatar: null,
  source_name: "",
  source_url: "",
  source_logo: null,
  status: "Published",
});

export default function AdminReviewFormModal({ open, initial, onClose }: Props) {
  const isEdit = Boolean(initial?.id);
  const [form, setForm] = useState<AdminReviewFormValues>(emptyForm);
  const [createReview, { isLoading: creating }] = useCreateAdminReviewMutation();
  const [updateReview, { isLoading: updating }] = useUpdateAdminReviewMutation();

  useEffect(() => {
    if (!open) return;
    if (initial?.id) {
      setForm({
        ...emptyForm(),
        ...initial,
        reviewed_at: initial.reviewed_at ?? initial.date ?? "",
        status: initial.status ?? "Published",
      });
    } else {
      setForm(emptyForm());
    }
  }, [open, initial]);

  const saving = creating || updating;

  if (!open) return null;

  const set = (patch: Partial<AdminReviewFormValues>) => setForm((prev) => ({ ...prev, ...patch }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.tour_id) {
      toast.error("Select a tour.");
      return;
    }
    if (!String(form.customer_name ?? "").trim()) {
      toast.error("Customer name is required.");
      return;
    }
    if (!String(form.comment ?? "").trim()) {
      toast.error("Review text is required.");
      return;
    }

    const body: Record<string, unknown> = {
      tour_id: Number(form.tour_id),
      customer_name: String(form.customer_name).trim(),
      customer_email: form.customer_email?.trim() || null,
      rating: Number(form.rating) || 5,
      comment: String(form.comment).trim(),
      reviewed_at: form.reviewed_at || null,
      source_name: form.source_name?.trim() || null,
      source_url: form.source_url?.trim() || null,
      status: form.status === "Hidden" ? "hidden" : "published",
    };

    if (form.customer_avatar !== undefined) {
      body.customer_avatar = form.customer_avatar;
    }
    if (form.source_logo !== undefined) {
      body.source_logo = form.source_logo;
    }

    try {
      if (isEdit && initial?.id) {
        await updateReview({ id: initial.id, ...body }).unwrap();
        toast.success("Review updated.");
      } else {
        await createReview(body).unwrap();
        toast.success("Review created.");
      }
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not save review."));
    }
  };

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center px-4 py-8">
      <button type="button" aria-label="Close" className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {isEdit ? "Edit review" : "Add review"}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Manage customer details, date, and optional attribution link.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-gray-400 hover:bg-gray-100">
            <IconX size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="text-sm font-medium text-gray-700">Tour</label>
            {!isEdit ? (
              <AdminTourSearchPicker
                value={form.tour_id}
                onChange={(tour) => set({ tour_id: tour?.id ?? "" })}
              />
            ) : (
              <p className="mt-2 rounded-2xl bg-gray-50 px-3 py-2.5 text-sm text-gray-800">
                {initial?.tour || `Tour #${form.tour_id}`}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-gray-700">Customer name</label>
              <input
                required
                value={form.customer_name ?? ""}
                onChange={(e) => set({ customer_name: e.target.value })}
                className="mt-1.5 w-full rounded-full border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Email (optional)</label>
              <input
                type="email"
                value={form.customer_email ?? ""}
                onChange={(e) => set({ customer_email: e.target.value })}
                className="mt-1.5 w-full rounded-full border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-gray-700">Review date</label>
              <input
                type="date"
                value={form.reviewed_at ? String(form.reviewed_at).slice(0, 10) : ""}
                onChange={(e) => set({ reviewed_at: e.target.value || null })}
                className="mt-1.5 w-full rounded-full border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Rating</label>
              <select
                value={form.rating ?? 5}
                onChange={(e) => set({ rating: Number(e.target.value) })}
                className="mt-1.5 w-full rounded-full border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} stars
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Review text</label>
            <textarea
              required
              rows={4}
              value={form.comment ?? ""}
              onChange={(e) => set({ comment: e.target.value })}
              className="mt-1.5 w-full rounded-2xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>

          <AdminReviewImageUpload
            variant="avatar"
            label="Customer photo"
            hint="Appears next to the reviewer name on the tour page."
            value={form.customer_avatar}
            onChange={(v) => set({ customer_avatar: v })}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-gray-700">Platform name (optional)</label>
              <input
                placeholder="e.g. TripAdvisor"
                value={form.source_name ?? ""}
                onChange={(e) => set({ source_name: e.target.value })}
                className="mt-1.5 w-full rounded-full border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Link (optional)</label>
              <input
                type="url"
                placeholder="https://…"
                value={form.source_url ?? ""}
                onChange={(e) => set({ source_url: e.target.value })}
                className="mt-1.5 w-full rounded-full border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
          </div>

          <AdminReviewImageUpload
            variant="logo"
            label="Platform logo"
            hint="Optional logo shown next to the platform name on the tour page."
            value={form.source_logo}
            onChange={(v) => set({ source_logo: v })}
          />

          {isEdit ? (
            <div>
              <label className="text-sm font-medium text-gray-700">Visibility</label>
              <select
                value={form.status ?? "Published"}
                onChange={(e) => set({ status: e.target.value })}
                className="mt-1.5 w-full rounded-full border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary"
              >
                <option value="Published">Published (visible on site)</option>
                <option value="Hidden">Hidden</option>
              </select>
            </div>
          ) : null}

          <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {saving ? <IconLoader2 className="size-4 animate-spin" /> : null}
              {isEdit ? "Save changes" : "Create review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
