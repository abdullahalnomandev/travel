import { apiSlice } from "../../api/apiSlice";

const adminReviewsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminReviewStats: builder.query<any, void>({
      query: () => "/admin/reviews/stats",
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: "review", id: "STATS" }],
    }),
    getAdminReviews: builder.query({
      query: (params = {}) => ({
        url: "/admin/reviews",
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: (result) =>
        result?.data
          ? [...result.data.map((review) => ({ type: "review", id: review.id })), { type: "review", id: "LIST" }]
          : [{ type: "review", id: "LIST" }],
    }),
    updateAdminReview: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/reviews/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { id, tour_id }) => [
        { type: "review", id },
        { type: "review", id: "LIST" },
        { type: "review", id: "STATS" },
        ...(tour_id ? [{ type: "review" as const, id: `tour-${tour_id}` }] : []),
      ],
    }),
    createAdminReview: builder.mutation({
      query: (body) => ({
        url: "/admin/reviews",
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, body) => [
        { type: "review", id: "LIST" },
        { type: "review", id: "STATS" },
        ...(body?.tour_id ? [{ type: "review" as const, id: `tour-${body.tour_id}` }] : []),
        { type: "tour", id: "PUBLIC_LIST" },
      ],
    }),
    deleteAdminReview: builder.mutation({
      query: (id) => ({
        url: `/admin/reviews/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "review", id },
        { type: "review", id: "LIST" },
        { type: "review", id: "STATS" },
      ],
    }),
    respondAdminReview: builder.mutation({
      query: ({ id, response }) => ({
        url: `/admin/reviews/${id}/respond`,
        method: "PUT",
        body: { response },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "review", id },
        { type: "review", id: "LIST" },
      ],
    }),
    deleteAdminReviewResponse: builder.mutation({
      query: (id) => ({
        url: `/admin/reviews/${id}/respond`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "review", id },
        { type: "review", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetAdminReviewStatsQuery,
  useGetAdminReviewsQuery,
  useUpdateAdminReviewMutation,
  useCreateAdminReviewMutation,
  useDeleteAdminReviewMutation,
  useRespondAdminReviewMutation,
  useDeleteAdminReviewResponseMutation,
} = adminReviewsApi;

export const useRespondToReviewMutation = useRespondAdminReviewMutation;
export const useDeleteReviewResponseMutation = useDeleteAdminReviewResponseMutation;
