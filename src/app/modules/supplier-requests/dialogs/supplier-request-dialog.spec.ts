import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierRequestDialog } from './supplier-request-dialog';

describe('SupplierRequestDialog', () => {
  let component: SupplierRequestDialog;
  let fixture: ComponentFixture<SupplierRequestDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierRequestDialog]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierRequestDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
