import { isEnumFilterKey } from '../shared/utils/status-filter.util';
import { zipStatusExports } from '../shared/utils/status-export.util';
import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { EMPTY, expand, filter, from, map, mergeMap, reduce, switchMap, throwError, toArray } from 'rxjs';

/** Adapt multi-choice list filters to the existing scalar-status API contract. */
export const statusFilterInterceptor: HttpInterceptorFn = (request, next) => {
  const isExport = request.method === 'POST' && request.responseType === 'blob' && /export/i.test(request.url);
  if ((!isExport && request.responseType !== 'json') || !['GET', 'POST'].includes(request.method)) return next(request);
  const url = new URL(request.urlWithParams, 'http://localhost');
  const query: Record<string, any> = request.method === 'POST' ? request.body as any : {};
  if (request.method === 'GET') {
    url.searchParams.forEach((_, key) => {
      const values = url.searchParams.getAll(key);
      query[key] = values.length > 1 ? values : values[0];
    });
  }
  if (!query || (!isExport && (!('pageNumber' in query) || !('pageSize' in query)))) return next(request);
  const keys = Object.keys(query).filter(key => isEnumFilterKey(key) && Array.isArray(query[key]) && query[key].length > 1);
  if (!keys.length) return next(request);
  let queries = [{ ...query }];
  for (const key of keys) {
    queries = queries.flatMap(q => [...new Set(query[key])].map(value => ({ ...q, [key]: value })));
  }
  if (isExport) {
    return from(queries).pipe(mergeMap((body, index) => next(request.clone({ body })).pipe(
      filter((event): event is HttpResponse<Blob> => event instanceof HttpResponse),
      map(response => ({ response, name: String(index + 1) + '-' + keys.map(key => String(body[key])).join('-').replace(/[^a-zA-Z0-9_-]/g, '_') + (/pdf/i.test(request.url) ? '.pdf' : '.xlsx') }))), 4),
      toArray(), switchMap(results => from(zipStatusExports(results.map(result => ({ name: result.name, blob: result.response.body! })))).pipe(
        map(blob => results[0].response.clone({ body: blob, headers: results[0].response.headers
          .set('content-type', 'application/zip').set('content-disposition', 'attachment; filename="status-exports.zip"') })),
      )),
    );
  }
  const pageNumber = Math.max(1, Number(query['pageNumber']) || 1);
  const pageSize = Math.max(1, Number(query['pageSize']) || 10);
  // Fetch every page of each partition before global sorting and pagination.
  // This also honors servers that cap the requested page size.
  const fetchPage = (q: Record<string, any>, page: number, offset = 0) => {
    const body: Record<string, any> = { ...q, pageNumber: page, pageSize: 200 };
    let req = request.clone({ body });
    if (request.method === 'GET') {
      const scalarUrl = new URL(url);
      scalarUrl.search = '';
      Object.entries(body).forEach(([key, value]) => {
        if (value != null && value !== '') scalarUrl.searchParams.set(key, String(value));
      });
      req = request.clone({ url: scalarUrl.href, params: request.params.keys().reduce((p, key) => p.delete(key), request.params) });
    }
    return next(req).pipe(
      filter((event): event is HttpResponse<any> => event instanceof HttpResponse),
      switchMap(response => {
        if (response.body?.succeeded === false) return throwError(() => new Error(response.body.messages?.join(', ') || 'Status filter request failed'));
        const envelope = Array.isArray(response.body?.data) ? response.body : response.body?.data;
        if (!Array.isArray(envelope?.data)) return throwError(() => new Error('Unexpected paginated status response'));
        return [ { response, rows: envelope.data as any[], total: Number(envelope.totalCount ?? envelope.data.length), page, loaded: offset + envelope.data.length } ];
      }),
    );
  };
  return from(queries).pipe(mergeMap(q => fetchPage(q, 1).pipe(
    expand(result => result.rows.length && result.loaded < result.total
      ? fetchPage(q, result.page + 1, result.loaded) : EMPTY),
    reduce((acc, result) => ({ response: result.response, rows: [...acc.rows, ...result.rows] }),
      { response: null as HttpResponse<any> | null, rows: [] as any[] }),
  ), 4), toArray(), map(results => {
    // A record can belong to multiple selected enum values (for example, roles).
    const seen = new Set<string>();
    const rows = results.flatMap(result => result.rows).filter(row => {
      if (row.id == null) return true;
      const id = String(row.id);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    const sortColumn = query['sortColumn'] || 'createdOn';
    const direction = String(query['sortOrder'] || 'desc').toLowerCase() === 'asc' ? 1 : -1;
    rows.sort((a, b) => {
      const left = a[sortColumn] ?? a.id ?? '';
      const right = b[sortColumn] ?? b.id ?? '';
      const comparison = typeof left === 'number' && typeof right === 'number'
        ? left - right : String(left).localeCompare(String(right), undefined, { numeric: true });
      return direction * (comparison || String(a.id ?? '').localeCompare(String(b.id ?? ''), undefined, { numeric: true }));
    });
    const response = results[0].response!;
    const page = { data: rows.slice((pageNumber - 1) * pageSize, pageNumber * pageSize), totalCount: rows.length,
      pageNumber, pageSize, totalPages: Math.ceil(rows.length / pageSize), hasPreviousPage: pageNumber > 1,
      hasNextPage: pageNumber * pageSize < rows.length };
    return response.clone({ body: Array.isArray(response.body.data)
      ? { ...response.body, ...page } : { ...response.body, data: { ...response.body.data, ...page } } });
  }));
};

