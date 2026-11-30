import { apiSlice } from '../../api/apiSlice';

const userDashboardApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getUserDashboard: builder.query<any, void>({
      query: () => '/user/dashboard',
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: 'dashboard', id: 'USER_OVERVIEW' }],
    }),
  }),
});

export const { useGetUserDashboardQuery } = userDashboardApi;
