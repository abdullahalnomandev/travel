import { apiSlice } from "../../api/apiSlice";

const adminRefundRequestsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminRefundRequests: builder.query({
      query: (params: { status?: string; search?: string; page?: number; per_page?: number } = {}) => ({
        url: "/admin/refund-requests",
        params,
      }),
      transformResponse: (response: {
        data?: unknown[];
        stats?: { pending?: number; approved?: number; rejected?: number };
        meta?: Record<string, unknown>;
      }) => ({
        data: response.data ?? [],
        stats: response.stats ?? { pending: 0, approved: 0, rejected: 0 },
        meta: response.meta ?? null,
      }),
      providesTags: [{ type: "booking", id: "REFUND_LIST" }],
    }),
    approveAdminRefundRequest: builder.mutation({
      query: (orderNumber: string) => ({
        url: `/admin/refund-requests/${orderNumber}/approve`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, orderNumber) => [
        { type: "booking", id: "REFUND_LIST" },
        { type: "booking", id: orderNumber },
        { type: "booking", id: "ADMIN_LIST" },
        { type: "payment", id: "LIST" },
        { type: "payment", id: "STATS" },
      ],
    }),
    rejectAdminRefundRequest: builder.mutation({
      query: ({ orderNumber, admin_note }: { orderNumber: string; admin_note?: string }) => ({
        url: `/admin/refund-requests/${orderNumber}/reject`,
        method: "POST",
        body: { admin_note },
      }),
      invalidatesTags: (_result, _error, { orderNumber }) => [
        { type: "booking", id: "REFUND_LIST" },
        { type: "booking", id: orderNumber },
        { type: "booking", id: "ADMIN_LIST" },
      ],
    }),
  }),
});

export const {
  useGetAdminRefundRequestsQuery,
  useApproveAdminRefundRequestMutation,
  useRejectAdminRefundRequestMutation,
} = adminRefundRequestsApi;
