import { apiSlice } from '../../api/apiSlice';

const adminCouponsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminCoupons: builder.query({
      query: (params = {}) => ({
        url: '/admin/coupons',
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? null,
      }),
      providesTags: (result) =>
        result?.data
          ? [
            ...result.data.map((coupon) => ({ type: 'coupon', id: coupon.id })),
            { type: 'coupon', id: 'ADMIN_LIST' },
          ]
          : [{ type: 'coupon', id: 'ADMIN_LIST' }],
    }),
    createAdminCoupon: builder.mutation({
      query: (body) => ({
        url: '/admin/coupons',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'coupon', id: 'ADMIN_LIST' }],
    }),
    updateAdminCoupon: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/coupons/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'coupon', id },
        { type: 'coupon', id: 'ADMIN_LIST' },
      ],
    }),
    deleteAdminCoupon: builder.mutation({
      query: (id) => ({
        url: `/admin/coupons/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'coupon', id },
        { type: 'coupon', id: 'ADMIN_LIST' },
      ],
    }),
  }),
});

export const {
  useGetAdminCouponsQuery,
  useCreateAdminCouponMutation,
  useUpdateAdminCouponMutation,
  useDeleteAdminCouponMutation,
} = adminCouponsApi;
