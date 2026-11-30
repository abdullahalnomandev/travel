import { apiSlice } from '../../api/apiSlice';

const adminCategoriesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminCategories: builder.query({
      query: (params = {}) => ({
        url: '/admin/categories',
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map((category) => ({ type: 'category', id: category.id })),
            { type: 'category', id: 'LIST' },
          ]
          : [{ type: 'category', id: 'LIST' }],
    }),
    createAdminCategory: builder.mutation({
      query: (body) => ({
        url: '/admin/categories',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'category', id: 'LIST' },
        { type: 'tour', id: 'LIST' },
        { type: 'tour', id: 'PUBLIC_LIST' },
      ],
    }),
    updateAdminCategory: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/categories/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'category', id },
        { type: 'category', id: 'LIST' },
        { type: 'tour', id: 'LIST' },
        { type: 'tour', id: 'PUBLIC_LIST' },
      ],
    }),
    deleteAdminCategory: builder.mutation({
      query: (id) => ({
        url: `/admin/categories/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'category', id },
        { type: 'category', id: 'LIST' },
        { type: 'tour', id: 'LIST' },
        { type: 'tour', id: 'PUBLIC_LIST' },
      ],
    }),
  }),
});

export const {
  useGetAdminCategoriesQuery,
  useCreateAdminCategoryMutation,
  useUpdateAdminCategoryMutation,
  useDeleteAdminCategoryMutation,
} = adminCategoriesApi;
