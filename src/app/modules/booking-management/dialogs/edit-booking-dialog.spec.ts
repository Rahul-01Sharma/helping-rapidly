import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { EditBookingDialog } from './edit-booking-dialog';
import { BookingApiService } from '../../../services/booking-api.service';
import { CustomerApiService } from '../../../services/customer-api.service';
import { WorkerApiService } from '../../../services/api-services';
import { ServiceItemService } from '../../../services/service.service';

describe('Edit Booking status selections', () => {
  const update = vi.fn().mockResolvedValue({});
  async function render(status: unknown, paymentStatus: unknown) {
    TestBed.configureTestingModule({ providers: [
      { provide: MAT_DIALOG_DATA, useValue: { booking: {
        id: 'booking-1', customerId: 'c1', serviceId: 's1', totalAmount: 499,
        scheduledAt: '2026-08-31T12:30:00Z', status, paymentStatus,
      } } },
      { provide: MatDialogRef, useValue: { close: vi.fn() } },
      { provide: BookingApiService, useValue: { update } },
      { provide: CustomerApiService, useValue: { loadAll: async () => {}, items: () => [] } },
      { provide: WorkerApiService, useValue: { loadAll: async () => {}, items: () => [] } },
      { provide: ServiceItemService, useValue: { getServices: () => of({ data: { data: [] } }) } },
    ] });
    const fixture = TestBed.createComponent(EditBookingDialog);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }
  beforeEach(() => update.mockClear());

  it.each([
    ['5', '1', 'In Progress', 'Paid', 5, 1],
    ['pending_worker_acceptance', 'pending', 'Pending Worker Acceptance', 'Pending', 11, 0],
    [3, 0, 'On The Way', 'Pending', 3, 0],
    [6, 3, 'Completed (OTP)', 'Refunded', 6, 3],
  ])('shows current statuses %s / %s without opening the dropdowns', async (status, payment, label, paymentLabel, code, paymentCode) => {
    const fixture = await render(status, payment);
    expect(fixture.nativeElement.querySelector('[formControlName="status"]').textContent).toContain(label);
    expect(fixture.nativeElement.querySelector('[formControlName="paymentStatus"]').textContent).toContain(paymentLabel);
    await fixture.componentInstance.onSave();
    expect(update).toHaveBeenCalledWith('booking-1', expect.objectContaining({ status: code, paymentStatus: paymentCode }));
  });

  it('preserves an unrecognized status instead of resetting it', async () => {
    const fixture = await render(99, 4);
    expect(fixture.nativeElement.querySelector('[formControlName="status"]').textContent).toContain('Current status: 99');
    expect(fixture.nativeElement.querySelector('[formControlName="paymentStatus"]').textContent).toContain('Current status: 4');
    await fixture.componentInstance.onSave();
    expect(update).toHaveBeenCalledWith('booking-1', expect.objectContaining({ status: 99, paymentStatus: 4 }));
  });

  it('does not default missing statuses to Pending', async () => {
    const fixture = await render(null, undefined);
    expect(fixture.componentInstance.form.get('status')?.invalid).toBe(true);
    expect(fixture.componentInstance.form.get('paymentStatus')?.invalid).toBe(true);
    await fixture.componentInstance.onSave();
    expect(update).not.toHaveBeenCalled();
  });

  it.each([
    new Error('Only pending bookings can be edited.'),
    new HttpErrorResponse({ status: 400, error: {
      succeeded: false, messages: ['Only pending bookings can be edited.'],
    } }),
  ])('shows the backend rejection and keeps the edited form open', async (error) => {
    const fixture = await render(7, 1);
    fixture.componentInstance.form.patchValue({ adminNotes: 'Keep these changes' });
    update.mockRejectedValueOnce(error);
    await fixture.componentInstance.onSave();
    fixture.detectChanges();
    const alert = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Unable to update booking');
    expect(alert.textContent).toContain('Only pending bookings can be edited.');
    expect(TestBed.inject(MatDialogRef).close).not.toHaveBeenCalled();
    expect(fixture.componentInstance.isSaving()).toBe(false);
    expect(fixture.componentInstance.form.value.adminNotes).toBe('Keep these changes');
    alert.querySelector('button').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it('uses a fallback for network failures and clears it on a successful retry', async () => {
    const fixture = await render(0, 0);
    update.mockRejectedValueOnce(new HttpErrorResponse({ status: 0 }));
    await fixture.componentInstance.onSave();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Please try again.');
    await fixture.componentInstance.onSave();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(TestBed.inject(MatDialogRef).close).toHaveBeenCalledWith(true);
  });
});
