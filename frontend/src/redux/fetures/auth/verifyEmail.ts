import { apiSlice } from "../../api/apiSlice";

const verifyEmail = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    verifyEmail: builder.mutation({
      query: (data) => ({
        url: `/auth/verify-email`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["auth"],
    }),
    resendVerificationEmail: builder.mutation<any, void>({
      query: () => ({
        url: `/auth/email/resend`,
        method: "POST",
      }),
    }),
  }),
});

export const { useVerifyEmailMutation, useResendVerificationEmailMutation } = verifyEmail;
