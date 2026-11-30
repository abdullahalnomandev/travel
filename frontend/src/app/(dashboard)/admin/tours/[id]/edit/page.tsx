'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { IconArrowLeft, IconLoader2 } from '@tabler/icons-react';
import { toast } from 'react-toastify';
import TourForm from '@/components/tours/TourForm';
import { useAdminHeaderTitle } from '@/components/admin-dashboard/admin-header-title';
import { useGetAdminCategoriesQuery } from '@/redux/fetures/admin/categoriesApi';
import {
  useGetAdminTourQuery,
  useUpdateTourMutation,
} from '@/redux/fetures/admin/toursApi';
import { getApiErrorMessage } from '@/utils/apiError';
import { EMPTY_TOUR_FORM, formToTourPayload, tourDiscountFieldError, tourToForm } from '@/utils/tourAdmin';

export default function AdminTourEditPage() {
  const params = useParams();
  const router = useRouter();
  const categoryListId = useId();
  const tourId = params?.id ? String(params.id) : undefined;
  const validId = tourId && /^\d+$/.test(tourId);

  const { data: tour, isLoading, isError, error } = useGetAdminTourQuery(tourId, {
    skip: !validId,
  });
  const { data: categoriesData } = useGetAdminCategoriesQuery({ all: 1 });
  const categories = categoriesData?.data ?? [];
  const [updateTour, { isLoading: isSaving }] = useUpdateTourMutation();

  const [form, setForm] = useState(EMPTY_TOUR_FORM);
  const formRef = useRef(form);
  formRef.current = form;
  const [hydrated, setHydrated] = useState(false);
  const [saveConfirmOpen, setSaveConfirmOpen] = useState(false);

  useAdminHeaderTitle(tour?.title ? `Edit: ${tour.title}` : 'Edit tour');

  useEffect(() => {
    if (!tour || hydrated) return;
    setForm(tourToForm(tour));
    setHydrated(true);
  }, [tour, hydrated]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.id) return;
    const discountError = tourDiscountFieldError(form);
    if (discountError) {
      toast.error(discountError);
      return;
    }
    setSaveConfirmOpen(true);
  };

  const performSave = async () => {
    const snapshot = formRef.current;
    if (!snapshot.id) return;

    try {
      const result = await updateTour({
        id: snapshot.id,
        ...formToTourPayload(snapshot),
      }).unwrap();
      setSaveConfirmOpen(false);
      toast.success('Tour updated successfully.');
      if (result?.tour) {
        setForm(tourToForm(result.tour));
      }
      router.push(`/admin/tours/${snapshot.id}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save tour.'));
    }
  };

  if (!validId) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-4 text-sm text-red-700">
        Invalid tour ID.
        <Link href="/admin/tours" className="ml-2 font-semibold underline">
          Back to tours
        </Link>
      </div>
    );
  }

  if (isLoading || (tour && !hydrated)) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-gray-500">
        <IconLoader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !tour) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-4 text-sm text-red-700">
        {getApiErrorMessage(error, 'Failed to load tour.')}
        <Link href="/admin/tours" className="ml-2 font-semibold underline">
          Back to tours
        </Link>
      </div>
    );
  }

  const fromBokun = Boolean(form.fromBokun);

  return (
    <div className="w-full">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href={`/admin/tours/${tourId}`}
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 transition hover:text-primary"
          >
            <IconArrowLeft className="h-4 w-4" />
            Tour details
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Edit tour</h1>
            {fromBokun && (
              <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
                Bókun
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-500">{tour.title}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
        <TourForm
          form={form}
          onChange={setForm}
          onCancel={() => router.push(`/admin/tours/${tourId}`)}
          onSubmit={handleSubmit}
          isSaving={isSaving}
          categories={categories}
          categoryListId={categoryListId}
        />
      </div>

      {saveConfirmOpen ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          <button
            type="button"
            aria-label="Close"
            onClick={() => !isSaving && setSaveConfirmOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          />
          <div
            className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="save-tour-confirm-title"
          >
            <p id="save-tour-confirm-title" className="text-base font-semibold text-gray-900">
              Are you sure you want to save the changes to this tour?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSaveConfirmOpen(false)}
                disabled={isSaving}
                className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void performSave()}
                disabled={isSaving}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-70"
              >
                {isSaving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
