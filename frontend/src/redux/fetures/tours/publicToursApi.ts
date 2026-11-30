import { tourApiPathSegment } from "@/lib/tours/fetch-public-tour";
import { apiSlice } from "../../api/apiSlice";

const publicToursApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getPublicTours: builder.query({
      query: (params = {}) => ({
        url: "/tours",
        params,
      }),
      serializeQueryArgs: ({ endpointName, queryArgs }) => {
        const sorted = Object.keys(queryArgs as Record<string, unknown>)
          .sort()
          .reduce<Record<string, unknown>>((acc, key) => {
            acc[key] = (queryArgs as Record<string, unknown>)[key];
            return acc;
          }, {});
        return `${endpointName}(${JSON.stringify(sorted)})`;
      },
      transformResponse: (response: { data?: unknown[]; meta?: Record<string, number> }) => ({
        data: Array.isArray(response?.data) ? response.data : [],
        meta: {
          current_page: response?.meta?.current_page ?? 1,
          last_page: response?.meta?.last_page ?? 1,
          per_page: response?.meta?.per_page ?? 12,
          total: response?.meta?.total ?? 0,
        },
      }),
      providesTags: [{ type: "tour", id: "PUBLIC_LIST" }],
    }),
    getTourFacets: builder.query<any, void>({
      query: () => "/tours/facets",
      transformResponse: (response) => response?.data ?? response,
      providesTags: [{ type: "tour", id: "FACETS" }],
    }),
    getTransferBookingFacets: builder.query<
      { locations: string[]; dates: string[] },
      { location?: string; date?: string } | void
    >({
      query: (params) => ({
        url: "/transfers/booking-facets",
        params: params ?? {},
      }),
      transformResponse: (response) => {
        const data = response?.data ?? response;
        return {
          locations: Array.isArray(data?.locations) ? data.locations : [],
          dates: Array.isArray(data?.dates) ? data.dates : [],
        };
      },
    }),
    getTransferFromLocations: builder.query<{ locations: string[] }, void>({
      query: () => "/transfers/locations/from",
      transformResponse: (response) => {
        const data = response?.data ?? response;
        return {
          locations: Array.isArray(data?.locations) ? data.locations : [],
        };
      },
    }),
    getTransferToLocations: builder.query<{ locations: string[]; from: string }, { from: string; date?: string }>({
      query: ({ from, date }) => ({
        url: "/transfers/locations/to",
        params: date ? { from, date } : { from },
      }),
      transformResponse: (response) => {
        const data = response?.data ?? response;
        return {
          from: typeof data?.from === "string" ? data.from : "",
          locations: Array.isArray(data?.locations) ? data.locations : [],
        };
      },
    }),
    getTransferRouteDates: builder.query<
      { dates: string[]; message?: string; tour_ids?: number[] },
      { from: string; to: string; direction: "outbound" | "return"; min_date?: string }
    >({
      query: (params) => ({
        url: "/transfers/available-dates",
        params,
      }),
      transformResponse: (response) => {
        const data = response?.data ?? response;
        return {
          dates: Array.isArray(data?.dates) ? data.dates : [],
          message: typeof data?.message === "string" ? data.message : undefined,
          tour_ids: Array.isArray(data?.tour_ids) ? data.tour_ids : undefined,
        };
      },
    }),
    getTransferQuote: builder.query<
      {
        trip_type: string;
        currency: string;
        passengers: number;
        total: number;
        total_cents: number;
        outbound: Record<string, unknown>;
        return: Record<string, unknown> | null;
        return_message?: string | null;
      },
      {
        from: string;
        to: string;
        departure_date: string;
        return_date?: string;
        trip_type: "one_way" | "return";
        passengers?: number;
      }
    >({
      query: (params) => ({
        url: "/transfers/quote",
        params,
      }),
      transformResponse: (response) => response?.data ?? response,
    }),
    getFeaturedTours: builder.query({
      query: (limit = 6) => `/tours/featured?limit=${limit}`,
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: "tour", id: "FEATURED" }],
    }),
    getTopRatedTours: builder.query({
      query: (limit = 6) => `/tours/top-rated?limit=${limit}`,
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: "tour", id: "TOP_RATED" }],
    }),
    getTourAvailability: builder.query({
      query: ({ tourId, start, end }) => ({
        url: `/tours/${tourApiPathSegment(String(tourId))}/availability`,
        params: { start, end },
      }),
      transformResponse: (response) => response.data ?? response,
    }),
    getTourCheckoutQuestions: builder.query({
      query: ({ tourId, ...body }) => ({
        url: `/tours/${tourApiPathSegment(String(tourId))}/checkout-questions`,
        method: "POST",
        body,
      }),
      transformResponse: (response) => response.data ?? response,
    }),
    getFavoriteTours: builder.query<any, void>({
      query: () => "/user/favorites",
      transformResponse: (response) => response.data ?? response,
      providesTags: [{ type: "favorite", id: "LIST" }],
    }),
    addFavoriteTour: builder.mutation({
      query: (tourId) => ({
        url: `/user/favorites/${tourId}`,
        method: "POST",
      }),
      invalidatesTags: [{ type: "favorite", id: "LIST" }],
    }),
    removeFavoriteTour: builder.mutation({
      query: (tourId) => ({
        url: `/user/favorites/${tourId}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "favorite", id: "LIST" }],
    }),
  }),
});

export const {
  useGetPublicToursQuery,
  useGetTourFacetsQuery,
  useGetTransferBookingFacetsQuery,
  useGetTransferFromLocationsQuery,
  useGetTransferToLocationsQuery,
  useGetTransferRouteDatesQuery,
  useGetTransferQuoteQuery,
  useGetFeaturedToursQuery,
  useGetTopRatedToursQuery,
  useGetTourAvailabilityQuery,
  useGetTourCheckoutQuestionsQuery,
  useGetFavoriteToursQuery,
  useAddFavoriteTourMutation,
  useRemoveFavoriteTourMutation,
} = publicToursApi;
