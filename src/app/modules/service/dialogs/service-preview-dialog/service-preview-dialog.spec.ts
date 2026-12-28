import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ServicePreviewDialog } from './service-preview-dialog';
import { APP_CONFIG } from '../../../../core/config/app.config';

describe('Service details preview', () => {
  const item = {
    id: 'service-123', serviceTypeId: 'type-123', serviceTypeName: 'Installation',
    name: 'AC Installation', slug: 'ac-installation', description: 'Install and test.\nClean up afterwards.',
    imageUrl: '/uploads/service.jpg', basePrice: 902, durationMinutes: 23, warrantyDays: 10,
    requiresInspection: true, isInstantBookable: false, isEmergencyAvailable: true,
    displayOrder: 0, isActive: false,
  };
  const close = vi.fn();
  function render(overrides: object = {}) {
    TestBed.configureTestingModule({ providers: [
      { provide: MAT_DIALOG_DATA, useValue: { serviceItem: { ...item, ...overrides } } },
      { provide: MatDialogRef, useValue: { close } },
      { provide: APP_CONFIG, useValue: { apiBaseUrl: 'https://example.test/api/' } },
    ] });
    const fixture = TestBed.createComponent(ServicePreviewDialog);
    fixture.detectChanges();
    return fixture;
  }
  beforeEach(() => close.mockClear());

  it('renders every important service field without editable controls', () => {
    const fixture = render();
    const element: HTMLElement = fixture.nativeElement;
    for (const text of ['AC Installation', 'Installation', 'Inactive', '₹902.00', '23', '10',
      'Required', 'Not available', 'Available', 'ac-installation',
      'Install and test.', 'Read-only preview']) {
      expect(element.textContent).toContain(text);
    }
    expect(element.querySelectorAll('input, textarea, select').length).toBe(0);
    expect(element.textContent).not.toContain('service-123');
    expect(element.textContent).not.toContain('type-123');
  });

  it('keeps zero values and negative booking flags visible', () => {
    const fixture = render({ basePrice: 0, warrantyDays: 0, requiresInspection: false });
    expect(fixture.nativeElement.textContent).toContain('₹0.00');
    expect(fixture.nativeElement.textContent).toContain('Not required');
    expect(fixture.nativeElement.textContent).toContain('Display order');
  });

  it('replaces a broken image with a fallback', () => {
    const fixture = render();
    const image: HTMLImageElement = fixture.nativeElement.querySelector('img');
    expect(image.src).toBe('https://example.test/uploads/service.jpg');
    image.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Image unavailable');
  });

  it('handles missing optional data without inventing service details', () => {
    const fixture = render({ description: '', imageUrl: '', serviceTypeName: undefined, requiresInspection: undefined });
    expect(fixture.nativeElement.textContent).toContain('No description provided.');
    expect(fixture.nativeElement.textContent).toContain('Service type not specified');
    expect(fixture.nativeElement.textContent).toContain('Not specified');
  });

  it('provides an accessible close button', () => {
    const fixture = render();
    fixture.nativeElement.querySelector('[aria-label="Close service details"]').click();
    expect(close).toHaveBeenCalled();
  });
});
