import { apiSlice } from '../../api/apiSlice';

export type ContactPayload = {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
};

const contactApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    /** Public contact form → admin Support Messages inbox. */
    submitContact: builder.mutation({
      query: (body: ContactPayload) => ({
        url: '/contact',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'supportMessage', id: 'LIST' }],
    }),
  }),
});

export const { useSubmitContactMutation } = contactApi;
