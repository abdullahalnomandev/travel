import { apiSlice } from '../../api/apiSlice';

const adminWalletApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminWallet: builder.query<any, void>({
      query: () => '/admin/wallet',
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: 'wallet', id: 'ADMIN_OVERVIEW' }],
    }),
    getAdminWalletTransactions: builder.query({
      query: (params = {}) => ({
        url: '/admin/wallet/transactions',
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: [{ type: 'wallet', id: 'ADMIN_TRANSACTIONS' }],
    }),
  }),
});

export const {
  useGetAdminWalletQuery,
  useGetAdminWalletTransactionsQuery,
} = adminWalletApi;
