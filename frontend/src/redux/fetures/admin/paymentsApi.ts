import { apiSlice } from '../../api/apiSlice';

const adminPaymentsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminPaymentStats: builder.query<any, void>({
      query: () => '/admin/payments/stats',
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: 'payment', id: 'STATS' }],
    }),
    getAdminPayments: builder.query({
      query: (params = {}) => ({
        url: '/admin/payments',
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map((payment) => ({ type: 'payment', id: payment.id })),
            { type: 'payment', id: 'LIST' },
          ]
          : [{ type: 'payment', id: 'LIST' }],
    }),
    getAdminPayment: builder.query({
      query: (transactionId) => `/admin/payments/${transactionId}`,
      transformResponse: (response) => response.data ?? response,
      providesTags: (_result, _error, transactionId) => [{ type: 'payment', id: transactionId }],
    }),
    refundAdminPayment: builder.mutation({
      query: (transactionId) => ({
        url: `/admin/payments/${transactionId}/refund`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, transactionId) => [
        { type: 'payment', id: transactionId },
        { type: 'payment', id: 'LIST' },
        { type: 'payment', id: 'STATS' },
        { type: 'booking', id: 'ADMIN_LIST' },
      ],
    }),
  }),
});

export const {
  useGetAdminPaymentStatsQuery,
  useGetAdminPaymentsQuery,
  useGetAdminPaymentQuery,
  useRefundAdminPaymentMutation,
} = adminPaymentsApi;
