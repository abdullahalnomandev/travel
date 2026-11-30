import { apiSlice } from '../../api/apiSlice';

const activityLogsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getActivityLogs: builder.query({
      query: (params = {}) => ({
        url: '/admin/activity-logs',
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: [{ type: 'activityLog', id: 'LIST' }],
    }),
  }),
});

export const { useGetActivityLogsQuery } = activityLogsApi;
