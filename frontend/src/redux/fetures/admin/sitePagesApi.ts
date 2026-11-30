import { apiSlice } from "../../api/apiSlice";

const adminSitePagesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminSitePages: builder.query({
      query: () => "/admin/site-pages",
      transformResponse: (response: { data?: unknown[] }) => response.data ?? [],
      providesTags: [{ type: "sitePage", id: "LIST" }],
    }),
    getAdminSitePage: builder.query({
      query: (slug: string) => `/admin/site-pages/${slug}`,
      transformResponse: (response: { data?: unknown }) => response.data ?? response,
      providesTags: (_result, _error, slug) => [{ type: "sitePage", id: slug }],
    }),
    updateAdminSitePage: builder.mutation({
      query: ({ slug, ...body }) => ({
        url: `/admin/site-pages/${slug}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_result, _error, { slug }) => [
        { type: "sitePage", id: slug },
        { type: "sitePage", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetAdminSitePagesQuery,
  useGetAdminSitePageQuery,
  useUpdateAdminSitePageMutation,
} = adminSitePagesApi;
