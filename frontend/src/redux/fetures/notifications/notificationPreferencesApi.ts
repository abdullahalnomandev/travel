import { apiSlice } from '../../api/apiSlice';
import { cacheDesktopNotificationPreference } from '@/utils/browserNotifications';

const notificationPreferencesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getNotificationPreferences: builder.query<any, void>({
      query: () => '/notification-preferences',
      transformResponse: (response) => {
        const data = response.data ?? response;
        const locks = response.email_locks ?? response.emailLocks ?? data.emailLocks ?? [];

        return { ...data, emailLocks: locks };
      },
      providesTags: [{ type: 'notification', id: 'PREFERENCES' }],
      async onQueryStarted(_arg, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          cacheDesktopNotificationPreference(data?.desktop_enabled !== false);
        } catch {
          // ignore
        }
      },
    }),
    updateNotificationPreferences: builder.mutation({
      query: (body) => ({
        url: '/notification-preferences',
        method: 'PATCH',
        body,
      }),
      transformResponse: (response) => {
        const data = response.data ?? response;
        const locks = response.email_locks ?? response.emailLocks ?? data.emailLocks ?? [];

        return { ...data, emailLocks: locks };
      },
      invalidatesTags: [{ type: 'notification', id: 'PREFERENCES' }],
      async onQueryStarted(_arg, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          cacheDesktopNotificationPreference(data?.desktop_enabled !== false);
        } catch {
          // ignore
        }
      },
    }),
  }),
});

export const {
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} = notificationPreferencesApi;
