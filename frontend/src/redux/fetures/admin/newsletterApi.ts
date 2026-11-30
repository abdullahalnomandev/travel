import { apiSlice } from '../../api/apiSlice';

const adminNewsletterApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminNewsletterStats: builder.query<any, void>({
      query: () => '/admin/newsletter/stats',
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: 'newsletterSubscriber', id: 'STATS' }],
    }),
    getAdminNewsletterSubscribers: builder.query({
      query: (params = {}) => ({
        url: '/admin/newsletter/subscribers',
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map((subscriber) => ({ type: 'newsletterSubscriber', id: subscriber.id })),
            { type: 'newsletterSubscriber', id: 'LIST' },
          ]
          : [{ type: 'newsletterSubscriber', id: 'LIST' }],
    }),
    deleteAdminNewsletterSubscriber: builder.mutation({
      query: (id) => ({
        url: `/admin/newsletter/subscribers/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'newsletterSubscriber', id },
        { type: 'newsletterSubscriber', id: 'LIST' },
        { type: 'newsletterSubscriber', id: 'STATS' },
      ],
    }),
  }),
});

export const {
  useGetAdminNewsletterStatsQuery,
  useGetAdminNewsletterSubscribersQuery,
  useDeleteAdminNewsletterSubscriberMutation,
} = adminNewsletterApi;
