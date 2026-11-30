import { apiSlice } from "../../api/apiSlice";

const adminBlogApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminBlogPosts: builder.query({
      query: (params = {}) => ({
        url: "/admin/blog/posts",
        params,
      }),
      transformResponse: (response) => response,
      providesTags: (result) =>
        result?.data?.length
          ? [...result.data.map(({ id }) => ({ type: "blog", id })), { type: "blog", id: "ADMIN_LIST" }]
          : [{ type: "blog", id: "ADMIN_LIST" }],
    }),
    getAdminBlogPost: builder.query({
      query: (id) => `/admin/blog/posts/${id}`,
      transformResponse: (response) => {
        const node = response?.post ?? response?.data ?? response;
        if (node?.data && typeof node.data === "object") return node.data;
        return node;
      },
      providesTags: (_result, _error, id) => [{ type: "blog", id: String(id) }],
    }),
    createBlogPost: builder.mutation({
      query: (body) => ({
        url: "/admin/blog/posts",
        method: "POST",
        body,
      }),
      transformResponse: (response) => {
        const post = response?.post ?? response?.data ?? response;
        return { ...response, post };
      },
      invalidatesTags: [
        { type: "blog", id: "ADMIN_LIST" },
        { type: "blog", id: "PUBLIC_LIST" },
        { type: "blog", id: "RECENT" },
        { type: "blog", id: "FEATURED" },
      ],
    }),
    updateBlogPost: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/admin/blog/posts/${id}`,
        method: "PUT",
        body,
      }),
      transformResponse: (response) => {
        const post = response?.post ?? response?.data ?? response;
        return { ...response, post };
      },
      invalidatesTags: (_result, _error, { id }) => [
        { type: "blog", id: String(id) },
        { type: "blog", id: "ADMIN_LIST" },
        { type: "blog", id: "PUBLIC_LIST" },
        { type: "blog", id: "RECENT" },
        { type: "blog", id: "FEATURED" },
      ],
    }),
    deleteBlogPost: builder.mutation({
      query: (id) => ({
        url: `/admin/blog/posts/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [
        { type: "blog", id: "ADMIN_LIST" },
        { type: "blog", id: "PUBLIC_LIST" },
        { type: "blog", id: "RECENT" },
        { type: "blog", id: "FEATURED" },
      ],
    }),
    toggleBlogPostStatus: builder.mutation({
      query: (id) => ({
        url: `/admin/blog/posts/${id}/toggle-status`,
        method: "PATCH",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "blog", id },
        { type: "blog", id: "ADMIN_LIST" },
        { type: "blog", id: "PUBLIC_LIST" },
        { type: "blog", id: "RECENT" },
        { type: "blog", id: "FEATURED" },
      ],
    }),
    getAdminBlogComments: builder.query({
      query: (params = {}) => ({
        url: "/admin/blog/comments",
        params,
      }),
      transformResponse: (response) => response,
      providesTags: [{ type: "blog", id: "ADMIN_COMMENTS" }],
    }),
    replyToBlogComment: builder.mutation({
      query: ({ id, body }) => ({
        url: `/admin/blog/comments/${id}/reply`,
        method: "POST",
        body: { body },
      }),
      invalidatesTags: [{ type: "blog", id: "ADMIN_COMMENTS" }],
    }),
    deleteBlogComment: builder.mutation({
      query: (id) => ({
        url: `/admin/blog/comments/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "blog", id: "ADMIN_COMMENTS" }],
    }),
    translateBlogPostContent: builder.mutation({
      query: (body) => ({
        url: "/admin/blog/posts/translate-content",
        method: "POST",
        body,
      }),
      transformResponse: (response) => response?.translation ?? response,
    }),
  }),
});

export const {
  useGetAdminBlogPostsQuery,
  useGetAdminBlogPostQuery,
  useCreateBlogPostMutation,
  useUpdateBlogPostMutation,
  useDeleteBlogPostMutation,
  useToggleBlogPostStatusMutation,
  useGetAdminBlogCommentsQuery,
  useReplyToBlogCommentMutation,
  useDeleteBlogCommentMutation,
  useTranslateBlogPostContentMutation,
} = adminBlogApi;
