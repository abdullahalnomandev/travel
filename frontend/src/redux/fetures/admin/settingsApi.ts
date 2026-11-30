import { apiSlice } from "../../api/apiSlice";

/** Laravel: `{ message, data: { business, general, … } }`. */
function unwrapAdminSettingsBody(response: unknown): unknown {
  const top = (response as { data?: unknown })?.data ?? response;
  if (top && typeof top === "object" && "business" in top) {
    return top;
  }
  if (top && typeof top === "object" && "data" in top) {
    const inner = (top as { data: unknown }).data;
    if (inner && typeof inner === "object") {
      return inner;
    }
  }
  return top;
}

const settingsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminSettings: builder.query<any, void>({
      query: () => "/admin/settings",
      transformResponse: (response: unknown) => unwrapAdminSettingsBody(response),
      providesTags: [{ type: "adminSettings", id: "SETTINGS" }],
    }),
    updateAdminSettings: builder.mutation({
      query: ({ section, data }) => ({
        url: `/admin/settings/${section}`,
        method: "PUT",
        body: JSON.stringify(data ?? {}),
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      }),
      transformResponse: (response: unknown) => unwrapAdminSettingsBody(response),
      invalidatesTags: [{ type: "publicSettings", id: "SETTINGS" }],
      async onQueryStarted({ section }, { dispatch, queryFulfilled }) {
        try {
          const { data: fresh } = await queryFulfilled;
          if (!fresh || typeof fresh !== "object") return;

          dispatch(
            settingsApi.util.updateQueryData("getAdminSettings", undefined, (draft) => {
              const d = draft as Record<string, unknown>;
              const f = fresh as Record<string, unknown>;
              if (f[section] !== undefined) {
                d[section] = f[section];
              }
              if (f.missing_fields !== undefined) d.missing_fields = f.missing_fields;
              if (f.missingFields !== undefined) d.missingFields = f.missingFields;
              if (f.is_complete !== undefined) d.is_complete = f.is_complete;
              if (f.isComplete !== undefined) d.isComplete = f.isComplete;
            }),
          );
        } catch {
          /* keep cache on error */
        }
      },
    }),
  }),
});

export const { useGetAdminSettingsQuery, useUpdateAdminSettingsMutation } = settingsApi;
