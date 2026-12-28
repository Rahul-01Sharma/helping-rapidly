import { firstValueFrom } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, afterEach, describe, it, expect } from 'vitest';
import { statusFilterInterceptor } from './status-filter.interceptor';

describe('multi-status API compatibility', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([statusFilterInterceptor])), provideHttpClientTesting()] });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('combines all pages, preserves numeric zero and sorts before paging', () => {
    let result: any;
    client.post('/list', { pageNumber: 2, pageSize: 2, status: [0, 1], sortColumn: 'amount', sortOrder: 'asc', stringSearch: 'test' }).subscribe(r => result = r);
    const initial = http.match('/list');
    expect(initial.map(r => r.request.body.status)).toEqual([0, 1]);
    expect(initial[0].request.body.stringSearch).toBe('test');
    initial[0].flush({ succeeded: true, data: [{ id: 'a', amount: 4 }, { id: 'b', amount: 1 }], totalCount: 3 });
    const second = http.expectOne('/list');
    expect(second.request.body.pageNumber).toBe(2);
    second.flush({ succeeded: true, data: [{ id: 'c', amount: 5 }], totalCount: 3 });
    initial[1].flush({ succeeded: true, data: [{ id: 'd', amount: 2 }, { id: 'e', amount: 3 }], totalCount: 2 });
    expect(result.totalCount).toBe(5);
    expect(result.data.map((r: any) => r.amount)).toEqual([3, 4]);
    expect(result.hasNextPage).toBe(true);
  });

  it('ANDs separate status fields and preserves nested response envelopes', () => {
    let result: any;
    client.post('/list', { pageNumber: 1, pageSize: 10, status: [0, 1], paymentStatus: [1, 2] }).subscribe(r => result = r);
    const calls = http.match('/list');
    expect(calls.map(r => [r.request.body.status, r.request.body.paymentStatus])).toEqual([[0, 1], [0, 2], [1, 1], [1, 2]]);
    calls.forEach((call, i) => call.flush({ succeeded: true, data: { data: [{ id: i }], totalCount: 1 } }));
    expect(result.data.totalCount).toBe(4);
    expect(result.data.data.length).toBe(4);
  });

  it('combines non-status enum fields without converting zero into no selection', () => {
    let result: any;
    client.post('/list', { pageNumber: 1, pageSize: 10, orgUnitType: [0, 2], isActive: false }).subscribe(r => result = r);
    const calls = http.match('/list');
    expect(calls.map(r => r.request.body.orgUnitType)).toEqual([0, 2]);
    calls.forEach((call, i) => {
      expect(call.request.body.isActive).toBe(false);
      call.flush({ succeeded: true, data: [{ id: i }], totalCount: 1 });
    });
    expect(result.totalCount).toBe(2);
  });

  it('counts a record matching multiple selected roles only once', () => {
    let result: any;
    client.post('/list', { pageNumber: 1, pageSize: 10, role: ['Customer', 'Worker'] }).subscribe(r => result = r);
    const calls = http.match('/list');
    calls[0].flush({ succeeded: true, data: [{ id: 'shared-user' }], totalCount: 1 });
    calls[1].flush({ succeeded: true, data: [{ id: 'shared-user' }, { id: 'worker' }], totalCount: 2 });
    expect(result.totalCount).toBe(2);
    expect(result.data.map((row: any) => row.id).sort()).toEqual(['shared-user', 'worker']);
  });

  it('keeps scalar queries and mutations unchanged', () => {
    client.post('/list', { pageNumber: 3, pageSize: 10, status: 0 }).subscribe();
    const scalar = http.expectOne('/list');
    expect(scalar.request.body.pageNumber).toBe(3);
    scalar.flush({ data: [], totalCount: 0 });
    client.put('/update', { status: [0, 1] }).subscribe();
    http.expectOne('/update').flush({ succeeded: true });
  });

  it('supports repeated GET statuses without losing other filters', () => {
    let result: any;
    client.get('/tickets?pageNumber=1&pageSize=10&Status=Open&Status=Closed&Category=4').subscribe(r => result = r);
    const calls = http.match(r => r.method === 'GET');
    expect(calls.length).toBe(2);
    expect(calls.every(r => r.request.url.includes('Category=4'))).toBe(true);
    calls.forEach((call, i) => call.flush({ succeeded: true, data: { data: [{ id: i }], totalCount: 1 } }));
    expect(result.data.totalCount).toBe(2);
  });

  it('bundles scalar status exports into a single ZIP response', async () => {
    const pending = firstValueFrom(client.post('/export-excel', { status: [0, 1], stringSearch: 'needle' }, { responseType: 'blob', observe: 'response' }));
    const calls = http.match('/export-excel');
    expect(calls.map(call => call.request.body.status)).toEqual([0, 1]);
    calls.forEach(call => {
      expect(call.request.body.stringSearch).toBe('needle');
      const blob = new Blob(['records']);
      Object.defineProperty(blob, 'arrayBuffer', { value: async () => new TextEncoder().encode('records').buffer });
      call.flush(blob);
    });
    const response = await pending;
    expect(response.body?.type).toBe('application/zip');
    expect(response.headers.get('content-disposition')).toContain('status-exports.zip');
  });

  it('fails the whole result if a status partition fails', () => {
    let error: any;
    client.post('/list', { pageNumber: 1, pageSize: 10, status: [0, 1] }).subscribe({ error: e => error = e });
    const calls = http.match('/list');
    calls[0].flush({ succeeded: false, messages: ['Unavailable'] });
    expect(error.message).toBe('Unavailable');
    expect(calls[1].cancelled).toBe(true);
  });
});
