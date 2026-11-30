import { apiSlice } from '../../api/apiSlice';

const managersApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getManagers: builder.query({
      query: (params = {}) => ({
        url: '/admin/managers',
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: (result) =>
        result?.data?.length
          ? [
            ...result.data.map(({ id }) => ({ type: 'manager', id })),
            { type: 'manager', id: 'LIST' },
          ]
          : [{ type: 'manager', id: 'LIST' }],
    }),
    getManager: builder.query({
      query: (id) => `/admin/managers/${id}`,
      transformResponse: (response) => response.data ?? response,
      providesTags: (_result, _error, id) => [{ type: 'manager', id }],
    }),
    createManager: builder.mutation({
      query: (body) => ({
        url: '/admin/managers',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'manager', id: 'LIST' }],
    }),
    updateManager: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/managers/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'manager', id },
        { type: 'manager', id: 'LIST' },
      ],
    }),
    deleteManager: builder.mutation({
      query: (id) => ({
        url: `/admin/managers/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'manager', id: 'LIST' }],
    }),
    toggleManagerStatus: builder.mutation({
      query: (id) => ({
        url: `/admin/managers/${id}/toggle-status`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'manager', id },
        { type: 'manager', id: 'LIST' },
      ],
    }),
    regenerateManagerPassword: builder.mutation({
      query: (id) => ({
        url: `/admin/managers/${id}/regenerate-password`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [{ type: 'manager', id }],
    }),
    changeManagerPassword: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/managers/${id}/change-password`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'manager', id }],
    }),
    impersonateManager: builder.mutation({
      query: (id) => ({
        url: `/admin/managers/${id}/impersonate`,
        method: 'POST',
      }),
    }),
  }),
});

export const {
  useGetManagersQuery,
  useGetManagerQuery,
  useCreateManagerMutation,
  useUpdateManagerMutation,
  useDeleteManagerMutation,
  useToggleManagerStatusMutation,
  useChangeManagerPasswordMutation,
  useImpersonateManagerMutation,
} = managersApi;
