import { apiSlice } from '../../api/apiSlice';

const adminDashboardApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminDashboard: builder.query<any, void>({
      query: () => '/admin/dashboard',
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: 'dashboard', id: 'OVERVIEW' }],
    }),
    getAdminDashboardUserStatistics: builder.query<
      Array<{ month: string; users: number }>,
      number
    >({
      query: (year) => `/admin/dashboard/user-statistics?year=${year}`,
      transformResponse: (response) => response.data ?? response,
      providesTags: (_result, _error, year) => [
        { type: 'dashboard', id: `USER_STATS_${year}` },
      ],
    }),
    getAdminDashboardRevenueStatistics: builder.query<
      Array<{ month: string; revenue: number }>,
      number
    >({
      query: (year) => `/admin/dashboard/revenue-statistics?year=${year}`,
      transformResponse: (response) => response.data ?? response,
      providesTags: (_result, _error, year) => [
        { type: 'dashboard', id: `REVENUE_STATS_${year}` },
      ],
    }),
  }),
});

export const {
  useGetAdminDashboardQuery,
  useGetAdminDashboardUserStatisticsQuery,
  useGetAdminDashboardRevenueStatisticsQuery,
} = adminDashboardApi;
