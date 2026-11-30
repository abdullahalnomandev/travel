import { apiSlice } from '../../api/apiSlice';

const tourReviewsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getTourReviews: builder.query({
      query: ({ tourId, page = 1, perPage = 20 }) => ({
        url: `/tours/${tourId}/reviews`,
        params: { page, per_page: perPage },
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        pagination: response.meta ?? null,
        summary: {
          avg_rating: response.summary?.avg_rating ?? 0,
          reviews_count: response.summary?.reviews_count ?? response.meta?.total ?? 0,
        },
      }),
      providesTags: (_result, _error, { tourId }) => [
        { type: 'review', id: `tour-${tourId}` },
      ],
    }),
    getTourReviewEligibility: builder.query({
      query: (tourId) => `/tours/${tourId}/reviews/eligibility`,
      providesTags: (_result, _error, tourId) => [
        { type: 'review', id: `eligibility-${tourId}` },
      ],
    }),
    createTourReview: builder.mutation({
      query: ({ tourId, ...body }) => ({
        url: `/tours/${tourId}/reviews`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { tourId }) => [
        { type: 'review', id: `tour-${tourId}` },
        { type: 'review', id: `eligibility-${tourId}` },
        { type: 'tour', id: tourId },
        { type: 'tour', id: 'PUBLIC_LIST' },
        { type: 'review', id: 'PENDING_LIST' },
        { type: 'review', id: 'MY_LIST' },
      ],
    }),
    updateTourReview: builder.mutation({
      query: ({ tourId, ...body }) => ({
        url: `/tours/${tourId}/reviews/mine`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { tourId }) => [
        { type: 'review', id: `tour-${tourId}` },
        { type: 'review', id: `eligibility-${tourId}` },
        { type: 'tour', id: tourId },
        { type: 'tour', id: 'PUBLIC_LIST' },
        { type: 'review', id: 'PENDING_LIST' },
        { type: 'review', id: 'MY_LIST' },
      ],
    }),
    getPendingReviews: builder.query({
      query: ({ page = 1, perPage = 10 } = {}) => ({
        url: '/user/reviews/pending',
        params: { page, per_page: perPage },
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        pagination: response.meta ?? null,
      }),
      providesTags: [{ type: 'review', id: 'PENDING_LIST' }],
    }),
    getMyReviews: builder.query({
      query: ({ page = 1, perPage = 10 } = {}) => ({
        url: '/user/reviews/mine',
        params: { page, per_page: perPage },
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        pagination: response.meta ?? null,
      }),
      providesTags: [{ type: 'review', id: 'MY_LIST' }],
    }),
  }),
});

export const {
  useGetTourReviewsQuery,
  useGetTourReviewEligibilityQuery,
  useCreateTourReviewMutation,
  useUpdateTourReviewMutation,
  useGetPendingReviewsQuery,
  useGetMyReviewsQuery,
} = tourReviewsApi;
