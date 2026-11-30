import { apiSlice } from '../../api/apiSlice';

const adminMessagesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminMessages: builder.query({
      query: (params = {}) => ({
        url: '/admin/messages',
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
        stats: response.stats ?? { unread_count: 0, open_count: 0 },
      }),
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map((message) => ({ type: 'supportMessage', id: message.id })),
            { type: 'supportMessage', id: 'LIST' },
          ]
          : [{ type: 'supportMessage', id: 'LIST' }],
    }),
    getAdminMessage: builder.query({
      query: (id) => `/admin/messages/${id}`,
      transformResponse: (response) => response.data ?? response,
      providesTags: (_result, _error, id) => [{ type: 'supportMessage', id }],
    }),
    replyToAdminMessage: builder.mutation({
      query: ({ id, reply, mark_resolved }) => ({
        url: `/admin/messages/${id}/reply`,
        method: 'POST',
        body: { reply, mark_resolved },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'supportMessage', id },
        { type: 'supportMessage', id: 'LIST' },
      ],
    }),
    updateAdminMessageStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/admin/messages/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'supportMessage', id },
        { type: 'supportMessage', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetAdminMessagesQuery,
  useGetAdminMessageQuery,
  useReplyToAdminMessageMutation,
  useUpdateAdminMessageStatusMutation,
} = adminMessagesApi;
