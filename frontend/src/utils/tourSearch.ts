export const DEFAULT_TOUR_SEARCH = {
  search: '',
  location: '',
  category: '',
  travel_type: '',
  date: '',
  guests: '',
  min_price: '',
  max_price: '',
  min_rating: '',
  ratings: '',
  durations: '',
  sort: 'title',
  dir: 'asc',
  page: '1',
};

export function parseTourSearchParams(searchParams) {
  const get = (key) => searchParams?.get?.(key) ?? '';

  return {
    search: get('search') || get('q') || '',
    location: get('location') || '',
    category: get('category') || '',
    travel_type: get('travel_type') || get('type') || '',
    date: get('date') || '',
    guests: get('guests') || '',
    min_price: get('min_price') || '',
    max_price: get('max_price') || '',
    min_rating: get('min_rating') || '',
    ratings: get('ratings') || '',
    durations: get('durations') || '',
    sort: get('sort') || 'title',
    dir: get('dir') || 'asc',
    page: get('page') || '1',
  };
}

export function buildTourSearchParams(filters) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '') return;
    if (Array.isArray(value)) {
      if (value.length) params.set(key, value.join(','));
      return;
    }
    params.set(key, String(value));
  });

  return params;
}

export function filtersToApiParams(filters) {
  const params = {
    per_page: 12,
    page: Number(filters.page) || 1,
    sort: filters.sort || 'title',
    dir: filters.dir || 'asc',
  };

  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.location) params.location = filters.location;
  if (filters.category) params.category = filters.category;
  if (filters.travel_type) params.travel_type = filters.travel_type;
  if (filters.guests) params.guests = filters.guests;
  if (filters.min_price) params.min_price = Math.round(Number(filters.min_price) * 100);
  if (filters.max_price) params.max_price = Math.round(Number(filters.max_price) * 100);
  if (filters.min_rating) params.min_rating = filters.min_rating;
  if (filters.ratings) params.ratings = Array.isArray(filters.ratings) ? filters.ratings.join(',') : filters.ratings;
  if (filters.durations) params.durations = Array.isArray(filters.durations) ? filters.durations.join(',') : filters.durations;

  if (params.search && (!filters.sort || filters.sort === 'title')) {
    params.sort = 'relevance';
    params.dir = 'desc';
  }

  return params;
}

export function parseRatings(value) {
  if (!value) return [];
  return String(value)
    .split(',')
    .map((item) => Number(item))
    .filter((item) => item >= 1 && item <= 5);
}

export function parseDurations(value) {
  if (!value) return [];
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function hasActiveFilters(filters) {
  return Boolean(
    filters.search ||
    filters.location ||
    filters.category ||
    filters.travel_type ||
    filters.date ||
    filters.guests ||
    filters.min_price ||
    filters.max_price ||
    filters.ratings ||
    filters.durations
  );
}
