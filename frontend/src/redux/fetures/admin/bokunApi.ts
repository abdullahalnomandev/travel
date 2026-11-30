import { apiSlice } from "../../api/apiSlice";

const adminBokunApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminBokunSettings: builder.query<any, void>({
      query: () => "/admin/bokun",
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: "bokun", id: "SETTINGS" }],
    }),
    syncAdminBokunAccounts: builder.mutation({
      query: (body: { accounts: unknown[] }) => ({
        url: "/admin/bokun/accounts/sync",
        method: "PUT",
        body,
      }),
      transformResponse: (response) => response.data ?? response,
      invalidatesTags: [
        { type: "bokun", id: "SETTINGS" },
        { type: "bokun", id: "ACCOUNTS" },
      ],
    }),
    createAdminBokunAccount: builder.mutation({
      query: (body: { name: string; access_key: string; secret_key: string; currency?: string }) => ({
        url: "/admin/bokun/accounts",
        method: "POST",
        body,
      }),
      transformResponse: (response) => response.data ?? response,
      invalidatesTags: [
        { type: "bokun", id: "SETTINGS" },
        { type: "bokun", id: "ACCOUNTS" },
      ],
    }),
    updateAdminBokunAccount: builder.mutation({
      query: ({
        id,
        ...body
      }: {
        id: number;
        name?: string;
        access_key?: string;
        secret_key?: string;
        currency?: string;
      }) => ({
        url: `/admin/bokun/accounts/${id}`,
        method: "PUT",
        body,
      }),
      transformResponse: (response) => response.data ?? response,
      invalidatesTags: [
        { type: "bokun", id: "SETTINGS" },
        { type: "bokun", id: "ACCOUNTS" },
      ],
    }),
    archiveAdminBokunAccount: builder.mutation({
      query: (id: number) => ({
        url: `/admin/bokun/accounts/${id}/archive`,
        method: "PATCH",
      }),
      transformResponse: (response) => response.data ?? response,
      invalidatesTags: [
        { type: "bokun", id: "SETTINGS" },
        { type: "bokun", id: "ACCOUNTS" },
      ],
    }),
    restoreAdminBokunAccount: builder.mutation({
      query: (id: number) => ({
        url: `/admin/bokun/accounts/${id}/restore`,
        method: "PATCH",
      }),
      transformResponse: (response) => response.data ?? response,
      invalidatesTags: [
        { type: "bokun", id: "SETTINGS" },
        { type: "bokun", id: "ACCOUNTS" },
      ],
    }),
    getAdminBokunAccounts: builder.query({
      query: () => "/admin/bokun/accounts",
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: "bokun", id: "ACCOUNTS" }],
    }),
    testAdminBokunConnection: builder.mutation({
      query: (body) => ({
        url: "/admin/bokun/test",
        method: "POST",
        body,
      }),
    }),
    syncAdminBokunTours: builder.mutation<any, { account_ids: number[] } | void>({
      query: (body) => ({
        url: "/admin/bokun/sync",
        method: "POST",
        body: body ?? undefined,
      }),
      transformResponse: (response) => ({
        message: response.message,
        started: response.started ?? false,
        run: response.data ?? null,
      }),
      invalidatesTags: [
        { type: "bokun", id: "SETTINGS" },
        { type: "bokun", id: "SYNC_STATUS" },
        { type: "tour", id: "LIST" },
        { type: "tour", id: "NEWLY_SYNCED" },
      ],
    }),
    getAdminBokunSyncStatus: builder.query({
      query: (afterEventId = 0) => ({
        url: "/admin/bokun/sync/status",
        params: afterEventId ? { after_event_id: afterEventId } : undefined,
      }),
      transformResponse: (response) => ({
        run: response.data ?? null,
        hasActiveSync: response.meta?.has_active_sync ?? false,
        lastEventId: response.meta?.last_event_id ?? 0,
      }),
      providesTags: [{ type: "bokun", id: "SYNC_STATUS" }],
    }),
    stopAdminBokunSync: builder.mutation<any, void>({
      query: () => ({
        url: "/admin/bokun/sync/stop",
        method: "POST",
      }),
      transformResponse: (response) => response.data ?? null,
      invalidatesTags: [{ type: "bokun", id: "SYNC_STATUS" }],
    }),
    getAdminBokunSyncHistory: builder.query({
      query: (params = {}) => ({
        url: "/admin/bokun/sync/history",
        params,
      }),
      transformResponse: (response) => ({
        data: response.data ?? [],
        meta: response.meta ?? {},
      }),
      providesTags: [{ type: "bokun", id: "SYNC_HISTORY" }],
    }),
  }),
});

export const {
  useGetAdminBokunSettingsQuery,
  useGetAdminBokunAccountsQuery,
  useSyncAdminBokunAccountsMutation,
  useCreateAdminBokunAccountMutation,
  useUpdateAdminBokunAccountMutation,
  useArchiveAdminBokunAccountMutation,
  useRestoreAdminBokunAccountMutation,
  useTestAdminBokunConnectionMutation,
  useSyncAdminBokunToursMutation,
  useGetAdminBokunSyncStatusQuery,
  useStopAdminBokunSyncMutation,
  useGetAdminBokunSyncHistoryQuery,
} = adminBokunApi;
