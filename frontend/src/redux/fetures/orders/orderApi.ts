import { tourApiPathSegment } from "@/lib/tours/fetch-public-tour";
import { apiSlice } from "../../api/apiSlice";

const orderApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getTour: builder.query({
      query: (tourId) => `/tours/${tourApiPathSegment(String(tourId))}`,
      transformResponse: (response) => response.data ?? response,
      providesTags: (_result, _error, tourId) => [{ type: "tour", id: tourId }],
    }),
    validateCoupon: builder.mutation({
      query: (body) => ({
        url: "/coupons/validate",
        method: "POST",
        body,
      }),
      transformResponse: (response) => response.data ?? response,
    }),
    createOrder: builder.mutation({
      query: (orderData) => ({
        url: "/orders",
        method: "POST",
        body: orderData,
      }),
      transformResponse: (response) => response?.data ?? response,
      invalidatesTags: [
        { type: "booking", id: "LIST" },
        { type: "dashboard", id: "USER_OVERVIEW" },
        { type: "favorite", id: "LIST" },
      ],
    }),
    getOrder: builder.query({
      query: (orderNumber) => `/orders/${orderNumber}`,
      transformResponse: (response) => response?.data ?? response,
    }),
    confirmCheckout: builder.mutation({
      query: (body: { session_id?: string; rapyd_checkout_id?: string; order_number?: string }) => ({
        url: "/orders/confirm-checkout",
        method: "POST",
        body,
      }),
      transformResponse: (response) => response?.data ?? response,
      invalidatesTags: [
        { type: "booking", id: "LIST" },
        { type: "payment", id: "USER_LIST" },
        { type: "wallet", id: "ADMIN_OVERVIEW" },
        { type: "wallet", id: "ADMIN_TRANSACTIONS" },
      ],
    }),
    getUserOrders: builder.query({
      query: (params = {}) => ({
        url: "/user/orders",
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map((order) => ({ type: "booking", id: order.order_number })),
              { type: "booking", id: "LIST" },
            ]
          : [{ type: "booking", id: "LIST" }],
    }),
    getUserOrder: builder.query({
      query: (orderNumber) => `/user/orders/${orderNumber}`,
      transformResponse: (response) => ({
        ...(response.data ?? response),
        ticket_url: response.ticket_url,
        ticket_download_url: response.ticket_download_url,
        payment: response.payment,
        cancellation: response.cancellation ?? null,
      }),
      providesTags: (_result, _error, orderNumber) => [{ type: "booking", id: orderNumber }],
    }),
    getUserTransactions: builder.query({
      query: (params: { status?: string; per_page?: number; page?: number } = {}) => ({
        url: "/user/transactions",
        params,
      }),
      transformResponse: (response: { data?: unknown[]; meta?: Record<string, unknown> }) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: [{ type: "payment", id: "USER_LIST" }],
    }),
    cancelUserOrder: builder.mutation({
      query: ({ orderNumber, reason }) => ({
        url: `/user/orders/${orderNumber}/cancel`,
        method: "POST",
        body: { reason },
      }),
      transformResponse: (response: { data?: Record<string, unknown>; cancellation?: unknown; message?: string }) => ({
        ...(response.data ?? response),
        cancellation: response.cancellation ?? null,
        message: response.message,
      }),
      invalidatesTags: (_result, _error, { orderNumber }) => [
        { type: "booking", id: orderNumber },
        { type: "booking", id: "LIST" },
        { type: "payment", id: "USER_LIST" },
      ],
    }),
  }),
});

export const {
  useGetTourQuery,
  useValidateCouponMutation,
  useCreateOrderMutation,
  useConfirmCheckoutMutation,
  useGetOrderQuery,
  useLazyGetOrderQuery,
  useGetUserOrdersQuery,
  useGetUserOrderQuery,
  useCancelUserOrderMutation,
  useGetUserTransactionsQuery,
} = orderApi;
