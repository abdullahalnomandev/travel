import { apiSlice } from "../../api/apiSlice";
import { triggerPublicToursRevalidation } from "@/lib/tours/revalidate-public-cache";

async function revalidatePublicToursAfter(
  _arg: unknown,
  api: { queryFulfilled: Promise<unknown> },
) {
  try {
    await api.queryFulfilled;
    triggerPublicToursRevalidation();
  } catch {
    /* mutation failed */
  }
}

const toursApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminTours: builder.query({
      query: (params = {}) => ({
        url: "/admin/tours",
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
        categories: response.categories ?? [],
      }),
      providesTags: (result) =>
        result?.data
          ? [...result.data.map(({ id }) => ({ type: "tour", id })), { type: "tour", id: "LIST" }]
          : [{ type: "tour", id: "LIST" }],
    }),
    getAdminTour: builder.query({
      query: (id) => `/admin/tours/${id}`,
      transformResponse: (response) => response.data ?? response.tour ?? response,
      providesTags: (_result, _error, id) => [{ type: "tour", id: Number(id) || id }],
    }),
    createTour: builder.mutation({
      query: (body) => ({
        url: "/admin/tours",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: "tour", id: "LIST" },
        { type: "tour", id: "PUBLIC_LIST" },
      ],
      onQueryStarted: revalidatePublicToursAfter,
    }),
    updateTour: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/tours/${id}`,
        method: "PUT",
        body,
      }),
      transformResponse: (response) => response,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "tour", id },
        { type: "tour", id: "LIST" },
        { type: "tour", id: "PUBLIC_LIST" },
      ],
      onQueryStarted: revalidatePublicToursAfter,
    }),
    deleteTour: builder.mutation({
      query: (id) => ({
        url: `/admin/tours/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [
        { type: "tour", id: "LIST" },
        { type: "tour", id: "PUBLIC_LIST" },
      ],
      onQueryStarted: revalidatePublicToursAfter,
    }),
    toggleTourStatus: builder.mutation({
      query: (id) => ({
        url: `/admin/tours/${id}/toggle-status`,
        method: "PATCH",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "tour", id },
        { type: "tour", id: "LIST" },
        { type: "tour", id: "PUBLIC_LIST" },
      ],
      onQueryStarted: revalidatePublicToursAfter,
    }),
    bulkUpdateTourStatus: builder.mutation<
      { message?: string; updated?: number; is_active?: boolean },
      { ids: number[]; is_active: boolean }
    >({
      query: (body) => ({
        url: "/admin/tours/bulk-status",
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { ids }) => [
        ...ids.map((id) => ({ type: "tour" as const, id })),
        { type: "tour", id: "LIST" },
        { type: "tour", id: "PUBLIC_LIST" },
      ],
      onQueryStarted: revalidatePublicToursAfter,
    }),
    getNewlySyncedTours: builder.query<{ data: any[]; meta: any }, void>({
      query: () => "/admin/tours/newly-synced",
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? {},
      }),
      providesTags: [{ type: "tour", id: "NEWLY_SYNCED" }],
    }),
    dismissNewlySyncedTours: builder.mutation<any, void>({
      query: () => ({
        url: "/admin/tours/newly-synced/dismiss",
        method: "POST",
      }),
      invalidatesTags: [
        { type: "tour", id: "NEWLY_SYNCED" },
        { type: "tour", id: "LIST" },
      ],
    }),
    getAdminTourTimeline: builder.query({
      query: (id) => `/admin/tours/${id}/timeline`,
      transformResponse: (response) => response.data ?? null,
      providesTags: (_result, _error, id) => [{ type: "tourTimeline", id }],
    }),
    suspendAdminTour: builder.mutation({
      query: ({ id, reason }) => ({
        url: `/admin/tours/${id}/suspend`,
        method: "PATCH",
        body: { reason },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "tour", id },
        { type: "tour", id: "LIST" },
        { type: "tourTimeline", id },
      ],
    }),
    reinstateAdminTour: builder.mutation({
      query: (id) => ({
        url: `/admin/tours/${id}/reinstate`,
        method: "PATCH",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "tour", id },
        { type: "tour", id: "LIST" },
        { type: "tourTimeline", id },
      ],
    }),
    previewAdminBokunTour: builder.mutation({
      query: (id) => ({
        url: `/admin/tours/${id}/bokun/preview`,
        method: "POST",
      }),
      transformResponse: (response) => response.data ?? response,
    }),
    applyAdminBokunTour: builder.mutation({
      query: ({ id, fields }) => ({
        url: `/admin/tours/${id}/bokun/resync`,
        method: "POST",
        body: { fields },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "tour", id },
        { type: "tour", id: "LIST" },
        { type: "tour", id: "PUBLIC_LIST" },
      ],
      onQueryStarted: revalidatePublicToursAfter,
    }),
  }),
});

export const {
  useGetAdminToursQuery,
  useGetAdminTourQuery,
  useLazyGetAdminTourQuery,
  useCreateTourMutation,
  useUpdateTourMutation,
  useDeleteTourMutation,
  useToggleTourStatusMutation,
  useBulkUpdateTourStatusMutation,
  useLazyGetNewlySyncedToursQuery,
  useDismissNewlySyncedToursMutation,
  useGetAdminTourTimelineQuery,
  useSuspendAdminTourMutation,
  useReinstateAdminTourMutation,
  usePreviewAdminBokunTourMutation,
  useApplyAdminBokunTourMutation,
} = toursApi;
