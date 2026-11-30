import { apiSlice } from '../../api/apiSlice';

const adminCustomersApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminCustomerStats: builder.query<any, void>({
      query: () => '/admin/customers/stats',
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: 'customer', id: 'STATS' }],
    }),
    getAdminCustomers: builder.query({
      query: (params = {}) => ({
        url: '/admin/customers',
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map((customer) => ({ type: 'customer', id: customer.id })),
            { type: 'customer', id: 'LIST' },
          ]
          : [{ type: 'customer', id: 'LIST' }],
    }),
    getAdminCustomer: builder.query({
      query: (id) => `/admin/customers/${id}`,
      transformResponse: (response) => response.data ?? response,
      providesTags: (_result, _error, id) => [{ type: 'customer', id }],
    }),
    updateAdminCustomerStatus: builder.mutation({
      query: ({ userId, status }) => ({
        url: `/admin/customers/${userId}/status`,
        method: 'PATCH',
        body: status ? { status } : {},
      }),
      invalidatesTags: (_result, _error, { userId }) => [
        { type: 'customer', id: userId },
        { type: 'customer', id: 'LIST' },
        { type: 'customer', id: 'STATS' },
      ],
    }),
  }),
});

export const {
  useGetAdminCustomerStatsQuery,
  useGetAdminCustomersQuery,
  useGetAdminCustomerQuery,
  useUpdateAdminCustomerStatusMutation,
} = adminCustomersApi;
