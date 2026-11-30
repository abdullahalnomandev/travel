import { apiSlice } from "../../api/apiSlice";

const blogApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getBlogPosts: builder.query({
      query: (params = {}) => ({
        url: "/blog/posts",
        params,
      }),
      transformResponse: (response) => response,
      providesTags: [{ type: "blog", id: "PUBLIC_LIST" }],
    }),
    getFeaturedBlogPost: builder.query({
      query: (lang) => ({
        url: "/blog/posts/featured",
        params: lang ? { lang } : undefined,
      }),
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: "blog", id: "FEATURED" }],
    }),
    getRecentBlogPosts: builder.query({
      query: (limit = 3) => ({
        url: "/blog/posts/recent",
        params: { limit },
      }),
      transformResponse: (response) => {
        const rows = response?.data ?? response;
        return Array.isArray(rows) ? rows : [];
      },
      providesTags: [{ type: "blog", id: "RECENT" }],
    }),
    getBlogCategories: builder.query<any, void>({
      query: () => "/blog/categories",
      transformResponse: (response) => response.data ?? response,
    }),
    getBlogPost: builder.query({
      query: (arg) => {
        const slug = typeof arg === "string" ? arg : arg?.slug;
        const lang = typeof arg === "object" && arg?.lang ? arg.lang : undefined;
        return {
          url: `/blog/posts/${slug}`,
          params: lang ? { lang } : undefined,
        };
      },
      transformResponse: (response) => response.data ?? response,
      providesTags: (_result, _error, arg) => {
        const slug = typeof arg === "string" ? arg : arg?.slug;
        return [{ type: "blog", id: slug }];
      },
    }),
    getRelatedBlogPosts: builder.query({
      query: (arg) => {
        const slug = typeof arg === "string" ? arg : arg?.slug;
        const lang = typeof arg === "object" && arg?.lang ? arg.lang : undefined;
        return {
          url: `/blog/posts/${slug}/related`,
          params: lang ? { lang } : undefined,
        };
      },
      transformResponse: (response) => response.data ?? response,
    }),
    getBlogComments: builder.query({
      query: (slug) => `/blog/posts/${slug}/comments`,
      transformResponse: (response) => response.data ?? response,
      providesTags: (_result, _error, slug) => [{ type: "blog", id: `comments-${slug}` }],
    }),
    createBlogComment: builder.mutation({
      query: ({ slug, body, parent_id }) => ({
        url: `/blog/posts/${slug}/comments`,
        method: "POST",
        body: {
          body,
          ...(parent_id != null && parent_id !== ''
            ? { parent_id: Number(parent_id) }
            : {}),
        },
      }),
      invalidatesTags: (_result, _error, { slug }) => [{ type: "blog", id: `comments-${slug}` }],
    }),
  }),
});

export const {
  useGetBlogPostsQuery,
  useGetFeaturedBlogPostQuery,
  useGetRecentBlogPostsQuery,
  useGetBlogCategoriesQuery,
  useGetBlogPostQuery,
  useGetRelatedBlogPostsQuery,
  useGetBlogCommentsQuery,
  useCreateBlogCommentMutation,
} = blogApi;
