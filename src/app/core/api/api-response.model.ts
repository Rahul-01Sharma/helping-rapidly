/** Standard API response wrapper matching backend pattern */
export interface ApiResponse<T> {
  succeeded: boolean;
  messages: string[];
  data: T;
}

/** Paginated API response */
export interface PagedResponse<T> {
  succeeded: boolean;
  messages: string[];
  data: T[];
  totalCount: number;
  pageSize: number;
  pageNumber: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

/** Standard paged query parameters matching backend pattern */
export interface PagedQuery {
  pageSize: number;
  pageNumber: number;
  stringSearch?: string;
  sortColumn?: string;
  sortOrder?: 'asc' | 'desc' | string;
  fromDate?: string | Date | null;
  toDate?: string | Date | null;
  [key: string]: any;
}

/** API error response */
export interface ApiError {
  status: number;
  message: string;
  errors?: Record<string, string[]>;
}
