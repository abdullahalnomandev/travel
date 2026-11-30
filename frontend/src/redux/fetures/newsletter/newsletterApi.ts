import { apiSlice } from '../../api/apiSlice';

const newsletterApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    subscribeNewsletter: builder.mutation({
      query: (body) => ({
        url: '/newsletter/subscribe',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'newsletterSubscriber', id: 'LIST' },
        { type: 'newsletterSubscriber', id: 'STATS' },
      ],
    }),
  }),
});

export const { useSubscribeNewsletterMutation } = newsletterApi;
