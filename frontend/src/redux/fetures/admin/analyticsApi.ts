import { apiSlice } from '../../api/apiSlice';

const adminAnalyticsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminAnalytics: builder.query<any, void>({
      query: () => '/admin/analytics',
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: 'analytics', id: 'OVERVIEW' }],
    }),
  }),
});

export const { useGetAdminAnalyticsQuery } = adminAnalyticsApi;
