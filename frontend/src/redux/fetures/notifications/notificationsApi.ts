import { apiSlice } from '../../api/apiSlice';

const notificationsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query({
      query: (params = {}) => ({
        url: '/notifications',
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map((item) => ({ type: 'notification', id: item.id })),
            { type: 'notification', id: 'LIST' },
          ]
          : [{ type: 'notification', id: 'LIST' }],
    }),
    getUnreadNotificationCount: builder.query<any, void>({
      query: () => '/notifications/unread-count',
      transformResponse: (response) => response.data?.count ?? 0,
      providesTags: [{ type: 'notification', id: 'UNREAD_COUNT' }],
    }),
    markNotificationRead: builder.mutation({
      query: (id) => ({
        url: `/notifications/${id}/read`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'notification', id },
        { type: 'notification', id: 'LIST' },
        { type: 'notification', id: 'UNREAD_COUNT' },
      ],
    }),
    markAllNotificationsRead: builder.mutation<any, void>({
      query: () => ({
        url: '/notifications/mark-all-read',
        method: 'POST',
      }),
      invalidatesTags: [
        { type: 'notification', id: 'LIST' },
        { type: 'notification', id: 'UNREAD_COUNT' },
      ],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationsApi;
