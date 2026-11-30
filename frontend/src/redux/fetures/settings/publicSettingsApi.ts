import { apiSlice } from "../../api/apiSlice";
import { parsePublicSettingsPayload } from "@/lib/settings/public-settings";

const publicSettingsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getPublicSettings: builder.query<any, void>({
      query: () => "/public/settings",
      transformResponse: (response) => parsePublicSettingsPayload(response.data ?? response),
      providesTags: [{ type: "publicSettings", id: "SETTINGS" }],
    }),
  }),
});

export const { useGetPublicSettingsQuery } = publicSettingsApi;
