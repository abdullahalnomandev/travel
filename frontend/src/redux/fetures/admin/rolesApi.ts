import { apiSlice } from '../../api/apiSlice';

const rolesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminRoles: builder.query({
      query: (params = {}) => ({
        url: '/admin/roles',
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: (result) =>
        result?.data?.length
          ? [
            ...result.data.map(({ id }) => ({ type: 'adminRole', id })),
            { type: 'adminRole', id: 'LIST' },
          ]
          : [{ type: 'adminRole', id: 'LIST' }],
    }),
    getAdminRole: builder.query({
      query: (id) => `/admin/roles/${id}`,
      transformResponse: (response) => response.data ?? response,
      providesTags: (_result, _error, id) => [{ type: 'adminRole', id }],
    }),
    createAdminRole: builder.mutation({
      query: (body) => ({
        url: '/admin/roles',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'adminRole', id: 'LIST' }],
    }),
    updateAdminRole: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/roles/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'adminRole', id },
        { type: 'adminRole', id: 'LIST' },
        { type: 'manager', id: 'LIST' },
      ],
    }),
    deleteAdminRole: builder.mutation({
      query: (id) => ({
        url: `/admin/roles/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'adminRole', id: 'LIST' }],
    }),
    toggleAdminRoleStatus: builder.mutation({
      query: (id) => ({
        url: `/admin/roles/${id}/toggle-status`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'adminRole', id },
        { type: 'adminRole', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetAdminRolesQuery,
  useGetAdminRoleQuery,
  useCreateAdminRoleMutation,
  useUpdateAdminRoleMutation,
  useDeleteAdminRoleMutation,
  useToggleAdminRoleStatusMutation,
} = rolesApi;
