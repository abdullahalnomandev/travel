import { apiSlice } from '../../api/apiSlice';

const partnershipApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    submitPartnershipInquiry: builder.mutation({
      query: (body) => ({
        url: '/partnership',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const { useSubmitPartnershipInquiryMutation } = partnershipApi;
