import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SupplierRequestsList } from './supplier-requests-list';
import { SupplierRequestsService } from '../services/supplier-requests';
import { ToastService } from '../../../services/toast.service';

describe('SupplierRequestsList', () => {
  let component: SupplierRequestsList;
  let fixture: ComponentFixture<SupplierRequestsList>;
  const service = {
    getStats: vi.fn(() => of({ succeeded: true, data: { totalRequests: 0, pendingRequests: 0, acceptedRequests: 0 } })),
    getAllRequests: vi.fn(() => of({ succeeded: true, data: { data: [], totalCount: 0 } })),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [SupplierRequestsList],
      providers: [
        { provide: SupplierRequestsService, useValue: service },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SupplierRequestsList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => expect(component).toBeTruthy());

  it('keeps multiple numeric statuses, including pending zero, and resets pagination', () => {
    component.pageNumber.set(3);
    component.onFilterApply({ status: ['0', '2'] });
    expect(component.activeFilters()).toEqual({ status: [0, 2] });
    expect(component.pageNumber()).toBe(1);
    expect(service.getAllRequests).toHaveBeenLastCalledWith(1, 10, [0, 2], '');
    component.onFilterApply({ status: [] });
    expect(component.activeFilters()).toEqual({});
  });
});
