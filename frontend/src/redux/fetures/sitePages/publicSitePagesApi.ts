import { parseSitePagePayload, type SitePageSlug } from "@/lib/site-pages";
import { apiSlice } from "../../api/apiSlice";

const publicSitePagesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getPublicSitePage: builder.query({
      query: (slug: SitePageSlug) => `/site-pages/${slug}`,
      transformResponse: (response: unknown) => parseSitePagePayload(response),
    }),
  }),
});

export const { useGetPublicSitePageQuery } = publicSitePagesApi;
