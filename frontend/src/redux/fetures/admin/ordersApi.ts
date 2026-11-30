import { apiSlice } from "../../api/apiSlice";

const adminOrdersApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminOrders: builder.query({
      query: (params = {}) => ({
        url: "/admin/orders",
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: (result) =>
        result?.data
          ? [...result.data.map((order) => ({ type: "booking", id: order.id })), { type: "booking", id: "ADMIN_LIST" }]
          : [{ type: "booking", id: "ADMIN_LIST" }],
    }),
    getAdminOrder: builder.query({
      query: (orderNumber) => `/admin/orders/${orderNumber}`,
      transformResponse: (response) => response.data ?? response,
      providesTags: (_result, _error, orderNumber) => [{ type: "booking", id: orderNumber }],
    }),
    updateAdminOrder: builder.mutation({
      query: ({ orderNumber, ...body }) => ({
        url: `/admin/orders/${orderNumber}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { orderNumber }) => [
        { type: "booking", id: orderNumber },
        { type: "booking", id: "ADMIN_LIST" },
        { type: "payment", id: "LIST" },
        { type: "payment", id: "STATS" },
        { type: "wallet", id: "ADMIN_OVERVIEW" },
        { type: "wallet", id: "ADMIN_TRANSACTIONS" },
      ],
    }),
    updateAdminOrderStatus: builder.mutation({
      query: ({ orderNumber, status }) => ({
        url: `/admin/orders/${orderNumber}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: (_result, _error, { orderNumber }) => [
        { type: "booking", id: orderNumber },
        { type: "booking", id: "ADMIN_LIST" },
        { type: "payment", id: "LIST" },
        { type: "payment", id: "STATS" },
        { type: "wallet", id: "ADMIN_OVERVIEW" },
        { type: "wallet", id: "ADMIN_TRANSACTIONS" },
      ],
    }),
    cancelAdminOrder: builder.mutation({
      query: ({ orderNumber, reason, issue_refund }) => ({
        url: `/admin/orders/${orderNumber}/cancel`,
        method: "POST",
        body: { reason, issue_refund },
      }),
      invalidatesTags: (_result, _error, { orderNumber }) => [
        { type: "booking", id: orderNumber },
        { type: "booking", id: "ADMIN_LIST" },
        { type: "payment", id: "LIST" },
        { type: "payment", id: "STATS" },
        { type: "wallet", id: "ADMIN_OVERVIEW" },
        { type: "wallet", id: "ADMIN_TRANSACTIONS" },
      ],
    }),
    deleteAdminOrder: builder.mutation({
      query: (orderNumber) => ({
        url: `/admin/orders/${orderNumber}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, orderNumber) => [
        { type: "booking", id: orderNumber },
        { type: "booking", id: "ADMIN_LIST" },
      ],
    }),
  }),
});

export const {
  useGetAdminOrdersQuery,
  useGetAdminOrderQuery,
  useUpdateAdminOrderMutation,
  useUpdateAdminOrderStatusMutation,
  useCancelAdminOrderMutation,
  useDeleteAdminOrderMutation,
} = adminOrdersApi;
