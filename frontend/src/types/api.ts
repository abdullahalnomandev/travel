export interface PaginationMeta {
  current_page?: number;
  last_page?: number;
  per_page?: number;
  total?: number;
  [key: string]: unknown;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta?: PaginationMeta | null;
}
