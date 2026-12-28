import { PagedQuery } from './api-response.model';

/**
 * Fluent builder for constructing paged query parameters.
 * Matches the backend GetAll*Query pattern.
 *
 * Usage:
 *   const query = new QueryBuilder()
 *     .withPage(1, 10)
 *     .withSearch('john')
 *     .withSort('name', 'asc')
 *     .withDateRange(startDate, endDate)
 *     .withFilter('status', 'active')
 *     .build();
 */
export class QueryBuilder {
  private query: PagedQuery = {
    pageSize: 10,
    pageNumber: 1,
  };

  withPage(pageNumber: number, pageSize?: number): this {
    this.query.pageNumber = pageNumber;
    if (pageSize !== undefined) {
      this.query.pageSize = pageSize;
    }
    return this;
  }

  withSearch(search: string): this {
    this.query.stringSearch = search || undefined;
    return this;
  }

  withSort(column: string, direction: 'asc' | 'desc' = 'asc'): this {
    this.query.sortColumn = column || undefined;
    this.query.sortOrder = direction;
    return this;
  }

  withDateRange(from: Date | string | null, to: Date | string | null): this {
    this.query.fromDate = from ? (from instanceof Date ? from.toISOString() : from) : null;
    this.query.toDate = to ? (to instanceof Date ? to.toISOString() : to) : null;
    return this;
  }

  withFilter(key: string, value: any): this {
    if (value !== null && value !== undefined && value !== '') {
      this.query[key] = value;
    }
    return this;
  }

  withFilters(filters: Record<string, any>): this {
    Object.entries(filters).forEach(([key, value]) => {
      this.withFilter(key, value);
    });
    return this;
  }

  build(): PagedQuery {
    return { ...this.query };
  }

  /** Build a fresh query with defaults */
  static create(): QueryBuilder {
    return new QueryBuilder();
  }
}
