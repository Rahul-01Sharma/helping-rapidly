import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { RoleManagement } from './role-management';
import { RoleService } from '../../../../services/role.service';
import { ToastService } from '../../../../services/toast.service';
import { HttpService } from '../../../../core/api/http.service';

describe('Role response-based filters', () => {
  const rows = Array.from({ length: 19 }, (_, i) => ({ id: String(i), name: `Role ${i}`, description: i === 18 ? 'Finance team' : 'Operations', permissions: i === 18 ? ['Permissions.Finance.View'] : [] }));
  let page: RoleManagement;
  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [
      { provide: RoleService, useValue: { getAllRoles: async () => rows } },
      { provide: MatDialog, useValue: {} },
      { provide: ToastService, useValue: { error: vi.fn() } },
    ] });
    page = TestBed.runInInjectionContext(() => new RoleManagement());
    await page.loadRoles();
  });
  it('exposes only filters and columns backed by the response', () => {
    expect(page.filterConfig.map(filter => filter.key)).toEqual(['permission']);
    expect(page.columns.map(column => column.columnDef)).toEqual(['role', 'description', 'permissions']);
    expect(page.statCards.map(card => card.value)).toEqual([19]);
  });
  it('finds permission matches beyond the first page and combines search', () => {
    page.onSearch('finance');
    page.onFilterApply({ permission: 'Permissions.Finance.View' });
    expect(page.data().map(role => role.id)).toEqual(['18']);
    expect(page.totalCount()).toBe(1);
  });
  it('searches the full collection and restores pagination on reset', () => {
    page.onPageChange({ pageIndex: 1, pageSize: 10, length: 19 });
    expect(page.data()).toHaveLength(9);
    page.onSearch('Finance');
    expect(page.pageNumber()).toBe(1);
    expect(page.totalCount()).toBe(1);
    page.onSearch('');
    page.onFilterApply({ permission: 'Permissions.Unknown.View' });
    expect(page.totalCount()).toBe(0);
    page.onFilterReset();
    expect(page.totalCount()).toBe(19);
    expect(page.data()).toHaveLength(10);
  });
});

describe('Complete role loading', () => {
  it('loads subsequent pages without unsupported fields', async () => {
    const postPagedData = vi.fn()
      .mockResolvedValueOnce({ data: [{ id: '1', name: 'First' }], totalCount: 2 })
      .mockResolvedValueOnce({ data: [{ id: '2', name: 'Second' }], totalCount: 2 });
    TestBed.configureTestingModule({ providers: [{ provide: HttpService, useValue: { postPagedData } }] });
    const roles = await TestBed.inject(RoleService).getAllRoles();
    expect(roles).toHaveLength(2);
    expect(postPagedData.mock.calls[1][1]).toEqual({ pageSize: 100, pageNumber: 2, stringSearch: '', sortColumn: 'name', sortOrder: 'asc' });
  });
});
